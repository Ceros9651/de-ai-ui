# Design

## Context

日本語版 README.md が正であり、英語版はその翻訳という位置づけ。差分は 11行目（手順1）と 110行目（Design decisions）の2箇所のみで、他の節は既に内容が一致している（英語版 30行目の「指示ファイルは日本語で書かれている」旨の注記は英語読者向けの補足として意図的に残す）。

## Goals / Non-Goals

**Goals:**
- 英語版の2箇所を日本語版の意味に揃え、「上限5件」「次回に回す」旨の記述を無くす。

**Non-Goals:**
- 英語版全体の文体の見直しや、日本語版の文言変更。

## Decisions

- **直訳ではなく既存の英語版の文体に合わせて訳す。** 置き換え後の文案:
  - 11行目: `1. Compares the screen's code with the rendered page (Playwright screenshots and computed-style measurements) and reports every issue it finds, most important first, with no cap on the count.`
  - 110行目: `- There is no cap on the number of issues. A single review consults you on all of them, and every adopted fix goes into one change (nothing is deferred to a later review).`
- **一致の確認は grep と節ごとの目視対比で行う。** 自動テストは無いため、`5 issues` / `next review` / `At most` の残存がないことを grep で確かめ、両 README を節単位で読み比べる。

## Risks / Trade-offs

- [他にも「5件」前提の記述が `.claude/` 配下に残っている可能性] → 本 change の範囲外だが、確認時に `grep -rn "5" .claude/skills/ui-review/SKILL.md` 等で見つかれば別 PBI として報告する。
