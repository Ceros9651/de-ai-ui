# Proposal

## Why

今の `/ui-review` は、各案のプレビューを12行以内の ASCII（またはマークアップ・スタイルの要点）で示すだけで、変更後の見た目を判断する材料として弱い（PBI-6）。また、案を実画面に当てて確かめていないため、実際には横にはみ出す・文字が重なるような案がそのまま選択肢に並ぶことがある。

## What Changes

- `ui-reviewer` の review で、**全指摘の全案**について、案の CSS を実画面に一時注入し、主ビューポートの見える範囲を `preview-<F番号>-<案>.png` として撮る。指摘ごとに、同じスクロール位置の注入前の画面も `preview-<F番号>-before.png` として撮る。
- 注入は新しい固定スクリプト `.claude/skills/ui-review/fixtures/inject-preview.js` で行う。ui-reviewer は決められたプレースホルダに CSS 文字列だけを差し込んで渡し、その場で別の JS を書かない（measure.js と同じ流儀）。
- CSS で近似できない案（マークアップの変更が必要なもの）は「画像なし」とし、理由を書いて従来の ASCII プレビューを残す。
- 注入で崩れる案を提案前に落とす。注入前後の配置の信号（横はみ出し・切れた文字・重なった文字要素）と、注入後に measure.js を実行したコントラストを、`metrics.mjs` の新しいサブコマンド `breakage` が比べて「崩れ候補」を出し、ui-reviewer がスクショで確かめる。
  - 案そのものが原因の崩れなら、その案を落とし、レポートの「落とした案」に理由付きで残す。推奨案が落ちたら残りから推奨を選び直す。全案が落ちたら、代替案の作り直しを1回だけ行い、それでも残らなければ指摘は「そのままにする」だけで残す。
  - CSS 近似が原因の崩れ（実装すれば起きない）なら落とさず「画像なし: 近似できない」の扱いにする。
- 1案撮るたびにページを再読み込みし（注入を重ねない）、最後に注入要素が残っていないことを確かめてレポートに書く。メイン側は ui-reviewer の呼び出し前後で `git status --porcelain` を比べ、`.ui-review-tmp/` 以外に差があれば伝えて止める。
- `SKILL.md` のレビューフローで、各問の前に画像への Markdown リンク一覧を本文に出し、各選択肢の description 末尾に画像パス、`preview` の1行目に画像パス（続けて従来の ASCII）を書く。
- 起票時、採用した案の画像とその指摘の `preview-<F番号>-before.png` だけを change の `screenshots/` へ移し、proposal.md の Impact に載せる。不採用の画像は捨てる。
- verify で、ui-reviewer は `screenshots/preview-*.png` があれば「目標の見た目」の参考として読み、After が大きく違う場合だけタスク判定で触れる（CSS 近似なので一致は求めない）。
- README（日英）の流れの説明を、画像のプレビューに合わせて直す。

## Capabilities

### New Capabilities

- `ui-review-preview`: `/ui-review` の review で、案の CSS を実画面に一時注入してプレビュー画像を撮り、崩れる案を提案前に落とし、画像を相談と起票・verify に使う振る舞い。アプリのソースと画面の状態を元のまま保つことを含む。

### Modified Capabilities

（なし）— `ui-review-findings` の指摘のまとめ方・矛盾確認・tasks.md の並べ方、`ui-review-metrics` の計測項目（measure.js は変えず VERSION も据え置き）、`ui-review-scoring` の採点は変わらない。

## Impact

- 追加: `.claude/skills/ui-review/fixtures/inject-preview.js`、`metrics.mjs` の `breakage` サブコマンドとそのテスト（`tests/ui-review-metrics/`）
- 変更: `.claude/agents/ui-reviewer.md`（絶対ルールの Bash 許可に `breakage` を追加、プレビュー撮影の手順、返却フォーマット、verify の参考画像）、`.claude/skills/ui-review/SKILL.md`（git status の前後確認、画像の提示方法、起票時の画像の移動）、`README.md` / `README.en.md`
- 変わらないもの: `measure.js`（VERSION 1 のまま）、閾値判定（judge）、1回のレビュー＝1 change、指摘件数に上限を設けない方針
- 撮影枚数が「指摘数 ×（案の数＋1）」に増えるため、review の時間が延びる。
