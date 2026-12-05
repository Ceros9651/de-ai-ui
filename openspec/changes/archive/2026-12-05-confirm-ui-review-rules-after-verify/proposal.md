# Proposal

## Why

`/ui-review` は採用した案の「方針ルール」を、起票の直後に `docs/design-principles.md` へ追記する。verify で失敗と分かってもルールは残り、次の review はそのルールを前提に提案・「方針違反」の指摘をするので、誤りが自己強化する。ルールに適用範囲が無いため、ある画面のために決めたことが全画面に当たる点も同じ問題を広げる（PBI-14）。

## What Changes

- 起票時のルールは仮として `- [仮][<範囲>] <ルール>（<change名>）` の形で追記し、verify の通過で `[仮]` を外す。
- 各ルールに適用範囲（`全体` か画面名）を付ける。範囲は `ui-reviewer` が案ごとに提案して相談の選択肢に示す。既定は対象画面で、`全体` は根拠があるときだけ。タグの無い既存ルールは、確定した `全体` のルールとして読む。
- review では、仮のルールを「方針違反」の根拠にも案の制約にもしない。反する案には衝突を明記する。範囲外の画面のルールは適用しない。通常の実装でも、仮のルールに従う義務は無い。
- 起票で既存ルールを「更新する」場合は旧ルールを残し、仮の行に置換予定を添える。verify の通過で旧ルールを消して置き換える。
- verify の完了条件を変える: 画面の指摘が出ても、「このchangeで直す」が1件も無く、lint・テストがすべて成功か「なし」なら、検証タスクにチェックを付けて完了とする。
- review の初めに、由来の change がもう進行中でない（アーカイブ済み・削除済み）仮のルールがあれば、「確定／削除／残す」を利用者に聞く。
- ひな形、このリポジトリの `docs/design-principles.md`、README（日英）の説明を合わせる。

## Capabilities

### New Capabilities

- `ui-review-principles`: `/ui-review` が `docs/design-principles.md` に溜める方針ルールの、仮と確定の状態、適用範囲、review での効力、verify での確定と置き換え、残った仮ルールの見直し。

### Modified Capabilities

（なし）

## Impact

- 変更: `.claude/skills/ui-review/SKILL.md`（準備、レビューフロー、起票の後、検証フロー）、`.claude/agents/ui-reviewer.md`（絶対ルール、mode: review / verify、返却フォーマット）、`.claude/skills/ui-review/anti-patterns.md`（方針違反の節）、`.claude/skills/ui-review/templates/design-principles.md`、`docs/design-principles.md`、`README.md`、`README.en.md`
- 変わらないもの: 計測・撮影・プレビューのスクリプト、`project.md` の書式、起票する change の書式
- 利用先への影響: 既存のルールは書き換えない（確定・`全体` のまま効く）。この変更より前に起票され、まだ verify していない change のルールは仮にならない。
