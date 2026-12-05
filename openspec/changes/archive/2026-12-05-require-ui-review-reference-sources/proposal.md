# Proposal

## Why

`/ui-review` の改善案は「実在する良いアプリの具体的な手法」に基づくことが売りだが、レポートの各案の「参考: <アプリ名: 箇所>」欄（`ui-reviewer.md` の返却フォーマット）には出典を書く決まりがない。反証の問い(1)の出典必須（PBI-8）と、記憶だけで手法を書かない絶対ルールはあるが、案の参考欄ではそれを確かめる手段がないため、「Linear は〜している」のような確かめていない記述が、そのまま推奨の根拠として利用者に提示され、起票した proposal にも残りうる（PBI-7）。また、WebFetch はテキストしか取れないので、ストアのスクショなど画像にしか写っていない手法は、確かめたつもりでも本文では裏付けられない。

## What Changes

- 案の「参考」欄の書式を、次のどちらかに限る。
  - `<アプリ名>: <箇所>（出典: references.md / <URL>）` … 出典の本文でその手法が読めたときだけ
  - `一般的な手法: <手法>（出典なし）` … 裏付けられなかったとき。アプリ名を出さない
- 「裏付けた」とみなすのは、references.md の該当アプリの「参考にする点」にその手法が書かれているか、このレビュー中に WebFetch で取得した URL の本文にその手法が書かれている場合だけ。WebSearch の検索結果の抜粋や、画像（ストアのスクショなど）にしか写っていない手法は裏付けにしない。
- `ui-reviewer.md` の絶対ルール「確信がなければ WebFetch で確認するか、その案を出さない」を、「裏付けられなければアプリ名を外して一般的な手法として書く」に改める。手順8の「参考アプリ由来の案」も同様に改める。推奨案の選び方（原因を解消できるか）は変えず、出典の有無で推奨を決めない。
- 「新規参考」節には、案の裏付けに使った URL だけを載せる。
- `SKILL.md` の相談（AskUserQuestion の選択肢の description）と起票（proposal.md の What Changes）にも、参考欄の出典（または「一般的な手法（出典なし）」）をそのまま持ち回す。
- README（日英）の「参考にするのは実在するアプリだけ」の説明に、出典の付け方を1文足す。
- 反証の問い(1)の基準（references.md か WebFetch / WebSearch で確かめた画面）は変えない。seed-references の手順も変えない。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

- `ui-review-findings`: 案の参考欄に、出典（references.md か URL）か「一般的な手法（出典なし）」の明記を必須にし、出典の本文で裏付けられない手法にアプリ名を付けないこと、相談と起票に出典を持ち回すことを要件として足す。

## Impact

- 変更: `.claude/agents/ui-reviewer.md`（絶対ルール、mode: review の手順8、返却フォーマットの参考欄と「新規参考」）、`.claude/skills/ui-review/SKILL.md`（選択肢の description、proposal.md の What Changes のひな形）、`README.md`、`README.en.md`
- 変わらないもの: `anti-patterns.md` の反証の問い、計測・撮影・プレビューのスクリプト、`references.md` の書式、seed-references
- 影響: references.md が空のあいだは、アプリ名付きの案はすべて URL の出典になる。裏付けを取れない手法は「一般的な手法」になるので、アプリ名付きの案は減りうる。
