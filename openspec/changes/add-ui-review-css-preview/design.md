# Design

## Context

- 分析は `ui-reviewer` サブエージェント、相談と起票はメイン側の `SKILL.md` が担当する。この役割分担は変えない。
- ui-reviewer の絶対ルール: コードを編集しない／計測用の JS をその場で書かない（`measure.js` を1文字も変えずに渡す）／Bash は `metrics.mjs judge` だけ。ツールに `browser_evaluate`（`filename` で戻り値をファイルに保存できる）と `browser_take_screenshot` がある。
- `measure.js` は実行時に `window.scrollTo(0, 0)` する。コントラスト（`contrast.failing.count`）は測るが、横はみ出しや要素の重なりは測らない。
- 撮影ファイルは `.ui-review-tmp/`（`.gitignore` 済み）に置き、メイン側が change の `screenshots/` へ移す。
- AskUserQuestion の `preview` は等幅テキストで、画像は表示できない。VSCode のチャット本文の Markdown リンクはクリックで開ける。

## Goals / Non-Goals

**Goals:**

- 注入の JS と崩れの判定を固定し、レビューごとに手順と結果がぶれないようにする。
- 撮影の前後で、ソースと画面の状態が変わっていないことを確かめられるようにする。

**Non-Goals:**

- 複数の採用案を重ねた見た目のプレビュー（案は1つずつ当てる）。
- 主ビューポート以外・フルページのプレビュー。
- `measure.js` の計測項目の追加（VERSION は 1 のまま）。
- 画像どうしのピクセル比較による自動判定。

## Decisions

### 1. 固定の注入スクリプト `fixtures/inject-preview.js`

`measure.js` と同じく関数式1つ（`async () => { ... }`）。ui-reviewer は Read した全文のうち、2つのプレースホルダだけを置き換えて `browser_evaluate` に渡す。

```js
async () => {
  const VERSION = "1";
  const CSS = String.raw`/*__PREVIEW_CSS__*/`;      // 案の CSS に置き換える（空なら注入しない）
  const TARGET = String.raw`/*__TARGET_SELECTOR__*/`; // S1 の要素のセレクタ（空なら先頭のまま）
  // 0) 実行時点で #ui-review-preview が既にあるかを leftover として記録する（後始末の確認に使う）
  // 1) TARGET を scrollIntoView({ block: "center" }) → fonts.ready + 2rAF
  // 2) 配置の信号を取る（before）
  // 3) CSS が空でなければ <style id="ui-review-preview"> を head の末尾に足す → 2rAF
  // 4) 配置の信号を取る（after）
  // 5) return { meta: { version, url, scrollY, targetFound, injected, leftover }, before, after }
}
```

- 置き換えは文字列の差し込みだけ。CSS にバッククォートと `${` を含めない（含む案は CSS を書き直す）。それ以外の行は変えない。
- 配置の信号（ビューポート内の要素だけを見る）:
  - `overflowX`: `documentElement.scrollWidth - innerWidth`（px）
  - `clippedText`: 直下に文字を持つ要素のうち、`overflow` が `hidden`/`clip` で `scrollWidth > clientWidth + 1` または `scrollHeight > clientHeight + 1` のもの、`text-overflow: ellipsis` で切れているものの数
  - `overlappingText`: 直下に文字を持つ要素（上限 400 個）の矩形どうしで、片方が他方の祖先ではなく、交差面積が 4px² を超える組の数
- 採らなかった案: 案ごとに ui-reviewer が自由に JS を書く → 既存ルールの例外になり、崩れの判定がぶれる。`measure.js` に信号を足す → VERSION が上がり、既存 change の `before-metrics.json` との diff に警告が出る。

### 2. 撮影の手順（ui-reviewer の review、方針案作成の後）

指摘ごとに次を行う（主ビューポートで）。

1. 再読み込み（既存の「クエリ付き URL を経由」の方法）→ データ表示を確かめる → `inject-preview.js` を CSS 空・TARGET あり で実行（`filename: ".ui-review-tmp/preview-F<n>-before.json"`）→ `preview-F<n>-before.png` を撮る。
2. 案ごとに: 再読み込み → `inject-preview.js` を CSS・TARGET ありで実行（`preview-F<n>-<案>.json`）→ `preview-F<n>-<案>.png` を撮る → `measure.js` をそのまま実行（`preview-metrics-F<n>-<案>.json`）→ `node .claude/skills/ui-review/fixtures/metrics.mjs breakage .ui-review-tmp/preview-F<n>-<案>.json .ui-review-tmp/preview-metrics-F<n>-<案>.json .ui-review-tmp/before-metrics-<主ビューポート>.json`。
   - `measure.js` はスクロールを先頭に戻すので、必ず撮影の後に実行する。
3. すべて撮り終えたら再読み込みし、`inject-preview.js` を CSS 空・TARGET 空で実行（`preview-restore.json`）して `meta.leftover` が `false` であることを確かめる。結果をレポートの「対象」に書く。`true` なら再読み込みをやり直す。

CSS で近似できない案は 2 を飛ばし、「画像なし: <理由>」にする。案の CSS はマークアップを変えない範囲で書く（`display: contents`、背景・枠・影の打ち消し、余白の上書き等）。

### 3. 崩れの判定は `metrics.mjs breakage`

- 入力: 注入スクリプトの JSON、注入後の `measure.js` の JSON、注入前の `before-metrics-<主ビューポート>.json`。
- 出力: Markdown の表（行: `overflowX` / `clippedText` / `overlappingText` / `contrast.failing.count`、列: 注入前 / 注入後 / 判定）と、最後の1行「崩れ候補: あり（<信号>, …）」または「崩れ候補: なし」。
- 判定: `overflowX` は注入後が 1px を超え、かつ注入前より大きい。他は注入後が注入前より多い。どれか1つで「あり」。
- 読めないファイル・バージョン違いはエラー終了し、メッセージにファイル名を出す（judge と同じ扱い）。ui-reviewer はエラーをレポートに書き、目視だけで判定する。
- 純粋関数 `breakage(inject, metrics, baseline)` を export し、`tests/ui-review-metrics/breakage.test.mjs` で単体テストする。
- ui-reviewer の Bash 許可に `node .claude/skills/ui-review/fixtures/metrics.mjs breakage ...` を足す。
- 採らなかった案: 注入スクリプト内で判定 → ブラウザ内のロジックは単体テストしにくく、「自分で見比べない」ルールとも揃わない。

### 4. 崩れ候補の扱い

ui-reviewer は「あり」の案をスクショで確かめ、原因を分ける。

- 案そのもの（固定幅、余白の削りすぎで文字が重なる等）→ 案を落とし、返却フォーマットの「落とした案」に理由と breakage の出力の該当行を書く。推奨案なら残りから推奨を選び直し、推奨理由を書き直す。全案が落ちたら代替案を1回だけ作り直して同じ確認をし、それでも残らなければ指摘は案なしで返す（メイン側は「そのままにする」だけで聞く）。
- CSS の近似のせい（実装すれば起きない）→ 落とさず「画像なし: 近似で崩れる（<信号>）」とし、撮った画像はレポートに載せない。
- 「なし」でもスクショで明らかに崩れていれば、同じ基準で扱う（目視は機械判定を補うもの）。

### 5. 返却フォーマットの追加

````markdown
## 対象
- …（既存）
- プレビュー: 撮影 <n> 枚 / 画像なし <n> 案 / 落とした案 <n> 件。撮影後の注入要素: なし（確認済み）

### F1: …
- …（既存）
- 注入前の画像: .ui-review-tmp/preview-F1-before.png
- 案A（推奨）: …
  - プレビュー画像: .ui-review-tmp/preview-F1-A.png / 画像なし: <理由>
  - 注入した CSS:
    ```css
    <そのまま>
    ```
  - 崩れ判定: 崩れ候補: なし（breakage の最後の1行）
  - プレビュー: （既存の ASCII。12行以内）

## 落とした案
- F1 案C: <理由> — <breakage の該当行>
````

### 6. メイン側（SKILL.md）

- **ソース未変更の確認**: レビューフローの1の前後で `git status --porcelain` を取り、差があれば（`.ui-review-tmp/` は ignore 済みなので出ない）差のあるファイルを伝えて止める。相談には進まない。
- **提示**: 各回の AskUserQuestion の直前に、その回で聞く指摘ごとに「F1: [注入前](.ui-review-tmp/preview-F1-before.png) / [案A](…) / [案B](…)」の形のリンク一覧を本文に出す。各選択肢の description 末尾に「画像: <パス>」（画像なしは「画像なし: <理由>」）、`preview` の1行目に `画像: <パス>`、2行目以降に従来の ASCII。
- **起票**: 採用した案の `preview-F<n>-<案>.png` と `preview-F<n>-before.png` を `screenshots/` に移す。`preview-*.json` と `preview-metrics-*.json` は移さない。proposal.md の Impact に「目標の見た目: `screenshots/preview-*.png`（CSS 注入による近似）」を足す。
- **verify**: ui-reviewer verify の手順1で `screenshots/preview-*.png` も読み、手順3のタスク判定で After が目標と大きく違えば触れる。

## Risks / Trade-offs

- [撮影枚数が増え review が長くなる] → 主ビューポートの見える範囲だけに絞る。案ごとの再読み込みはデータ準備のスクリプトを再実行しない（再読み込みのみ）。データ準備が再読み込みで消えるアプリでは毎回準備し直す必要があり、さらに延びる。
- [CSS 近似が実装後の見た目と違う] → 画像は「近似」と明記し、verify でも一致を求めない。近似で崩れる案は落とさず画像なしにする。
- [崩れの信号の誤検知（意図した横スクロール、意図した省略表示）] → 機械判定は候補を出すだけで、落とすかはスクショで決める。
- [TARGET のセレクタが見つからない] → 注入スクリプトは先頭のまま撮り、`meta` に `targetFound: false` を返す。ui-reviewer はその旨をレポートに書く。
- [CSS にバッククォートが入り注入が壊れる] → `String.raw` テンプレートを使い、バッククォートと `${` を禁止する。`meta.injected` が想定と違えばやり直す。

## Migration Plan

既存の change（プレビュー画像の無いもの）の verify は従来どおり動く（`screenshots/preview-*.png` が無ければ読まない）。ロールバックはファイルを戻すだけ。
