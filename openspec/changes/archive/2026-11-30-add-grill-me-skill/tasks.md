# Tasks

## 1. スキルの取り込み

- [x] 1.1 上流 `skills/productivity/grill-me/SKILL.md` を `ref=adadb05629fd2a12717e1db6b4aa698116b6c3c9` で `gh api ... -H "Accept: application/vnd.github.raw"` 取得し、`.claude/skills/grill-me/SKILL.md` に LF で保存する。`diff --strip-trailing-cr` で上流と差分がないことを確認する
- [x] 1.2 同様に `skills/productivity/grilling/SKILL.md` を `.claude/skills/grilling/SKILL.md` に保存し、上流と差分がないことを確認する
- [x] 1.3 上流 `LICENSE` 全文を `.claude/skills/grill-me/LICENSE` と `.claude/skills/grilling/LICENSE` に置き、`Copyright (c) 2026 Matt Pocock` を含むことを確認する
- [x] 1.4 各ディレクトリに `SOURCE.md`（取り込み元 URL・パス・コミット SHA・取り込み日・無改変である旨・`agents/openai.yaml` を除外した旨・更新手順）を作り、記載の `gh api` コマンドをそのまま実行して同じ内容が取れることを確認する

## 2. README の更新

- [x] 2.1 `README.md` の「構成」ツリーに `skills/grill-me/`・`skills/grilling/` を追加し、「使い方」に `/grill-me` の使いどころ（方針決定や change 起票の前に計画を詰める）と、`grilling` が "grill" 系の依頼で自動起動しうること・同名スキルとの重複に関する注意を追記する。「ライセンス」に mattpocock/skills 由来（MIT）である旨とリンクを追記する
- [x] 2.2 `README.en.md` に 2.1 と同じ内容を英語で追記し、両言語の節構成と記載内容が一致していることを見比べて確認する

## 3. 動作確認

- [x] 3.1 Claude Code を再起動してスキル一覧に `grill-me` と `grilling` が出ることを確認し、`/grill-me` を実行して `grilling` が呼ばれ、番号付きの質問と推奨回答（➡️）のラウンドが始まることを確認する
- [x] 3.2 `openspec validate add-grill-me-skill --strict` が通ることを確認する
