# Design

## Context

- 配布物は `.claude/` 配下にあり、このリポジトリの開発用の OpenSpec スキル・コマンドと同じ場所にある。利用者の状態（`project.md`、`references.md`、`freeze-clock.js` の固定日時）も配布ファイルと混ざっている。
- `SKILL.md`、`ui-reviewer.md`、`anti-patterns.md`、fixtures、テストは `.claude/skills/ui-review/...` の固定パスを参照している。
- プラグインの制約（公式ドキュメントで確認した内容）:
  - marketplace の `source` に指定したディレクトリがキャッシュにコピーされ、更新のたびに版ごとの別ディレクトリになる。
  - `${CLAUDE_PLUGIN_ROOT}` は、スキル・エージェントの Markdown 本文と MCP の `command` / `args` / `env` で置換される。Bash の環境変数には無く、`Read` で読むファイルの中身は置換されない。
  - スキルとエージェントは `<プラグイン名>:<名前>`、同梱 MCP のツールは `mcp__plugin_<プラグイン名>_<サーバー名>__<ツール>` になる。

## Goals / Non-Goals

**Goals:**
- 配布ファイル（置き換わる）と利用者の状態（残る）をディレクトリで分ける
- 指示ファイル中の固定パスを、プラグインの置き場所に依存しない形にする

**Non-Goals:**
- `/ui-review` のレビュー内容・検出基準・起票の形式の変更
- OpenSpec のスキル・コマンド自体の改変（呼び出すスキル名の修正を除く）
- `docs/design-principles.md` と `.ui-review-tmp/` の場所の変更
- 旧コピーの自動削除

## Decisions

### 1. 配置

```
.claude-plugin/marketplace.json      name: de-ai-ui, plugins[0].source: ./plugins/de-ai-ui
plugins/de-ai-ui/
  .claude-plugin/plugin.json         name: de-ai-ui（version は書かない）
  .mcp.json                          playwright サーバー
  mcp/playwright.mjs                 起動スクリプト
  agents/ui-reviewer.md
  skills/ui-review/                  SKILL.md, anti-patterns.md, fixtures/, templates/
  skills/grill-me/, skills/grilling/
  LICENSE
.ui-review/                          このリポジトリ自身の利用者状態（project.md, references.md）
.claude/                             開発用（OpenSpec）と settings.json
```

- 直下をプラグインにする案は、`tests/`・`openspec/`・OpenSpec のスキルまでコピーされるので採らない。`.claude/` を plugin.json のパス指定で指す案は、公式に例が無く、同じ理由で採らない。
- `version` を省くとコミットごとに新しい版になる。リリース運用が無いので、上げ忘れで更新が届かない事態を避ける。
- ファイルは `git mv` で移し、履歴を保つ。

### 2. パスの書き方

- 配布ファイル: `SKILL.md` と `ui-reviewer.md` の本文では `${CLAUDE_PLUGIN_ROOT}/skills/ui-review/...` と書く。node の引数は引用符で囲む（パスに空白があっても動くように）。
- `anti-patterns.md`、`templates/`、fixtures のコメントは置換されないので、配布ファイルのパスを書かない。必要なら「SKILL.md / ui-reviewer が示すパスの `metrics.mjs`」のように指す。
- 利用者の状態: リポジトリ直下からの相対で `.ui-review/...` と書く。
- `skills/ui-review/project.md` と `references.md` は配布から外し、`templates/project.md` と `templates/references.md`（空の一覧）をひな形にする。

### 3. Playwright MCP と固定日時

- 同梱の `.mcp.json` は `node ${CLAUDE_PLUGIN_ROOT}/mcp/playwright.mjs ${CLAUDE_PROJECT_DIR}` を起動する。
- 起動スクリプトは `<プロジェクト>/.ui-review/project.md` の「固定日時: `YYYY-MM-DDTHH:MM:SS`」の行を読み、`freeze-clock.js` の `NOW` を差し替えた内容を OS の一時ディレクトリに書き出し、それを `--init-script` にして `npx @playwright/mcp@latest --isolated --output-dir <プロジェクト>/.ui-review-tmp` を stdio をつないだまま起動する。終了コードとシグナルは引き継ぐ。
- 値の読み取りと差し替えは、副作用の無い関数にして `node --test` で確かめる。ファイルが無い、行が無い、ひな形の `<…>` のまま、日時として不正、のときは既定値（不正な値は stderr に1行出す）。
- 初回はサーバーが `project.md` より先に起動しているので、`SKILL.md` はレポートの `clock.iso` と `project.md` の値を比べ、違えば再起動を案内する。
- 代案の「利用者のリポジトリに `freeze-clock.js` を複製する」は、複製が更新されず、設定前に参照先が無いので採らない。利用者の `.mcp.json` に書き続ける案は、版ごとに変わるキャッシュのパスを指せないので採らない。
- Windows では `npx` が `.cmd` なのでシェル経由の起動が要る。引数は引用符で囲む。

### 4. 名前の変化

- `ui-reviewer` の `tools` と本文の MCP ツール名を `mcp__plugin_de-ai-ui_playwright__browser_*` にする。
- サブエージェントの呼び出しは `de-ai-ui:ui-reviewer`。利用者向けの案内文のコマンド名は `/de-ai-ui:ui-review` にする。
- `grill-me/SKILL.md` の呼び出し先だけを `de-ai-ui:grilling` に置き換える。上流のままの `"grilling"` は、利用者に同名のスキルがあるとそちらに解決されることを実機で確認した。上流との違いはこの1行だけにし、`SOURCE.md` の更新手順に置き換えのコマンドを入れる。

### 5. 旧導入の引き継ぎ

- `SKILL.md` の準備の最初（プロジェクト設定の前）で、ファイルごとに「`.ui-review/` に無く、旧位置にある」ものを調べる。対象は、`status: configured` の `project.md`、`##` の項目がある `references.md`、旧 `fixtures/` のうち配布物に無いファイル（データ準備スクリプト）。
- 旧 `freeze-clock.js` の `NOW` が旧 `project.md` の固定日時と違う場合は、どちらを書くかを聞く。
- コピーのみ行い、旧コピー（`.claude/skills/ui-review/`、`.claude/agents/ui-reviewer.md`、`grill-me` / `grilling`、旧手順で混ざった OpenSpec のスキル・コマンド）と `.mcp.json` の旧 `playwright` 項目は、削除の対象として伝えるだけにする。OpenSpec のファイルと `grill*` は、利用者自身のものかもしれないと添える。

### 6. このリポジトリでの読み込み

- `.claude/settings.json` の `extraKnownMarketplaces` にこのリポジトリのディレクトリを登録し、`enabledPlugins` で `de-ai-ui@de-ai-ui` を有効にする。ローカルの marketplace はその場のファイルを読むので、編集が反映される。
- 相対パスの登録が動かなければ、`claude --plugin-dir ./plugins/de-ai-ui` で起動する手順を README の開発者向けの節に書く方式にする（利用者ごとの絶対パスはコミットしない）。
- `/opsx:propose` と `openspec-propose` の呼び出しは `de-ai-ui:grilling` にする。

## Risks / Trade-offs

- [配布ファイルがリポジトリの外にあり、`Read` や `node` の実行で許可の確認が出る] → 実機で確認し、出る場合は README に書く。
- [利用者が自分の `playwright` MCP も持っていると2つ動く] → 名前が分かれるので衝突しない。旧手順で足した項目は削除を案内する。
- [project スコープでも、有効なプロジェクトでは常に MCP が起動する] → README に書く。
- [`.mcp.json` のツール名や `${...}` の置換がドキュメントと違う] → 別のリポジトリに実際に導入して、review と verify を1回ずつ通して確かめる。
- [起動スクリプトが増え、起動失敗の原因が1つ増える] → 失敗理由を stderr に出し、関数部分はテストする。

## Migration Plan

1. main にマージすると、README の手順で marketplace を追加できる。
2. 旧導入の利用者はプラグインを入れ、`/de-ai-ui:ui-review` の引き継ぎの後に旧コピーを手で削除する。
3. 戻す場合はコミットを revert する。利用者の旧ファイルは消していないので、そのまま使える。
