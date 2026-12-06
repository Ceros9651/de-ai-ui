# Source

このディレクトリの `SKILL.md` は第三者のスキルを取り込んだものです。

- 取り込み元: https://github.com/mattpocock/skills
- 上流パス: `skills/productivity/grill-me/SKILL.md`
- コミット: `adadb05629fd2a12717e1db6b4aa698116b6c3c9`
- 取り込み日: 2026-11-30
- ライセンス: MIT（Copyright (c) 2026 Matt Pocock）。全文は同じディレクトリの [LICENSE](LICENSE) にあります
- 改変: `SKILL.md` の呼び出し先を `"grilling"` から `"de-ai-ui:grilling"` に置き換えた1行だけ（利用者に同名の `grilling` スキルがあると、そちらが呼ばれるため）。それ以外は上流と同一。改行コードは LF
- 除外したファイル: `agents/openai.yaml`（Codex 用の設定で、Claude Code では使われないため）

このスキルは `grilling` スキルを呼ぶだけのシムです。同じプラグイン（`plugins/de-ai-ui/skills/`）にある `grilling/` と一緒に配布します。

## 更新手順

`<SHA>` を新しいコミットにして、リポジトリ直下で実行します。1行目の `sed` が上の「改変」を当て直します。実行後、`SKILL.md` の呼び出し先が `de-ai-ui:grilling` になっていることを確かめ、このファイルのコミットと取り込み日を書き換えてください。

```sh
gh api "repos/mattpocock/skills/contents/skills/productivity/grill-me/SKILL.md?ref=<SHA>" -H "Accept: application/vnd.github.raw" | tr -d '\r' | sed 's/with "grilling"\./with "de-ai-ui:grilling"./' > plugins/de-ai-ui/skills/grill-me/SKILL.md
gh api "repos/mattpocock/skills/contents/LICENSE?ref=<SHA>" -H "Accept: application/vnd.github.raw" | tr -d '\r' > plugins/de-ai-ui/skills/grill-me/LICENSE
```
