# Proposal

## Why

チケットの動作確認や `/ui-review` の1回の実行で AI クレジットを大量に使っている。PBI-18 の通しの確認では、2回の実行がそれぞれ CLI 表示で約1.9ドルかかり、どちらも起票まで届かなかった（1回は5時間の利用制限で停止）。原因は、動作確認のたびに `/ui-review` を通しで実行していること、確認用の見本で指摘が14件前後出てプレビュー撮影と相談が重いこと、撮影用スクリプト（stabilize.js 約3KB・measure.js 約20KB・inject-preview.js 約6KB）を AI が毎回 `browser_evaluate` に全文書き出し、結果にも同じコードが返ることにある（PBI-28 の調査）。

## What Changes

- **A. 通しの確認を標準にしない**: `openspec/config.yaml` の `rules.tasks` に、確認は `node --test`・`claude plugin validate`・途中で打ち切る小さな確認を基本とし、`/ui-review` の通しの実行は「費用を伝えて承認を得た場合」か「ユーザーが実行するタスク」にする、というルールを加える。
- **B. 確認用の見本を軽量版にする**: `tests/ui-review-fixtures/sample-app/` を同じ場所で、指摘が1〜2件（紫青のグラデーション、一律の中央寄せ）だけ出る小さな画面に書き換える。月の見出し（日付固定の確認用）とソース位置の属性付与は残す。配信用の `serve.mjs`・フォント・丁寧版の見本（`careful-app/`）・ビューポート（2幅）は変えない。指摘約14件の旧見本は削除する（評価の経緯は archive の記録に残る）。
- **C. 撮影用スクリプトを AI が書き出さない**: プラグインの Playwright 起動スクリプト（`mcp/playwright.mjs`）が作る init script に、安定化・計測・プレビュー注入・ソース位置の読み取りの関数を入れ、ページに `window.__uiReview` として事前に定義する。`ui-reviewer` は `() => window.__uiReview.measure()` のような短い呼び出しだけを書く。関数が無ければ撮影を止め、Claude Code（MCP）の再起動を案内する。全文を渡す手順は指示ファイルから消す。`fixtures/*.js` は唯一の原本として残す。
- **測定と記録**: 軽量版の見本で、利用者が C を入れる前は review の分析まで、入れた後は通し（review → 起票 → `--verify`）で実行し、review の消費（`ui-reviewer` のトークン数など）の前後を change の `evaluation.md` に記録する。計測 JSON の差分・崩れ判定の出力・画像を前後で比べ、結果が変わらないことも記録する。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `ui-review-capture-stability`: 撮影前の安定化を「スクリプトの全文を変えずに実行」から「撮影用ブラウザが起動時に読み込んだ固定の関数を呼ぶ」に変える。撮影用の固定関数（安定化・計測・プレビュー注入・ソース位置の読み取り）を起動時に読み込み、無ければ撮影を止めて再起動を案内する要件を加える。
- `ui-review-metrics`: 計測を「同梱スクリプトをそのまま実行」から「起動時に読み込んだ同梱の計測関数を呼ぶ」に変える（JS をその場で書かない点は変えない）。

## Impact

- `openspec/config.yaml`（tasks のルール）
- `tests/ui-review-fixtures/sample-app/index.html`・`styles.css`（軽量版に置換）、`.ui-review/project.md` と `README.md`・`README.en.md` の見本の説明
- `plugins/de-ai-ui/mcp/playwright.mjs`・`clock.mjs`（init script の組み立て）、`plugins/de-ai-ui/agents/ui-reviewer.md`・`skills/ui-review/SKILL.md`（呼び出し方の書き換え）
- `tests/ui-review-metrics/`（init script の組み立てのテスト）
- 利用者への影響: プラグインの更新後は Claude Code の再起動が必要（起動スクリプトが変わるため）。

## 対象外

- 指示ファイル（SKILL.md 約55KB・ui-reviewer.md 約54KB・anti-patterns.md 約30KB）の縮小。C で全文渡しの手順が消える分を除き、別 PBI で扱う。
- 指摘の件数に比例して review の時間が伸びる問題（プレビューを1枚ごとにページの開き直し・安定化・注入・撮影・崩れ判定と別々の呼び出しで撮っていること）は別 PBI で扱う。B の軽量版の見本ではこの伸び方を測れないので、その PBI では指摘が10件前後出る見本（削除した旧見本はコミット `15e8845` の時点の `tests/ui-review-fixtures/sample-app/` にある）で測る。
