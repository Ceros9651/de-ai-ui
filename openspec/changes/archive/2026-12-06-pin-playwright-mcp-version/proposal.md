# Proposal

## Why

撮影用の Playwright MCP は `npx @playwright/mcp@latest` で起動しており、起動のたびに最新版が使われる。`ui-reviewer.md` が前提にしている「`browser_take_screenshot` の `filename` はリポジトリ直下基準で、`.ui-review-tmp/` に保存される」という挙動はバージョン依存なので、Playwright MCP の更新で黙って壊れ、スクショが想定外の場所に出る危険がある（PBI-19）。

## What Changes

- `plugins/de-ai-ui/mcp/playwright.mjs` の起動引数 `@playwright/mcp@latest` を、動作確認済みの固定バージョン（0.0.86）にする。バージョンは `PLAYWRIGHT_MCP_VERSION` という定数1か所に置く。
- 固定する前に、0.0.86 を直接起動して `browser_take_screenshot` を `filename: ".ui-review-tmp/..."` で1枚撮り、`.ui-review-tmp/` に保存されることを確認する（フルの `/ui-review` は走らせない）。
- README（日英）に、固定バージョンの場所と、更新時の確認手順（定数を書き換える → 1枚撮って保存先を確認する → 外れていれば `ui-reviewer.md` の filename の前提を見直す）を書く。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `plugin-distribution`: 同梱する Playwright MCP のバージョンを固定する要件と、更新時の確認手順を README に書く要件を足す

## Impact

- コード: `plugins/de-ai-ui/mcp/playwright.mjs`（定数の追加と args）
- ドキュメント: `README.md`、`README.en.md`
- 利用者の `.mcp.json` やプラグインの配布構成は変わらない。初回起動時に固定版が npx で取得される。
