# Proposal

## Why

PR #3 で `/ui-review` の指摘件数上限（5件）を撤廃し、日本語版 README.md も更新したが、英語版 README.en.md には「最大5件」「残りは次回に回せる」という旧仕様の記述が残っており、両言語の README が矛盾している（PBI-2）。英語版の読者が誤った挙動を前提に導入してしまうため、配布物として整合させる。

## What Changes

- README.en.md 手順1（11行目）の "reports up to 5 issues, most important first" を、件数の上限なく重要度順にすべて指摘する旨に書き換える（日本語版 11行目に対応）。
- README.en.md Design decisions（110行目）の "At most 5 issues per review. The rest are summarized and can be left for the next review." を、上限なし・1回のレビューで全件を相談・採用分は1つの change でまとめて直す・次回に先送りしない旨に書き換える（日本語版 110行目に対応）。
- その他の節は日本語版と内容が一致していることを確認するのみで、変更しない。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

（なし）— ドキュメントのみの修正で、スキルの挙動は PR #3 で変更済み。`.openspec.yaml` に `skip_specs: true` を設定する。

## Impact

- 変更対象: `README.en.md` のみ（2箇所）
- コード・スキル定義（`.claude/`）・日本語版 README.md への変更なし
