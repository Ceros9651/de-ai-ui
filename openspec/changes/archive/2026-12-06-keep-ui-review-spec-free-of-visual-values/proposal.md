# Proposal

## Why

`/ui-review` が起票する spec 差分には、「区切りは1pxの罫線でなければならない（SHALL）」のような見た目の値や描き方の要件が入る。こうした要件はデザインを変えるたびに spec の改修が必要になり、壊れやすい（PBI-17）。

## What Changes

- `/ui-review` が書く spec 差分（要件名・本文・Scenario）には、見た目の値（長さ、色、文字のサイズや太さ、アクセシビリティの基準値を含む数値）と、見た目の手段（罫線、影、角丸、カードなど）を書かない。書くのは、情報の優先順位、配置、順序、まとまり、表示の有無、判別や操作ができることといった要件にする。
- 採用案が見た目の変更でも、それで守る目的があれば目的の要件に書き換える。どの採用案にも目的が無い change は、要件を作らず `.openspec.yaml` に `skip_specs: true` を付ける。
- `ui-reviewer` の「spec 要件案」の指示と返却フォーマットを、上の制限に合わせる。目的の無い案は「なし」と理由を返す。
- メイン側の起票、verify での spec 差分への反映、相談の「その他」で決まった案にも同じ制限を当て、`openspec validate --strict` の前に spec 差分を読み返して直す。
- 値と手段は、これまでどおり `docs/design-principles.md` の方針ルールと tasks.md に書く。
- 値入りの既存の要件は一括では直さない。`MODIFIED` で触る要件だけ、値と手段を外した形に直す。

## Capabilities

### New Capabilities

- `ui-review-spec-requirements`: `/ui-review` が起票と verify で書く spec 差分に何を書き、何を書かないか。目的の要件が無いときの扱いと、書いた後の確認。

### Modified Capabilities

（なし）

## Impact

- 変更: `.claude/agents/ui-reviewer.md`（mode: review の「spec 要件案」の指示と返却フォーマット）、`.claude/skills/ui-review/SKILL.md`（起票の OpenSpec の手順、検証フローの spec 差分への反映）、`.claude/skills/ui-review/templates/project.md` と `.claude/skills/ui-review/project.md`（spec 差分が必須かの記述）、`README.md`、`README.en.md`
- 変わらないもの: `docs/design-principles.md` の書式と中身、`fixtures/` 配下のスクリプト、tasks.md に具体的な値を書くこと、verify の画面の判定と計測、OpenSpec を使わないプロジェクトの起票
- 影響: 見た目だけの change には spec 差分が付かなくなる。値が守られているかは、spec ではなく tasks.md、方針ルール、verify の判定で確かめる。
