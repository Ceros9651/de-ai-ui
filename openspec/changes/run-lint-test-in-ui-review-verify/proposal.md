# Proposal

## Why

`ui-reviewer` は lint・テストを実行せず、該当タスクを「メイン側で確認」と返すが、`SKILL.md` の検証フローにはメインがコマンドを実行する手順が無い。そのため lint やテストが落ちていても、画面の判定がすべて OK なら verify が検証タスクにチェックを付けて完了にできる（PBI-13）。

## What Changes

- 検証フロー（`/ui-review --verify`）で、メイン側が `project.md` の「テスト・lint のコマンド」を Bash で実行し、結果をコマンドごとに「成功／失敗／未実行／なし」で報告する。
- 失敗したら、利用者に直すかを聞かずに、修正タスクを tasks.md の検証タスクの直前に追記し、検証タスクにはチェックを付けない。change と無関係に見える既存の失敗も同じ扱いにする。
- コマンドが見つからない・依存が未インストール・タイムアウトなど、検査が走らなかった場合は「未実行」とし、検証タスクにチェックを付けず、修正タスクは追記せずに理由と直し方を伝える。
- 「テスト・lint のコマンド」の欄が明示的に「なし」なら、実行せず「なし」と報告し、他がすべて OK なら完了できる。欄が空・無い・ひな形のまま・コマンドとして読めない場合は、利用者にコマンドを聞いて `project.md` に書いてから実行する。
- tasks.md の「lint・テストが通ることを確認する」タスクのチェックは、verify の実行結果に合わせて付け直す（成功なら付け、失敗なら外す）。
- `project.md` のひな形で、コマンドを1つずつバッククォートで書く形と「なし」の書き方を示し、初回のプロジェクト設定でこの欄を必ず埋める。

## Capabilities

### New Capabilities

- `ui-review-verify-checks`: verify でプロジェクトの lint・テストを実際に実行し、その結果を報告して、検証タスクと確認タスクのチェックに反映する。

### Modified Capabilities

（なし）

## Impact

- 変更: `.claude/skills/ui-review/SKILL.md`（プロジェクト設定、起票の tasks.md のひな形、検証フロー）、`.claude/agents/ui-reviewer.md`（mode: verify の lint・テストのタスクの扱いと返却フォーマット）、`.claude/skills/ui-review/templates/project.md` と `.claude/skills/ui-review/project.md`（「テスト・lint のコマンド」の欄）、`README.md`、`README.en.md`
- 変わらないもの: `fixtures/` 配下のスクリプト、レビューフローの撮影・計測・相談、`ui-reviewer` が Bash で実行してよいコマンド（lint・テストは引き続き実行しない）
- 影響: verify の時間がコマンドの実行時間だけ延びる。これまで完了できた change でも、lint・テストが落ちていれば完了にならない。
