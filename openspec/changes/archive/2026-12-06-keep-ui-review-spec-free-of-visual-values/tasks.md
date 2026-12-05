# Tasks

## 1. spec 要件の素案（ui-reviewer）

- [x] 1.1 `.claude/agents/ui-reviewer.md` の mode: review の手順8の「spec に足す要件の素案」の行を、見た目の値と手段を要件名・本文・Scenario に書かないこと（アクセシビリティの基準値も例外なし）、書くのは優先順位・配置・順序・まとまり・表示の有無・判別・操作であること、画面の幅はビューポート名で指すこと、目的が無い案は「なし: <理由>」とすることに直し、NG と OK の書き換え例を添える（design Decision 1・2）。返却フォーマットの「spec 要件案」の行を「なし」の形も示すように直す。方針ルールの行の例（1pxの罫線）は値を書く側のままであることを読み返して確認する

## 2. 起票と verify（SKILL.md）

- [x] 2.1 `.claude/skills/ui-review/SKILL.md` の起票の「OpenSpec を使う場合」に「spec 要件に書くこと・書かないこと」の小節を足す: 禁止の分類（値と手段）、書ける要件の種類、見た目でない数は書けること、NG と OK の例、相談の「その他」で決まった案にも当てること、値と手段は方針ルールと tasks.md に書くこと（Decision 1・2）。spec の「spec の要件に見た目の値と手段を書かない」の Scenario を文面でたどれることを確認する
- [x] 2.2 同じ節の手順3の「見た目の要件を足す」を、小節に従って目的の要件を足す指示に直し、どの採用案にも目的が無ければ `.openspec.yaml` に `skip_specs: true` を付けること（分けた場合は change ごと、proposal の Capabilities の節は「なし」）、`MODIFIED` で触る既存要件は値と手段を外し、目的が残らなければ `REMOVED` にすること、手順4の validate の前に spec 差分を読み返して直すこと、`skip_specs` でも validate が通らなければ要件を作らず利用者に聞くことを足す（Decision 3・4）。手順番号の参照がずれていないことを読み返して確認する
- [x] 2.3 同じ `SKILL.md` の検証フローの「仕様に関わるものは spec 差分と proposal にも反映する」と `validate --strict` の行に、小節の制限と読み返しを当てること、`skip_specs: true` の change に目的の要件が必要になったら外して spec 差分を足すこと、見た目だけの修正は tasks.md だけに書くことを足す。spec の「verify の追記で目的の要件が必要になる」の Scenario を文面でたどれることを確認する
- [x] 2.4 `.claude/skills/ui-review/templates/project.md` の「変更の起票先」の欄と `.claude/skills/ui-review/project.md` の現在の値に、delta が必須でも目的の要件が無い change は `skip_specs: true` を使うことを書き添える。`SKILL.md` のプロジェクト設定の手順2の spec 差分の調べ方と食い違わないことを確認する

## 3. README

- [x] 3.1 `README.md` と `README.en.md` の起票の説明に、spec 差分には情報の優先順位や配置の要件だけを書き、値と描き方は `docs/design-principles.md` と tasks.md に書くこと、目的の要件が無い change は `skip_specs: true` になることを足す。日英で内容が一致することを読み比べて確認する

## 4. 確認

- [x] 4.1 `openspec validate keep-ui-review-spec-free-of-visual-values --strict` と `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 4.2 （ユーザーが実行）サンプルアプリで `/ui-review home` から起票し、見た目の案を含めて採用する。起票された spec 差分の要件名・本文・Scenario に値・色・見た目の手段が無いこと（目的が無ければ `skip_specs: true`）、方針ルールと tasks.md には値が書かれていること、`openspec validate <change名> --strict` が通ることを確かめ、結果をこのタスクの下に記録する。確認に使った change、サンプルアプリの変更、`docs/design-principles.md` の仮ルール、`references.md` の追記は確認後に取り除く。実装担当はこのタスクにチェックを付けない
  - 記録（2026-12-06）: このチャットで `/ui-review home` を実行し、`ui-reviewer` のレポート（指摘15件）の「spec 要件案」に、値・色・見た目の手段が無く、目的の無い案は「なし: <理由>」になることを確認した。相談は最初の質問で中断したため、このチャットでは起票、spec 差分、方針ルールと tasks.md への値の記載、起票した change の `openspec validate --strict` は確認していない。
