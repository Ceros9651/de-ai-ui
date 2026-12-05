# Spec Delta

## ADDED Requirements

### Requirement: 依存スキルを同じプラグインに同梱する
`grill-me` が呼ぶ `grilling` スキルは同じプラグインに同梱しなければならない（SHALL）。どちらか一方だけが配布される状態にしてはならない（MUST NOT）。

#### Scenario: プラグインを入れただけで動く
- **WHEN** README の手順どおりにプラグインを導入し、`/de-ai-ui:grill-me` を実行する
- **THEN** 追加のインストール（`npx skills add` など）なしで `grilling` まで動作する

## MODIFIED Requirements

### Requirement: /grill-me で明示的に呼び出せる
de-ai-ui プラグインを導入したリポジトリの Claude Code で、`/de-ai-ui:grill-me` を入力すると grill-me スキルが起動し、同じプラグインの `grilling` スキルに処理を渡さなければならない（SHALL）。`grill-me` はモデルの判断で自動起動してはならない（MUST NOT）。

#### Scenario: スラッシュコマンドで起動する
- **WHEN** 利用者が `/de-ai-ui:grill-me` と入力する
- **THEN** grill-me スキルが読み込まれ、続けて `grilling` スキルが呼ばれて質問ラウンドが始まる

#### Scenario: 明示しなければ grill-me は起動しない
- **WHEN** 利用者が grill-me を呼び出さずに通常の依頼をする
- **THEN** grill-me スキルは自動では起動しない

### Requirement: 出典とライセンスを表記する
同梱した2スキルには、取り込み元（リポジトリ URL・パス・コミット SHA）と上流の MIT ライセンス全文（著作権表示を含む）を残さなければならない（SHALL）。README には `/grill-me` が第三者のスキルであることと出典を記載しなければならない（SHALL）。

#### Scenario: スキルのディレクトリから出典を辿れる
- **WHEN** 利用者がプラグインの `skills/grill-me/` または `skills/grilling/` を開く
- **THEN** 取り込み元とコミット SHA、Matt Pocock 氏の MIT ライセンス表記が確認できる

#### Scenario: README から出典が分かる
- **WHEN** 利用者が README.md / README.en.md の構成・ライセンス節を読む
- **THEN** `/grill-me` と `grilling` が mattpocock/skills 由来（MIT）であると分かる

## REMOVED Requirements

### Requirement: 依存スキルを同梱する
**Reason**: `.claude/` をコピーする導入を廃止するため、コピーを前提にした要件と Scenario が成り立たない
**Migration**: 「依存スキルを同じプラグインに同梱する」に置き換える
