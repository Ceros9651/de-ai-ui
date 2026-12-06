# Tasks

## 1. A: 通しの確認を標準にしないルール

- [ ] 1.1 `openspec/config.yaml` に `rules.tasks` を足し、「確認は `node --test`・`claude plugin validate`・途中で打ち切る小さな確認（関数を1回呼ぶ、1幅だけ撮るなど）を基本にする」「`/ui-review` の通しの実行（review → 起票 → `--verify`）をエージェントのタスクにしない。必要なら【ユーザー】と明記したユーザー実行のタスクにするか、実行前に費用の目安を伝えて承認を得ると書いたタスクにする」を書く（design A）。`openspec instructions tasks --change reduce-ui-review-cost --json` の `rules` にその文面が出ることを確認する

## 2. B: 確認用の見本を軽量版にする

- [ ] 2.1 `tests/ui-review-fixtures/sample-app/index.html` と `styles.css` を軽量版に書き換える: 兆候は先頭の結論エリアの紫青のグラデーション背景と、全体の均一な余白・中央寄せの2つだけ。ほかは `careful-app` と同じ丁寧な組み方（カードなし・絵文字なし・コントラストは基準以上・アニメーションなし）。「今月（<n>月）」の見出しと集計の script は残す（design B）。`node --test "tests/ui-review-metrics/*.test.mjs"` が通る（`serve-source-attr.test.mjs` の「属性の数が20を超える」を含む）ことを確認する
- [ ] 2.2 `node tests/ui-review-fixtures/sample-app/serve.mjs 5173 --source-attr` で起動し、`curl` で 200 が返り、配信された HTML に `data-insp-path` が付くことを確かめる（ブラウザでの撮影はしない）
- [ ] 2.3 `.ui-review/project.md` の冒頭の説明と「アプリの概要」「技術スタック」（兆候の列挙・トークン・アイコン）を軽量版に合わせ、`README.md`・`README.en.md` の見本の説明（指摘の件数や兆候の列挙があれば）も直す。日英で内容が一致することを読み比べて確認する

## 3. 【ユーザー】変更前の測定

- [ ] 3.1 （ユーザーが実行。費用がかかる）C を入れる前の状態で Claude Code を再起動し、軽量版の home で `/ui-review home` → 推奨案で起票 → `/ui-review --verify <change名>` を通しで実行する。CLI 表示の費用（取れればトークン数）、指摘の件数、相談の回数を控え、`.ui-review-tmp/` の計測 JSON・breakage の出力・Before 画像と、起票された change の `screenshots/` を比較用に退避する。実装担当はこのタスクにチェックを付けない
- [ ] 3.2 3.1 の結果を `openspec/changes/reduce-ui-review-cost/evaluation.md` に記録する（費用・指摘の件数・相談の回数・起票と `--verify` まで通ったか。参考に PBI-18 の通しの確認の約1.9ドル・起票前に停止も書く）。指摘が3件以上、または起票・verify まで通らなかった場合は、出た指摘と原因を書いて利用者に報告し、見本の修正と再測定の要否を決めてもらう（design B）

## 4. C: 撮影用の固定関数を起動時に読み込む

- [ ] 4.1 `plugins/de-ai-ui/mcp/clock.mjs` に init script の組み立てを足す: freeze-clock.js（NOW 差し替え）に続けて、`stabilize`・`measure` は原本の関数式のまま、`injectPreview({ css, target })`・`locateSource({ attr, selectors })` はプレースホルダの行を引数の値に置き換えた関数として、`version`（原本の VERSION から読む）とともに `window.__uiReview` に書き込み不可・再定義不可で定義する。プレースホルダや VERSION の行が見つからなければエラーにする（design C）
- [ ] 4.2 `plugins/de-ai-ui/mcp/playwright.mjs` を 4.1 の組み立てを使うように直し、fixtures の5本を読んで1つの init script を書き出す（`--init-script` は1つのまま）。ファイル冒頭のコメントも直す
- [ ] 4.3 `tests/ui-review-metrics/playwright-launch.test.mjs` に足す: 組み立てた init script を `vm` で実行すると `window.__uiReview` の4関数と `version` があり、`version` が原本の VERSION と一致する。`stabilize`・`measure` の本文が原本の関数式と一致する。`injectPreview`・`locateSource` の本文が、原本とプレースホルダの行以外で一致し、引数を省いたときはプレースホルダのままと同じ扱い（注入しない・セレクタなし）になる。`window.__uiReview` を上書きできない。プレースホルダが無い原本ではエラーになる。既存の時計のテストも通る。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [ ] 4.4 `plugins/de-ai-ui/agents/ui-reviewer.md` の、stabilize.js・measure.js・inject-preview.js・locate-source.js を Read して全文を `browser_evaluate` に渡す記述をすべて、`window.__uiReview.*` の短い呼び出しに書き換える（`filename` の付け方、`injectPreview` の CSS を文字列リテラルとして正しく書くこと、`locateSource` の `selectors` をオブジェクトで渡すことを含む）。「その場で JS を書かない」「CSS で近似できない案は画像なし」は残す。スクリプトを Read する手順と「全文」「プレースホルダ」の語が撮影用スクリプトについて残っていないことを `grep` で確認する
- [ ] 4.5 `plugins/de-ai-ui/skills/ui-review/SKILL.md` の日付固定の確認（`window.__uiReviewClock?.iso`）の呼び出しで `window.__uiReview?.version` も取り、`null` なら撮影を始めず、Claude Code の再起動とプラグインの Playwright MCP の使用を案内して止める手順を足す。SKILL.md に残る全文渡しの記述（あれば）も直す。spec「撮影用の固定関数を起動時に読み込む」の3つの Scenario を手順の文面でたどれることを確認する
- [ ] 4.6 `README.md`・`README.en.md` に、プラグインの更新後は Claude Code の再起動が必要なこと（撮影用の関数を起動時に読み込むため）を足す。日英で内容が一致することを確認する
- [ ] 4.7 小さな確認: `node plugins/de-ai-ui/mcp/playwright.mjs` が作る init script と同じものをテストの組み立て関数で書き出し、`node --check` 相当で構文エラーが無いことを確かめる。`claude plugin validate plugins/de-ai-ui`（使えなければ理由を記録）と `openspec validate reduce-ui-review-cost --strict` が通ることを確認する

## 5. 【ユーザー】変更後の測定と記録

- [ ] 5.1 （ユーザーが実行。費用がかかる）Claude Code を再起動し、3.1 と同じ見本・同じ固定日時・同じ選択で `/ui-review home` → 起票 → `/ui-review --verify <change名>` を通しで実行し、CLI 表示の費用（取れればトークン数）、指摘の件数、相談の回数を控える。実行中のブラウザ操作に撮影用スクリプトの本文が出ていないかも見ておく。実装担当はこのタスクにチェックを付けない
- [ ] 5.2 3.1 と 5.1 の成果物を比べて `evaluation.md` に記録する: `node plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs diff` で計測の差分が無いこと、breakage の出力が同じこと、Before 画像に日付・フォント・動きの差が無いこと、費用の前後と差。差があれば原因を書いて利用者に報告する
- [ ] 5.3 測定で作られた change（`ui-refine-home` など）と退避した成果物を削除し、コミットに含めないことを `git status` で確認する
