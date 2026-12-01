# Tasks

## 1. 崩れ判定 `metrics.mjs breakage`

- [x] 1.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に純粋関数 `breakage(inject, metrics, baseline)` を export する（design.md Decision 3）。`overflowX`（注入後 > 1px かつ注入前より大きい）、`clippedText`・`overlappingText`（注入後 > 注入前）、`contrast.failing.count`（注入後の measure.js > before-metrics）を比べ、Markdown の表と最後の1行「崩れ候補: あり（<信号>, …）／なし」を返す。`tests/ui-review-metrics/breakage.test.mjs` に、各信号が単独で「あり」になるケース、すべて同値で「なし」、`overflowX` が 1px 以下の増加では「なし」、注入スクリプトの `meta.version` が違うときにエラーになるケースを書き、`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 1.2 `main` に `breakage <inject.json> <metrics.json> <baseline.json>` サブコマンドを足す。ファイルが読めない・JSON が壊れているときはファイル名入りのメッセージで非0終了する（judge と同じ扱い）。usage の表示とファイル先頭のコメントにサブコマンドを足し、`node .claude/skills/ui-review/fixtures/metrics.mjs breakage` を引数なしで実行して usage が出ること、テスト用の JSON 3つを `mkdtemp` に書いて実行するテストを 1.1 のファイルに足して通ることを確認する

## 2. 注入スクリプト `inject-preview.js`

- [x] 2.1 `.claude/skills/ui-review/fixtures/inject-preview.js` を作る（design.md Decision 1）。関数式1つで、`VERSION`、`String.raw` の `/*__PREVIEW_CSS__*/` と `/*__TARGET_SELECTOR__*/` のプレースホルダ、`leftover` の記録、TARGET への `scrollIntoView({ block: "center" })`、配置の信号（`overflowX` / `clippedText` / `overlappingText`、ビューポート内の要素だけ、文字要素の上限 400）の注入前後の取得、`<style id="ui-review-preview">` の注入、`{ meta: { version, url, scrollY, targetFound, injected, leftover }, before, after }` の返却を行う。先頭コメントに「プレースホルダ以外は変えない」「CSS にバッククォートと `${` を含めない」を書く。`tests/ui-review-metrics/sample.html` をブラウザ（Playwright MCP）で開き、CSS に `body { width: 3000px }` を入れて実行すると `after.overflowX > before.overflowX` になり、CSS 空では `injected: false` になることを確認する。返った JSON を `breakage` に渡して「崩れ候補: あり（overflowX）」が出ることも確かめる

## 3. ui-reviewer.md の更新

- [x] 3.1 `.claude/agents/ui-reviewer.md` の絶対ルールを直す。Bash の許可に `node .claude/skills/ui-review/fixtures/metrics.mjs breakage ...` を足し、「計測用の JS をその場で書かない」に、注入は `inject-preview.js` のプレースホルダ2つだけを置き換えて渡すこと、CSS に近似できない変更をその場の JS で再現しないことを足す。「コードを編集しない」に、プレビューは CSS の一時注入で行い撮影ごとに再読み込みすることを足す。読み返して、既存のルール（DOM の文字の一時書き換えの許可など）と矛盾しないことを確認する
- [x] 3.2 mode: review の手順の「方針案作成」の後に「プレビュー撮影と崩れ確認」を足す（design.md Decision 2・4）。指摘ごとの before の撮影、案ごとの再読み込み → 注入 → 撮影 → measure.js → breakage の順（measure.js は撮影の後）、CSS で近似できない案の「画像なし」、崩れ候補の原因の分け方（案由来は落として推奨を選び直す、全案落ちたら代替案を1回だけ作り直す、近似由来は画像なし）、最後の `leftover` 確認を書く。「スクショの保存」の節にファイル名（`preview-F<n>-before.png` / `preview-F<n>-<案>.png` / `preview-F<n>-<案>.json` / `preview-metrics-F<n>-<案>.json` / `preview-restore.json`）を足す。手順番号と節内の参照がずれていないことを読み返して確認する
- [x] 3.3 返却フォーマット（review）に design.md Decision 5 の項目（「対象」のプレビュー集計と後始末、指摘の「注入前の画像」、案ごとの「プレビュー画像」「注入した CSS」「崩れ判定」、「落とした案」の節）を足す。3.2 の手順で書かせる項目がフォーマットにすべて出ていることを読み比べて確認する
- [x] 3.4 mode: verify の手順1に「`screenshots/preview-*.png` があれば目標の見た目の参考として読む（CSS 近似なので一致は求めない）」、手順3に「After が採用案の画像と大きく違えばタスク判定で触れる」を足す。画像が無い change では従来どおりであることが読み取れることを確認する

## 4. SKILL.md の更新

- [x] 4.1 `.claude/skills/ui-review/SKILL.md` のレビューフローで、ui-reviewer を呼ぶ前後に `git status --porcelain` を取り、差があれば差のあるファイルを伝えて相談に進まず止める手順を足す（design.md Decision 6）。差の比べ方（前の出力と後の出力を比べる。`.ui-review-tmp/` は ignore 済み）が書かれていることを確認する
- [x] 4.2 同じフロー手順2に、各回の AskUserQuestion の直前に画像のリンク一覧（注入前・各案）を本文に出すこと、選択肢の description 末尾の「画像: <パス>／画像なし: <理由>」、`preview` の1行目の `画像: <パス>` と2行目以降の ASCII を書く。全案が落ちて案の無い指摘は「そのままにする」だけで聞くことも書く。`header`・`question`・「【他画面にも影響】」の既存の記述が変わっていないことを確認する
- [x] 4.3 起票の `screenshots/` の説明に、採用案の `preview-F<n>-<案>.png` と `preview-F<n>-before.png` だけを移し、`preview-*.json`・`preview-metrics-*.json`・不採用の画像は移さないことを書く。proposal.md のひな形の Impact に「目標の見た目: `screenshots/preview-*.png`（CSS 注入による近似）」の行を足す。採用0件のとき `.ui-review-tmp/` ごと消す記述が残っていることを確認する

## 5. README の更新

- [x] 5.1 `README.md` と `README.en.md` の流れの説明（相談の箇条書きの「プレビュー」）を、案の CSS を実画面に当てた画像で示すこと、崩れる案は提案前に落とすこと、採用案の画像が change に残ることに直す。日英で内容が一致することを節ごとに読み比べて確認する

## 6. 確認

- [x] 6.1 `node --test "tests/ui-review-metrics/*.test.mjs"` と `openspec validate add-ui-review-css-preview --strict` が通ることを確認する
- [x] 6.2 （ユーザーが実行）手元のアプリで `/ui-review <画面名>` を実行し、受入条件を確かめる。各指摘の推奨案（CSS で近似できるもの）にプレビュー画像があること。review の前後で `git status` が変わらないこと。撮影後の画面に注入した CSS が残っていないこと（レポートの後始末の行と、ブラウザで見た画面）。実装担当はこのタスクにチェックを付けない
