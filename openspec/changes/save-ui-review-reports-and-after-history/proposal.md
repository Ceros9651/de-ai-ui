# Proposal

## Why

`ui-reviewer` の review のレポート（指摘の症状、原因箇所、計測サマリ、閾値判定、採らなかった案）は会話の中にしか無く、change には proposal/tasks の要約と画像しか残らない。そのため verify は元の指摘の症状や Before の計測値を参照できない。また verify の After 画像と `after-metrics.json` は同名で上書きされ、verify を複数回行ったときの経緯が追えない（PBI-16）。

## What Changes

- 起票のとき、change の直下に `review.md` を保存する。先頭に「相談結果」（指摘ごとの採用案・そのままにする・一括採用・その他の内容）を置き、続けて `ui-reviewer` のレポートを原文のまま載せる。`screenshots/` へ移した画像のパスだけを書き換える。2つの change に分けた場合は、両方に同じ全文を置き、相談結果の各行にどの change に入れたかを書く。
- verify では、`ui-reviewer` が `review.md` と前回の `verify-<n-1>.md` を読み、採用した指摘の症状（S1, S2…）ごとに解消したかと、前回「要修正」だった点が直ったかを判定に書く。`review.md` が無い change（この変更より前に起票されたもの）は従来どおり判定し、レポートの「対象」にその旨を書く。
- verify の回数 n を決め、After の全ファイル（見える範囲・フルページ・ダーク・追加の状態・影響画面の画像と計測値）を `after-<n>-…` の名前で `screenshots/` に保存する。1回目から番号を付け、前の回のファイルは上書きしない。番号の無い既存の `after-*` は数えず、触らない。
- n は新しいコマンド `metrics.mjs round <change のディレクトリ>` で決める（`after-<n>-*` と `verify-<n>.md` の最大＋1）。
- 計測値の差分表は `before-metrics.json` と今回の `after-<n>-metrics.json` で出す（前回の After との差分は出さない）。
- verify の最後に、change の直下に `verify-<n>.md` を保存する（`ui-reviewer` の verify レポートの原文、差分表、閾値判定、lint・テストの結果、相談結果、通過の判定）。

## Capabilities

### New Capabilities

- `ui-review-records`: review のレポートと相談結果、verify の回ごとのレポートと判定を change に保存し、verify の判定でそれらを参照する。

### Modified Capabilities

- `ui-review-metrics`: verify の計測結果の保存先の名前を `after-<n>-metrics.json` にし、差分表を今回の回の After と比べる。
- `ui-review-impact-capture`: verify で撮った影響画面の After を `after-<n>-<画面名>-…` の名前で保存する。

## Impact

- 変更: `.claude/skills/ui-review/SKILL.md`（起票の書く内容と `screenshots/` の手順、検証フローの手順）、`.claude/agents/ui-reviewer.md`（mode: verify の読むファイルと判定、返却フォーマット）、`.claude/skills/ui-review/fixtures/metrics.mjs`（`round` コマンド）、`tests/ui-review-metrics/`（`round` のテスト）、`README.md`、`README.en.md`
- 変わらないもの: `ui-reviewer` が `.ui-review-tmp/` に撮るファイル名（`after-*` のまま。回数付きの名前にするのはメイン側の移動のとき）、measure.js などの撮影・計測のスクリプト、review の相談の手順
- 影響: change のディレクトリに `review.md` と verify の回数分の `verify-<n>.md` と After のファイルが増え、リポジトリが重くなる。この変更より前の change では、番号なしの `after-*` と番号付きの `after-<n>-*` が混在する。
