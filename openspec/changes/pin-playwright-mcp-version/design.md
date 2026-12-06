## Context

背景は proposal.md の Why を参照。撮影用 MCP の `@playwright/mcp` の指定は `.mcp.json` ではなく、`.mcp.json` から呼ばれる `plugins/de-ai-ui/mcp/playwright.mjs` の `args`（`"@playwright/mcp@latest"`）にある。README には `@latest` の記述は無く、`npx` で起動するとだけ書かれている。`--output-dir` はスナップショットやログの出力先で、スクショの `filename` はリポジトリ直下基準（`ui-reviewer.md` の前提）。

## Goals / Non-Goals

**Goals:**
- 起動のたびに解決先が変わらないようにする。
- 固定版で、スクショが `.ui-review-tmp/` に保存されることを確認した状態にする。
- 更新する人が、書き換える場所と確認手順を README で見つけられるようにする。

**Non-Goals:**
- フル `/ui-review` の通し実行による確認（AI クレジットを大きく使うため）。
- 保存先の自動確認スクリプトや、新しいバージョンの自動追従。
- `.mcp.json` の構成変更。

## Decisions

1. **固定版は 0.0.86**。確認時点の npm latest。実際に撮影して確認してから固定する。確認で想定外の保存先になった場合は、そのバージョンでは固定せず、結果を見て再検討する。
2. **書き場所は `playwright.mjs` の定数 `PLAYWRIGHT_MCP_VERSION` の1か所**。args は `` `@playwright/mcp@${PLAYWRIGHT_MCP_VERSION}` `` で組む。`.mcp.json` に直接書く案は、`--init-script` など動的な引数のために起動スクリプト経由をやめられないので採らない。README はこの定数を指す。
3. **確認は MCP を直接起動して1枚撮る**。`node plugins/de-ai-ui/mcp/playwright.mjs <一時ディレクトリ>` を起動し、`browser_take_screenshot` を `filename: ".ui-review-tmp/pin-check.png"` で1回実行して、一時ディレクトリ直下の `.ui-review-tmp/` にできることを見る。確認後は一時ファイルを消す。
4. **README の手順は短く**: 定数の書き換え → 1枚撮って保存先を確認 → 外れたら `ui-reviewer.md` の filename の前提を見直す。日英で同じ内容。

## Risks / Trade-offs

- 固定すると新しい Playwright MCP の修正を自動では受けられない → 更新手順を README に書くことで、確認付きの更新に替える。
- 確認が1枚の撮影なので、`ui-reviewer` の全工程の互換は保証しない → 受入条件の範囲（保存先）に絞る。
