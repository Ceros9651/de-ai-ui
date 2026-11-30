# Design

## Context

- 計測は `ui-reviewer` サブエージェントが Playwright MCP の `browser_evaluate` で行う。サブエージェントの tools は Read / Grep / Glob と Playwright のみで、**Write と Bash を持たない**。ファイルの移動・作成はメイン側（`SKILL.md` のフロー）が行っている。
- `browser_evaluate` には `filename` 引数があり、評価結果をワークスペース直下からの相対パスのファイルに保存できる（スクショの `filename` と同じ扱い）。
- 撮影は `project.md` のビューポート表に従って複数ビューポートで行い、ダークモードがあれば主ビューポートでもう1回撮る。一時ファイルは `.ui-review-tmp/` に置き、起票／検証の最後にメイン側が change の `screenshots/` へ移動する。
- データの準備スクリプトは `.claude/skills/ui-review/fixtures/` に「関数式1つのファイル」として置き、`browser_evaluate` の `function` に渡す、という慣習が既にある。

## Goals / Non-Goals

**Goals:**
- 計測ロジックをファイルに固定し、実行ごとの揺れを無くす（spec: 計測の再現性）。
- 値の保存と差分計算から LLM の書き写し・暗算を外す。

**Non-Goals:**
- 計測値によって指摘を自動で出すこと（閾値による自動判定）。指摘は従来どおりスクショ・コード・計測値を突き合わせて ui-reviewer が判断する。
- 擬似要素（`::before` / `::after`）の背景や、画像上の文字のコントラストを画素から推定すること。
- 既存 change の `before-metrics.json` を後から作ること。

## Decisions

### 1. measure.js は「引数なしの関数式1つ」のファイルにする

`.claude/skills/ui-review/fixtures/measure.js` の中身は `async () => { ... }` の式1つだけとし、ui-reviewer は Read した全文を加工せず `browser_evaluate` の `function` に渡す。先頭に `const VERSION = "1";` を置き、結果の `meta.version` に入れる。

- 採らなかった案: `addInitScript` などでページに注入する → Playwright MCP の公開ツールでは扱えない。`browser_run_code_unsafe` で外部ファイルを読む → ui-reviewer の tools に無く、権限も広すぎる。
- 書き写しの崩れは `meta.version` と、結果に含める「計測対象の要素数」で気付けるようにする。

### 2. ビューポートごとに filename で保存し、メイン側で1ファイルにまとめる

ui-reviewer は各ビューポートで `browser_evaluate` を `filename: ".ui-review-tmp/before-metrics-<ビューポート名>.json"`（verify は `after-`、ダークは `before-metrics-dark-<ビューポート名>.json`）で実行する。メイン側が `node .claude/skills/ui-review/fixtures/metrics.mjs merge before .ui-review-tmp` で `before-metrics.json` にまとめ、ビューポート別の一時ファイルは移動しない。

- 採らなかった案: ui-reviewer がレポートに JSON を貼り、メイン側が Write する → 値の書き写しが入り、再現性の要件を満たせない。1回の evaluate で全ビューポートを測る → ビューポートの変更は MCP の `browser_resize` が必要で、ページ内からはできない。
- `filename` で保存される形式は、実装時（@playwright/mcp latest、2026-11-30）に確かめたところ、戻り値のオブジェクトをインデント2で整形した JSON そのもの（前後の文なし）だった。ただし MCP のバージョンで変わりうるため、merge は「ファイル中の最初の `{` から最後の `}` までを JSON として読み、文字列ならもう一度 parse する」ように寛容に読む。

### 3. metrics.mjs は Node 標準だけで書く（merge / diff の2コマンド）

- `merge <before|after> <dir>`: `<dir>/<prefix>-metrics-*.json` を集め、キーをビューポート名（ダークは `dark-<名前>`）にして `{ meta, viewports: { ... } }` に並べ、`<dir>/<prefix>-metrics.json` に書く。キーは名前順、インデント2の決まった書式で出力する。
- `diff <before.json> <after.json>`: 指標ごと・ビューポートごとに Before / After / 増減 の Markdown 表を標準出力に出す。片方にしかないビューポートや指標は「—」で示す。`meta.version` が違えば表の前に警告を出す。
- 採らなかった案: 差分も LLM が JSON を読んで書く → 暗算の誤りが入る。npm パッケージを使う → 導入先の package.json を汚す。

### 4. 「表示中の要素」の判定を固定する

`document.body` 以下を `TreeWalker` で文書順に走査し、次のどれかに当たる要素とその子孫を除く: `script, style, noscript, template, head, meta, link` / `aria-hidden="true"` / `display: none` / `content-visibility: hidden`。残りのうち、`visibility` が `hidden`・`collapse` のもの、祖先を含めた実効の `opacity` が0のもの、`getBoundingClientRect()` の幅か高さが0のものを集計から除く（子孫は走査を続ける。`visibility: visible` の子は見えるため）。

- 面積は `getBoundingClientRect()` を文書の範囲（`scrollWidth × scrollHeight`）で切り取った面積を整数に丸めたもの。分母は計測対象要素の面積の合計ではなく**文書の面積**とし、入れ子による二重計上があっても割合の意味（文書の何%がその見た目か）が一定になるようにする。割合は小数第3位で丸める。
- 計測の前に `await document.fonts.ready`、`window.scrollTo(0, 0)`、`requestAnimationFrame` を2回待ち、レイアウトを落ち着かせる。アニメーション中の値の揺れは Risks を参照。

### 5. 計測項目と出力の形

各ビューポートの結果は次の形（概略）。値の分布は「値 → { count, area, areaRatio }」で、キーは値の昇順。

- `meta`: version, url, viewport { width, height }, colorScheme, documentSize, measuredAt（比較対象外）
- `elements`: 計測対象の要素数と面積合計
- `borderRadius`: 値ごとの分布（4隅の最大値を px にし、短辺の半分で頭打ちにして小数第1位で丸める）、`any` と `ge8`（8px 以上）の集計。数えるのは「見える箱」（背景色・背景画像・枠線・影のどれかがある要素、または img / input / button などの置換要素）だけとし、見た目に出ない角丸は数えない
- `boxShadow` / `gradient`（`background-image` に `gradient(` を含む）/ `backdropFilter`: 該当の集計
- `spacing`: padding・margin・gap それぞれの値の分布と、値の種類数
- `textAlignCenter`: 文字を直接含む要素のうち中央揃えの集計
- `typography`: font-size と font-weight の段階（文字を直接含む要素のみ）
- `icons`: 表示中の `svg`（`svg` の入れ子は外側のみ）と、文字に含まれる絵文字（`\p{Extended_Pictographic}`）の件数・面積、および上位の位置（セレクタ）
- `firstView`: 見える範囲（ビューポートの高さ）内にある見出し・主要なランドマークの一覧と縦位置
- `contrast`: 判定した要素数、基準未満の件数・面積・最小比、判定不能の件数、比の低い順に最大20件の { selector, ratio, fontSize, fontWeight, color, background }

セレクタは「タグ名＋id（あれば）＋先頭2つのクラス＋`:nth-of-type`」を最大4段の祖先まで連ねた決まった形で作る（同じ DOM なら同じ文字列になる）。

### 6. コントラストの実効背景色

要素自身から祖先へ向かって `background-color` を集め、不透明になるまでアルファ合成する（`html` まで透明なら、キャンバスの色を土台にする。ルートの `color-scheme` がダークになっていれば Chromium のダークのキャンバス色 `#121212`、それ以外は白 `#fff`）。途中の祖先に `background-image` がある場合は判定不能とする。文字色のアルファも背景に合成してから比を出す。大きな文字は 24px 以上、または 18.66px 以上かつ font-weight 700 以上とする（WCAG 2.x）。

- 採らなかった案: 位置の重なり（`elementsFromPoint`）で背後の要素を探す → `position: absolute` の重なりに強いが、決定性と速度が落ちる。まずは祖先方式とし、限界は Risks に書く。

### 7. ui-reviewer のレポートは計測値の要約だけを載せる

返却フォーマットの「計測サマリ」は、保存したファイル名と、指摘の根拠に使う数値の抜粋だけにする（JSON 全体は貼らない）。指摘で計測値を引くときは JSON のキー名を添える（例: `borderRadius.ge8.areaRatio = 0.62`）。

## Risks / Trade-offs

- [アニメーション・遅延読み込み・時刻表示で値が揺れる] → フォント待ちと rAF 2回の後に測る。それでも揺れる画面は `project.md` の「データの準備」に固定化の手順（日付の固定など）を書く運用とし、2回計測して一致を確かめる手順を tasks の確認に入れる。
- [祖先方式のコントラストは、重ねて配置された背景（`position: absolute` の背景板など）を見落とす] → 計測値は根拠の1つであり、スクショと突き合わせて判断する旨を ui-reviewer.md に書く。
- [`filename` の保存形式が MCP のバージョンで変わる] → merge を寛容に読む（Decision 2）。読めなかった場合は merge がファイル名を挙げてエラー終了し、メイン側は差分表なしで続けてその旨を伝える。
- [大きな DOM で計測が遅い] → 走査は1回、`getComputedStyle` も要素ごとに1回だけ呼ぶ。コントラストの一覧は20件で打ち切る。
- [Node.js が無い環境] → Playwright MCP の起動に `npx` が要るため前提とする。無ければ metrics JSON の保存までは行い、merge / diff を省いてその旨を伝える。

## Migration Plan

- この change 以前に起票された change には `before-metrics.json` が無い。verify はその場合、差分表を出さずに理由を伝え、`after-metrics.json` だけ保存する（spec のシナリオ参照）。古い change の Before を取り直す手段は用意しない。
