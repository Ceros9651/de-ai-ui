# Proposal

## Why

`/ui-review` で修正方針を決める前や、変更計画（OpenSpec の change）を起票する前に、計画の抜け漏れを質問攻めで洗い出す手段がほしい（PBI-22）。Matt Pocock 氏の公開スキル `grill-me`（[skills.sh](https://www.skills.sh/mattpocock/skills/grill-me)、MIT）がちょうどこの用途なので、自作せずにそのまま取り込み、de-ai-ui の利用者にも同じスキルを配布する。

## What Changes

- 上流リポジトリ [mattpocock/skills](https://github.com/mattpocock/skills) から次の2スキルを、本文を改変せずに `.claude/skills/` へ取り込む。
  - `grill-me`（`skills/productivity/grill-me/SKILL.md`）… `/grill-me` で明示的に呼ぶ入口。中身は「`grilling` スキルを呼ぶ」だけのシム。
  - `grilling`（`skills/productivity/grilling/SKILL.md`）… 実体。設計ツリーを「ラウンド」単位で詰め、各質問に推奨回答を付け、事実は自分（サブエージェント）で調べ、決定はユーザーに委ねる。
  - `grill-me` は `grilling` に依存するため、両方を取り込まないと動かない。
- 取り込み元（リポジトリ・パス・コミット SHA）と上流の MIT ライセンス表記を、スキルのディレクトリ内に残す。
- `README.md` / `README.en.md` の「構成」に2スキルを追記し、`/grill-me` の簡単な使いどころと出典を記載する。導入手順は `.claude/` を丸ごとコピーする現行のままで、利用者にも自動的に配布される。

## Capabilities

### New Capabilities

- `grill-me-skill`: `.claude/` に同梱する `/grill-me`（と依存先 `grilling`）スキルの提供条件。呼び出し方、上流との一致、出典・ライセンス表記を定める。

### Modified Capabilities

（なし）— 既存スペックはなく、`/ui-review` の挙動も変えない。

## Impact

- 追加: `.claude/skills/grill-me/`、`.claude/skills/grilling/`（各 `SKILL.md` ＋出典・ライセンス表記）
- 変更: `README.md`、`README.en.md`（構成・ライセンス節への追記）
- 配布物: README の導入手順で `.claude/` をコピーした利用者のリポジトリにも2スキルが入る。利用者の環境に同名スキル（例: ユーザー単位の `grill-me`）がある場合はプロジェクト側が優先されうる点を README に注記する。
- コード・`ui-reviewer` エージェント・`/ui-review` スキルへの変更なし。依存パッケージの追加なし（`npx skills` CLI は使わない）。
