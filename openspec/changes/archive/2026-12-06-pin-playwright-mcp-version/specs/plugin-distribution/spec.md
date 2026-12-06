## ADDED Requirements

### Requirement: 同梱の Playwright MCP のバージョンを固定する

プラグインが起動する撮影用の Playwright MCP（`@playwright/mcp`）は、動作確認済みの固定バージョンで起動しなければならない（SHALL）。`latest` など、起動のたびに解決先が変わる指定を使ってはならない（MUST NOT）。固定バージョンは起動スクリプト内の1か所だけに書かれ、固定バージョンでは `browser_take_screenshot` の `filename` に指定した `.ui-review-tmp/` 配下のパスにスクショが保存されることを確認済みでなければならない（SHALL）。README（日英）は、固定バージョンの場所と、更新時の確認手順（バージョンの書き換え、スクショ1枚の保存先の確認、外れた場合に `ui-reviewer.md` の filename の前提を見直すこと）を記載しなければならない（SHALL）。

#### Scenario: 固定バージョンで起動する

- **WHEN** プラグインの撮影用 MCP が起動する
- **THEN** `npx` に渡る `@playwright/mcp` の指定は `@latest` ではなく固定バージョンで、同じ指定がどの起動でも使われる

#### Scenario: スクショが一時ディレクトリに保存される

- **WHEN** 固定バージョンの MCP で `browser_take_screenshot` を `filename: ".ui-review-tmp/check.png"` で実行する
- **THEN** プロジェクト直下の `.ui-review-tmp/check.png` にファイルができる

#### Scenario: バージョンを更新する人が手順を見つけられる

- **WHEN** 利用者が README の Playwright MCP の更新の項を読む
- **THEN** 書き換える場所、撮影して確認する方法、確認で外れたときの見直し先が分かる
