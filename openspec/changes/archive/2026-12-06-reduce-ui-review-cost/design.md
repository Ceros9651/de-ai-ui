# Design

## Context

- PBI-18 でプラグイン化が済み、`plugins/de-ai-ui/.mcp.json` は `mcp/playwright.mjs` 経由で `@playwright/mcp` を起動する。起動スクリプトは `fixtures/freeze-clock.js` の `NOW` を `clock.mjs` の `buildInitScript` で差し替えた一時ファイルを `--init-script` に渡しており、ページには `window.__uiReviewClock` が定義される。
- 撮影用スクリプトは `fixtures/` に4本ある。`stabilize.js`（約3KB、撮影のたび）、`measure.js`（約20KB、ビューポートごと）、`inject-preview.js`（約6KB、案ごと。プレースホルダ `/*__PREVIEW_CSS__*/`・`/*__TARGET_SELECTOR__*/`）、`locate-source.js`（約2KB、data属性方式のとき。プレースホルダ `/*__SOURCE_ATTR__*/`・`/*__SELECTORS__*/`）。どれも `async () => { ... }` の関数式1つで、`ui-reviewer.md` は「全文を変えずに `browser_evaluate` の `function` に渡す」と指示している。Playwright MCP は実行したコードを結果にも載せるので、本文が往復で2回コンテキストに入る。
- 確認用の見本 `tests/ui-review-fixtures/sample-app/` は指摘が約14件出る。`serve.mjs`（`--source-attr` で `data-insp-path` を付けて配信）とフォントを丁寧版 `careful-app/` も使い、`serve-source-attr.test.mjs` は `sample-app/index.html` に開始タグが20個を超えることを前提にしている。
- 利用者のメモリに「通しの /ui-review の確認は費用を伝えて承認を得てから」がある。A はこれをプロジェクトのルールにする。

## Goals / Non-Goals

**Goals:**

- 新しく作る tasks.md に、承認なしで `/ui-review` を通しで実行するエージェント向けタスクが入らない。
- 軽量版の見本で review すると指摘が1〜2件になり、起票と `--verify` まで通る。
- review と verify で、AI が撮影用スクリプトの本文を `browser_evaluate` に書き出さない。撮影・計測・プレビューの結果は変更前と同じ。
- 同じ見本で変更前後の費用を測り、記録する。

**Non-Goals:**

- 指示ファイル（SKILL.md・ui-reviewer.md・anti-patterns.md）の縮小。全文渡しの手順の記述が消える分だけ短くなる。
- `fixtures/*.js` の処理内容・返り値・VERSION の変更。
- `careful-app/` とビューポート（mobile・narrow の2幅）の変更。

## Decisions

### A. ルールは config.yaml の rules.tasks に書く

`openspec/config.yaml` に `rules.tasks` を作り、次を書く: 確認は `node --test`・`claude plugin validate`・途中で打ち切る小さな確認（関数を1回呼ぶ、1幅だけ撮るなど）を基本にする。`/ui-review` の通しの実行（review → 起票 → `--verify`）をエージェントのタスクにしない。必要なら「【ユーザー】」と明記したユーザー実行のタスクにするか、実行前に費用の目安を伝えて承認を得る、と書いたタスクにする。tasks.md の生成時に AI へ渡るので、新しい change から効く。

### B. sample-app を同じ場所で軽量版に書き換える

- 別ディレクトリを新設せず、`index.html`・`styles.css` だけを差し替える。`serve.mjs`・`fonts/`・`careful-app`・`project.md` の起動コマンドと画面一覧・source-location の spec のシナリオ（パスが `sample-app/index.html`）はそのまま使える。
- 兆候は2つ: 先頭の結論のエリアの紫青のグラデーション背景（カテゴリ3）と、全体の一律の中央寄せ（カテゴリ4）。余白は段階を付ける（当初は一律の余白も入れていたが、`ui-reviewer` が余白と中央寄せを別の指摘に分けて3件になったので外した。evaluation.md）。どちらも計測の閾値で判定でき、CSS だけで直せるので、プレビューが撮れて `--verify` も通る。
- ほかは `careful-app` と同じ丁寧な組み方（左揃えでない部分は中央寄せの兆候だけ、カードなし、絵文字なし、文字のコントラストは基準以上、アニメーションなし、既定外のフォント）にして、他のカテゴリの指摘を出さない。
- 日付に依存する「今月（<n>月）」の見出しと集計の script は残す（日付固定の確認に使う）。body 内の開始タグは20個を超えるように保つ（`serve-source-attr.test.mjs` の前提）。
- 指摘が1〜2件に収まるかは、【ユーザー】変更前の測定の実行で確かめる。3件以上出たら、出た指摘を見て見本を直し、再実行の要否を利用者と決める。
- `.ui-review/project.md` の説明（「アプリの概要」の兆候の列挙、トークン、アイコン）と README の見本の説明を軽量版に合わせる。

### C. init script に固定関数を入れ、`window.__uiReview` に定義する

- `clock.mjs` に init script の組み立て関数（例: `buildInitScript(sources, iso)`）を置き、`playwright.mjs` は fixtures の5本を読んで1つの init script を書き出す。`--init-script` は1つのまま（版による複数指定の差を避ける）。中身は freeze-clock.js（NOW 差し替え）に続けて次を定義する:

  ```js
  Object.defineProperty(window, "__uiReview", { value: Object.freeze({
    version: { stabilize: "1", measure: "2", injectPreview: "2", locateSource: "1" },
    stabilize: <stabilize.js の関数式>,
    measure: <measure.js の関数式>,
    injectPreview: ({ css, target } = {}) => (<inject-preview.js の関数式>)(),
    locateSource: ({ attr, selectors } = {}) => (<locate-source.js の関数式>)(),
  }), configurable: false, writable: false });
  ```

- プレースホルダの行は組み立て時に引数へ置き換える（`String.raw\`/*__PREVIEW_CSS__*/\`` → 引数の `css` を文字列にした値、`/*__SELECTORS__*/` → `JSON.stringify(selectors)` など）。原本の「プレースホルダのままなら空として扱う」分岐はそのまま働く。プレースホルダの行が見つからなければ組み立てをエラーにする（原本の書き換えに気づくため）。CSS は呼び出しの引数（JS の文字列リテラル）で渡すので、「CSS にバッククォートと `${` を含めない」制約は「文字列リテラルとして正しく書く」に変わる。
- `version` は原本の `VERSION` 定数から組み立て時に読む。呼び出しの返り値には今まで通り各スクリプトの VERSION が入るので、`metrics.mjs diff` のバージョン警告もそのまま働く。
- `ui-reviewer` の呼び出しは `() => window.__uiReview.stabilize()`、`() => window.__uiReview.measure()`（`filename` 付き）、`() => window.__uiReview.injectPreview({ css: "...", target: ".x" })`（`filename` 付き）、`() => window.__uiReview.locateSource({ attr: "data-insp-path", selectors: { "S1-F1": ".card h2" } })` だけにする。
- 関数の有無は、SKILL.md の既存の日付固定の確認（`window.__uiReviewClock?.iso`）と同じ1回の呼び出しで `window.__uiReview?.version ?? null` も取って確かめる。`null` なら撮影を始めず、Claude Code の再起動とプラグインの Playwright MCP の使用を案内して止める。全文渡しへの切り替え（予備の経路）は持たない。高い経路を残さないためと、指示ファイルに2通りの手順を残さないため。
- 代案: `browser_run_code_unsafe` で `page.addScriptTag` する → 起動時ではなく実行のたびにコードが要り、ナビゲーションのたびにやり直しが要るので不採用。fixtures を変換したファイルを別に持つ → 原本が2つになるので不採用。

### 結果が同じことの確かめ方

- `node --test`: 組み立てた init script を `vm` で実行し、`window.__uiReview` の各関数が定義されること、`stabilize`・`measure` の本文が原本の関数式と一致すること、`injectPreview`・`locateSource` が引数を原本のプレースホルダ位置に入れた本文と同じ動きをすること（DOM を使わない範囲: 空の CSS のとき注入しない、セレクタの JSON が壊れているときのエラー）、`version` が原本の VERSION と一致すること、プレースホルダが無い原本でエラーになることを確かめる。
- 実画面: 追加の実行はせず、【ユーザー】変更前・変更後の測定の実行で保存された成果物を比べる。計測は `metrics.mjs diff` で差分なし、プレビューは注入前の信号（`preview-F<n>-before.json`）と崩れ判定の結果に食い違いがない（案の CSS は実行ごとに変わりうる）、撮影は Before 画像を見比べて同じ（日付・フォント・動きの差なし）であることを `evaluation.md` に記録する。

### 測定と記録

- 順序: A → B → 【ユーザー】変更前の測定 → C → 【ユーザー】変更後の測定 → 記録。変更前の測定は C を入れる前の指示ファイル（全文渡し）で行う。
- 変更前の測定は review の分析（`ui-reviewer` の返却）までにし、相談・起票・`--verify` は行わない。C で減る書き出しの大半は review で起き、利用枠の消費が大きいため（利用者の判断）。比較する値は `ui-reviewer` のトークン数・ツール呼び出し回数・時間。
- 変更後の測定は、軽量版の home で `/ui-review home` → 起票 → `/ui-review --verify` を通しで実行する（受入条件 B の確認を兼ねる）。どちらも同じ見本・同じ固定日時・参考アプリ未登録（初期化は飛ばす）で、新しいセッションで行う。
- 記録先は `openspec/changes/reduce-ui-review-cost/evaluation.md`。消費、指摘の件数と案の数、比較の結果、参考として PBI-18 の通しの確認の費用（約1.9ドル・起票前に停止）を書く。測定で作られた change（`ui-refine-home` など）は記録後に削除し、コミットしない。

## Risks / Trade-offs

- [ページのスクリプトが `window.__uiReview` を上書きする] → 書き込み不可・再定義不可で定義する。対象アプリが同名を使うことは想定しない。
- [init script が全ページの読み込みごとに約30KB 実行される] → 定義するだけで実行はしないので、撮影対象の表示には影響しない。
- [プラグインを更新しても Claude Code を再起動しないと古い起動スクリプトのまま] → 関数の有無の確認で止まり、再起動を案内する。README にも書く。
- [軽量版で指摘が1〜2件に収まらない] → 変更前の測定で確かめ、見本を直す。見本の調整のための再実行は利用者の承認を得て行う。
- [見本を書き換えると、過去の評価（指摘約14件）と比べられなくなる] → 利用者の判断で受け入れる。経緯は archive の evaluation.md に残っている。
- [変更前と変更後の測定でモデルの判断が揺れ、費用の差に C 以外の要因が混ざる] → 同じ見本・同じ固定日時・同じ選択で行い、指摘の件数と相談の回数も記録して比べる。
