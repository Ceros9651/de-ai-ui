# Tasks

## 1. バージョンの固定と確認

- [ ] 1.1 `playwright.mjs` の MCP を 0.0.86 で直接起動し、`browser_take_screenshot` を `filename: ".ui-review-tmp/pin-check.png"` で1枚撮って、一時プロジェクト直下の `.ui-review-tmp/` にファイルができることを確認する（できなければ作業を止めて報告する。確認後に一時ファイルを消す）
- [ ] 1.2 `playwright.mjs` に `PLAYWRIGHT_MCP_VERSION = "0.0.86"` の定数を足し、args を `@playwright/mcp@${PLAYWRIGHT_MCP_VERSION}` にして、`@latest` がリポジトリ内（`openspec/changes/archive/` を除く）に残っていないことを `grep` で確認する。`node --check plugins/de-ai-ui/mcp/playwright.mjs` が通ることも確認する
- [ ] 1.3 既存のテスト（`tests/` の実行方法に従う）を実行し、通ることを確認する

## 2. README

- [ ] 2.1 `README.md` に、固定バージョンの場所（`mcp/playwright.mjs` の `PLAYWRIGHT_MCP_VERSION`）と更新時の確認手順（書き換え → 1枚撮って `.ui-review-tmp/` に保存されるか確認 → 外れたら `ui-reviewer.md` の filename の前提を見直す）を書き、手順どおりに読めることを確認する
- [ ] 2.2 `README.en.md` に同じ内容を書き、日英で手順と固定版の記述が一致していることを確認する
