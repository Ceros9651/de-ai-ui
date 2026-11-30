# grill-me-skill Specification

## Purpose
de-ai-ui の `.claude/` に、計画や設計を質問攻めで詰める `/grill-me` スキル（上流 mattpocock/skills の取り込み）を同梱し、開発者と配布先の利用者が同じ手順で使えるようにする。

## Requirements

### Requirement: /grill-me で明示的に呼び出せる
`.claude/` を導入したリポジトリの Claude Code で、`/grill-me` を入力すると grill-me スキルが起動し、依存先の `grilling` スキルに処理を渡さなければならない（SHALL）。`grill-me` はモデルの判断で自動起動してはならない（MUST NOT）。

#### Scenario: スラッシュコマンドで起動する
- **WHEN** 利用者が `/grill-me` と入力する
- **THEN** grill-me スキルが読み込まれ、続けて `grilling` スキルが呼ばれて質問ラウンドが始まる

#### Scenario: 明示しなければ grill-me は起動しない
- **WHEN** 利用者が `/grill-me` を入力せずに通常の依頼をする
- **THEN** grill-me スキルは自動では起動しない

### Requirement: 依存スキルを同梱する
`grill-me` が呼ぶ `grilling` スキルは同じ `.claude/skills/` に同梱しなければならない（SHALL）。どちらか一方だけが配布される状態にしてはならない（MUST NOT）。

#### Scenario: .claude/ をコピーしただけで動く
- **WHEN** README の導入手順どおり `.claude/` を別リポジトリにコピーし、`/grill-me` を実行する
- **THEN** 追加のインストール（`npx skills add` など）なしで `grilling` まで動作する

### Requirement: 上流の原文と一致させる
2スキルの `SKILL.md` は、取り込み元として記録したコミット時点の上流ファイルと内容が一致しなければならない（SHALL）。翻訳・質問形式の変更などの改変を加えてはならない（MUST NOT）。

#### Scenario: 上流との差分がない
- **WHEN** 記録したコミット SHA の上流 `SKILL.md` と、同梱した `SKILL.md` を比較する
- **THEN** 改行コードの違いを除いて差分がない

### Requirement: 出典とライセンスを表記する
同梱した2スキルには、取り込み元（リポジトリ URL・パス・コミット SHA）と上流の MIT ライセンス全文（著作権表示を含む）を残さなければならない（SHALL）。README には `/grill-me` が第三者のスキルであることと出典を記載しなければならない（SHALL）。

#### Scenario: スキルのディレクトリから出典を辿れる
- **WHEN** 利用者が `.claude/skills/grill-me/` または `.claude/skills/grilling/` を開く
- **THEN** 取り込み元とコミット SHA、Matt Pocock 氏の MIT ライセンス表記が確認できる

#### Scenario: README から出典が分かる
- **WHEN** 利用者が README.md / README.en.md の構成・ライセンス節を読む
- **THEN** `/grill-me` と `grilling` が mattpocock/skills 由来（MIT）であると分かる
