# Proposal

## Why

anti-patterns.md の R2（角丸の統一）の兆候は「ボタン、入力欄、バッジ、カード、モーダルの角丸がすべて同じ**大きめの**値」だが、閾値の条件（`borderRadius.distribution.kinds <= 2` かつ `borderRadius.any.count >= 4`）は角丸の大きさを見ていない。そのため 2026-12-01 の評価で、角丸を 2px だけで統一している Wikipedia で R2 が「超え」になった。角丸を一貫させた良いデザインシステムほど引っかかる誤発火になっている（PBI-25）。

## What Changes

- R2 の条件に「`borderRadius.distribution.values` で `count` が最大の角丸の値（同数なら小さい方）が 8 以上」を「かつ」で足す。8px は R1 の `ge8` に合わせた仮の値で、実在サイトでの誤発火率を測る別チケットで見直す。
- 新しい部分条件には「手前」を設けない。R2 の「手前」は「`kinds` が 3（ほかの2つは満たす）」になる。
- `distribution.values` が空（角丸が1つも無い）なら新しい部分条件は「—」、`values` が無い計測値では「対象外」とする。
- 判定の値の列に、最多の角丸の値を「最多 20」のように出す。
- `metrics.mjs` の `THRESHOLDS` と `anti-patterns.md` の R2 の行を同時に直す。
- `anti-patterns.md` の共通の「手前」の定義に、各表の「手前」列に書いた範囲だけが手前になる（「なし」や「満たす」と書いた部分条件には手前が無い）ことを足す。
- `tests/ui-review-metrics/judge.test.mjs` に、2px だけ・4個以上で「—」、20px だけで「超え」などのケースを足す。
- R1 など他の閾値、`measure.js` の計測と出力のキー、VERSION は変えない。

## Capabilities

### New Capabilities

### Modified Capabilities
- `ui-review-metrics`: 角丸の統一（R2）の判定が、最も多く使われている角丸の大きさも見る要件を足す。

## Impact

- `plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs`（`THRESHOLDS` の R2）
- `plugins/de-ai-ui/skills/ui-review/anti-patterns.md`（R2 の行、共通の「手前」の定義）
- `tests/ui-review-metrics/judge.test.mjs`（R2 のケース、閾値表の一致テスト）
- 計測し直しは不要（既存の計測値の `distribution.values` から判定できる）。小さな角丸で統一した画面では、R2 が「超え」「手前」から「—」に変わる。
