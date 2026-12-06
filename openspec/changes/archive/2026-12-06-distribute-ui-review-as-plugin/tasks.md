# Tasks

## 1. プラグインの骨組みと移動

- [x] 1.1 `.claude-plugin/marketplace.json` と `plugins/de-ai-ui/.claude-plugin/plugin.json`（version なし）と `plugins/de-ai-ui/LICENSE` を作り、`.claude/skills/{ui-review,grill-me,grilling}` と `.claude/agents/ui-reviewer.md` を `git mv` で移す（design Decision 1）。`claude plugin validate .` と `claude plugin validate plugins/de-ai-ui` が通ることを確認する
- [x] 1.2 `tests/ui-review-metrics/*.test.mjs` の参照パスを移動先に直す。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 1.3 `.claude/settings.json` でこのリポジトリを marketplace として登録しプラグインを有効にする。相対パスで読めなければ `--plugin-dir` の手順に切り替える（Decision 6）。再起動後にスキル一覧へ `de-ai-ui:ui-review`・`de-ai-ui:grill-me`・`de-ai-ui:grilling` が出ることを確認する
- [x] 1.4 `/de-ai-ui:grill-me` を実行し、同じプラグインの `grilling` が呼ばれることを、このリポジトリと、自作の `grilling` スキルがあるリポジトリの両方で確認する（`grill-me/SKILL.md` の呼び出し先は `de-ai-ui:grilling` にする。Decision 4）
- [x] 1.5 `.claude/commands/opsx/propose.md` と `.claude/skills/openspec-propose/SKILL.md` の呼び出しを `de-ai-ui:grilling` にし、`grill-me` / `grilling` の `SOURCE.md` の説明と更新手順のパスを直す。更新手順のコマンドを記録済みの SHA で実行して差分が出ないことと、`openspec/specs/grill-me-skill/spec.md` の Purpose の `.claude/` の記述をプラグインに直したことを確認する

## 2. 利用者の状態の分離

- [x] 2.1 このリポジトリの `project.md` を `.ui-review/project.md` に移し、`.ui-review/references.md` を置き、配布側の `references.md` は `templates/references.md`（空の一覧）にする。`plugins/` に `project.md` と `references.md` の実体（`templates/` 以外）が無いことを確認する
- [x] 2.2 `SKILL.md`、`ui-reviewer.md`、`anti-patterns.md`、`templates/`、fixtures のコメントのパスを Decision 2 の書き方に直し、準備の手順に「`.ui-review/` に無いときだけひな形から作る」を書く。`plugins/` 内を `.claude/skills` で検索して、残るのが旧導入の引き継ぎの記述だけであることを確認する
- [x] 2.3 `SKILL.md` の準備に旧導入の引き継ぎを足す（Decision 5）。spec「旧導入の状態を引き継ぐ」の2つの Scenario を手順の文面でたどれることを確認する
- [x] 2.4 `SKILL.md` の準備に `.ui-review-tmp/` の ignore の確認（`git check-ignore`）と、承認後の追記を足す。spec「一時フォルダの ignore は確認してから追記する」の2つの Scenario をたどれることを確認する

## 3. 同梱の Playwright MCP と固定日時

- [x] 3.1 `plugins/de-ai-ui/mcp/playwright.mjs` を作る（Decision 3）。`tests/ui-review-metrics/playwright-launch.test.mjs` で、値あり／ファイル無し／行無し／ひな形の `<…>`／不正な日時、のそれぞれの固定値と、差し替え後の init script を実行したときの `__uiReviewClock.iso` を確かめ、テストが通ることを確認する
- [x] 3.2 `plugins/de-ai-ui/.mcp.json` を作り、リポジトリ直下の `.mcp.json` を削除する。再起動後に Windows で `mcp__plugin_de-ai-ui_playwright__browser_navigate` が使え、撮った画像が `.ui-review-tmp/` に出ることを確認する
- [x] 3.3 `ui-reviewer.md` の `tools` と本文のツール名、`SKILL.md` の準備の5（Playwright の確認と固定日時の食い違いの案内。`.mcp.json` の編集の案内は削除）、サブエージェント名、利用者向けのコマンド名を直す（Decision 4）。`templates/project.md` と `.ui-review/project.md` の「撮影の固定日時」を「この欄だけを変えて再起動する」に直し、`freeze-clock.js` の冒頭コメントも合わせる。旧ツール名 `mcp__playwright__` と旧い案内が `plugins/` に残っていないことを検索で確認する

## 4. 文書

- [x] 4.1 `README.md` と `README.en.md` の導入手順を、marketplace の追加と project スコープのインストールに置き換え、コマンド名、状態の置き場所（`.ui-review/` はコミットする）、旧導入からの移行、`CLAUDE.md` に足す例の参照パス、構成、開発者向けの読み込み方、出典の表記（`grill-me` は呼び出し先の1行だけ改変）を直す。`cp -r` の手順が残っていないことを確認する

## 5. 確認

- [x] 5.1 `node --test "tests/ui-review-metrics/*.test.mjs"` と `openspec validate distribute-ui-review-as-plugin --strict` が通ることを確認する
- [x] 5.2 OpenSpec のコマンドと自作の `.claude/skills/grilling/` を置いた別の一時リポジトリに、このリポジトリをローカル marketplace として導入し、既存ファイルが変わらないこと（`git status` と内容の比較）と、配布物に OpenSpec 関連が無いことを確認する
- [ ] 5.3 5.2 のリポジトリに見本アプリを置いて `/de-ai-ui:ui-review` の初回設定から起票と `--verify` まで通し、`${CLAUDE_PLUGIN_ROOT}` のパス、サブエージェント、撮影、固定日時の変更が動くことを確認する。プラグインを入れ直して `.ui-review/` の2ファイルが変わらないことも確認する（見送り: 起票・`--verify`・入れ直し後の状態保持は未確認。必要になった時点で確認する）
- [x] 5.4 5.2 のリポジトリに旧手順（`cp -r`）の状態を作り、引き継ぎで参考アプリと設定がコピーされ、旧ファイルが残ることを確認する
- [ ] 5.5 （ユーザーが実行）main へのマージ後、README の手順で GitHub から導入できることを確認する。実装担当はこのタスクにチェックを付けない
