# Proposal

## Why

導入手順の `cp -r .claude/.` は、OpenSpec のスキル・コマンドまで利用者のリポジトリに上書きコピーする。利用者の状態（`project.md`、`references.md`）も配布ファイルと同じ場所にあるため、再導入すると選んだ参考アプリと設定が消える（PBI-18）。

## What Changes

- **BREAKING** 配布を Claude Code プラグイン（このリポジトリを marketplace にする）に切り替え、`cp -r` による導入手順を廃止する。呼び出しは `/de-ai-ui:ui-review`、`/de-ai-ui:grill-me` になる。
- 配布物（ui-review、ui-reviewer、grill-me、grilling、Playwright MCP の設定）を専用ディレクトリ `plugins/de-ai-ui/` に移す。OpenSpec のスキル・コマンドは配布物に含めない。
- **BREAKING** 利用者ごとの状態（`project.md`、`references.md`、データ準備スクリプト）を、利用者のリポジトリの `.ui-review/` に移す。`docs/design-principles.md` は場所を変えない。
- Playwright MCP をプラグインに同梱し、利用者の `.mcp.json` を手で編集する手順をなくす。撮影の固定日時は、同梱の起動スクリプトが `.ui-review/project.md` から読む（`freeze-clock.js` を利用者が編集しない）。
- 以前の `cp -r` で導入した利用者の `project.md` / `references.md` は、`/ui-review` が検出し、確認してから `.ui-review/` にコピーする。旧ファイルは消さない。
- `.ui-review-tmp/` が ignore されていなければ、`/ui-review` が確認してから `.gitignore` に追記する。
- README（日英）を、project スコープでのプラグイン導入手順に書き換える。
- このリポジトリ自身は `.claude/settings.json` で自分のプラグインを有効にし、`/opsx:propose` が呼ぶスキル名を合わせる。

## Capabilities

### New Capabilities

- `plugin-distribution`: プラグインとしての配布内容、利用者の既存ファイルと状態の保持、旧導入からの移行、同梱する Playwright MCP

### Modified Capabilities

- `grill-me-skill`: `.claude/` のコピーを前提にした呼び出し・同梱・出典の要件を、プラグインでの配布に合わせる。上流との一致は、呼び出し先のスキル名の置き換えを例外にする
- `ui-review-capture-stability`: 撮影の固定日時を、プロジェクト設定の値から読んで固定する

## Impact

- 移動: `.claude/skills/ui-review/`、`.claude/skills/grill-me/`、`.claude/skills/grilling/`、`.claude/agents/ui-reviewer.md` → `plugins/de-ai-ui/`
- 追加: `.claude-plugin/marketplace.json`、`plugins/de-ai-ui/.claude-plugin/plugin.json`、`plugins/de-ai-ui/.mcp.json`、起動スクリプト、`.claude/settings.json`
- 削除: リポジトリ直下の `.mcp.json`
- 変更: `SKILL.md`、`ui-reviewer.md`、`anti-patterns.md`、`templates/`、`fixtures/`、`README.md`、`README.en.md`、`.claude/commands/opsx/propose.md`、`.claude/skills/openspec-propose/SKILL.md`、`tests/ui-review-metrics/*.test.mjs` の参照パス
- このリポジトリの設定: `project.md` を `.ui-review/` に移す
- 利用者への影響: 旧導入の利用者は、プラグインを入れた後に旧コピーを手で削除する
