# Design

## Context

- 上流 [mattpocock/skills](https://github.com/mattpocock/skills)（MIT, © 2026 Matt Pocock）では、`grill-me` は次の3行だけのシムで、実体は別スキル `grilling` にある。
  ```markdown
  ---
  name: grill-me
  description: A relentless interview to sharpen a plan or design.
  disable-model-invocation: true
  ---

  Call the Skill tool with "grilling".
  ```
- `grilling` は `disable-model-invocation` を持たず、「grill」系の言い回しでモデルが自動起動しうる。
- 各スキルには Codex 向けの `agents/openai.yaml` も同梱されている。
- このリポジトリは `.claude/` を丸ごとコピーする方式で配布している（README「導入」）。既存スキルは `.claude/skills/<name>/SKILL.md` の平置き。
- 本 change 作成時点の上流 `main` のコミット: `adadb05629fd2a12717e1db6b4aa698116b6c3c9`

## Goals / Non-Goals

**Goals:**
- `/grill-me` が `.claude/` だけで完結して動く（spec「依存スキルを同梱する」）
- 上流に追従しやすい形（原文のまま・取り込み元のコミットを記録）で置く

**Non-Goals:**
- 日本語化や AskUserQuestion 形式への書き換え（ユーザー判断で原文のまま）
- `/ui-review` からの `grill-me` 呼び出しなど、既存スキルとの連携
- 上流の更新を自動で取り込む仕組み
- `grill-with-docs` など上流の他スキルの取り込み

## Decisions

### D1. ファイルを手でコピーする（`npx skills add` を使わない）
`gh api repos/mattpocock/skills/contents/<path>?ref=<SHA>` で取得した原文を `.claude/skills/grill-me/SKILL.md` と `.claude/skills/grilling/SKILL.md` に置く。
- 代替案: `npx skills add ... --skill grill-me`。導入先や付随ファイルの置き方が CLI 任せになり、依存先の `grilling` が入るかも CLI の挙動次第。配布物として中身を固定・レビューしたいので手動コピーにする。

### D2. `grill-me` と `grilling` の2スキルを同梱し、名前も上流のまま
シムが `"grilling"` という名前でスキルを呼ぶため、ディレクトリ名・`name:` は上流と同じにする。`grill-me` だけ取り込んでシムを `grilling` の本文で置き換える案は「原文のまま」に反し、上流追従時の差分も増えるため採らない。

### D3. 出典は各スキルのディレクトリに `SOURCE.md` と `LICENSE` を置いて残す
- `SOURCE.md`: 取り込み元リポジトリ URL、上流パス、コミット SHA、取り込み日、「本文は改変していない」旨、更新手順（同じ `gh api` コマンドで再取得し SHA を更新）。
- `LICENSE`: 上流 `LICENSE` の全文をそのまま。
- `SKILL.md` 本体にはコメントを足さない（spec「上流の原文と一致させる」を満たすため）。
- 代替案: リポジトリ直下の `THIRD_PARTY_NOTICES.md` に集約。`.claude/` だけをコピーする利用者に届かないため採らない。

### D4. `agents/openai.yaml` は取り込まない
Codex 用の設定で Claude Code では使われない。`SOURCE.md` に「Codex 用ファイルは除外した」と明記する。

### D5. README は「構成」と「ライセンス」に追記し、使い方は最小限
`README.md` / `README.en.md` の両方を同じ内容で更新する（前回 PBI で両言語の不一致が問題になったため）。
- 構成ツリーに `skills/grill-me/`・`skills/grilling/` を追加
- 「使い方」に、`/ui-review` で方針を決める前や change 起票前に `/grill-me` で計画を詰められる旨を1〜2行
- 「ライセンス」に、2スキルは mattpocock/skills 由来の MIT である旨とリンク

## Risks / Trade-offs

- [`grilling` は自動起動しうる] → 上流の仕様どおりとし改変しない。README に「"grill" 系の依頼で `grilling` が自動で動くことがある」と注記する。spec でも自動起動禁止は `grill-me` に限定している。
- [利用者の環境にユーザー単位の同名スキル（例: 別実装の `grill-me`）があると、どちらが動くか分かりにくい] → README に、プロジェクトの `.claude/skills/` に同名がある場合の注意を1行書く。
- [上流が `grilling` の名前や構成を変えると追従時に壊れる] → コミット SHA で固定して取り込み、更新は `SOURCE.md` の手順で明示的に行う。
- [Windows で取得すると改行コードが CRLF になり上流と差分が出る] → `.gitattributes` に頼らず LF のまま保存し、検証時は改行を無視して比較する。

## Migration Plan

追加のみ。ロールバックは `.claude/skills/grill-me/`・`.claude/skills/grilling/` の削除と README の追記の取り消し。既に `.claude/` をコピー済みの利用者には影響しない（再コピーした場合のみ追加される）。
