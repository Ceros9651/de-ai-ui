# Proposal

## Why

`ui-reviewer` の精度の数値は、基準を書いた側が基準に合わせて作った見本2つ（AI 版・丁寧版）から出したものしか無く、初めて見る画面での再現率・誤検出率と、実行ごとのぶれが分かっていない（PBI-27）。PBI-21 で正解リストの形式と集計コマンドができたので、基準から独立した見本を足し、同じ仕組みで測る。

## What Changes

- 評価用の画面を 18 枚にする。
  - 生成 AI の画面: PBI-26 で作った 12 枚（6種類 × Sonnet・Haiku のサブエージェント。デザインの指示の無い同じお題）をそのまま使う。
  - 良い画面: 6 枚を新しく作る。Sonnet の新しいサブエージェントに、AI 画面と同じお題で、PBI-26 の良い群のサイト（LP→Linear、料金→Basecamp、ダッシュボード→GitHub、設定→GOV.UK Design System、ドキュメント→Stripe Docs、一覧→Hacker News）の見た目の作りにならって作らせる。基準（`anti-patterns.md` など）は読ませない。
- 画面の置き場所を、群の分からない中立な名前にそろえる。18 枚を `calibration/screens/<種類>-<番号>/index.html`（番号は AI と良い画面を混ぜて振る）に置き、生成の記録（お題・生成元）は `calibration/provenance/` に分ける。どの画面がどの群かは `calibration/screens.json` に書く。PBI-26 の `screens.json`・`collect.mjs`・README のパスを合わせて直す（計測値と発火率の表は変わらない）。
- 正解リスト: 各画面に `tests/ui-review-fixtures/<画面>/answer-key.json` と README を置き、`serve.args` で `calibration/screens/<画面>/` を配信する。正解リストは、群を知らせず、基準も読ませない別のサブエージェントが、カテゴリの語と一般的な説明だけを頼りに付け、ユーザーが承認する。
- 評価の実行で、`ui-reviewer` に生成の記録と群の対応（`calibration/provenance/`、`calibration/screens.json`、`calibration/data/`、`calibration/README.md`）を読ませない。
- Sonnet で、まず 18 枚に 1 回ずつ当てて確かめ、そのあと残りの 2 回を回す（それぞれの前に費用を示して了解を得る）。3 回分を 1 つのラベルにまとめて集計し、カテゴリ別の再現率・誤検出率・ぶれの表と、良い画面ごとの指摘 F の数（参考の値）をリポジトリに記録する。
- 結果から分かった次に直す点を PBI の形で書き、ユーザーが Jisaku-Jira に起票して、その番号を記録する。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

- `ui-review-eval`: 基準から独立した見本（生成 AI の画面・良い画面それぞれ 5 枚以上、作り方の記録つき）を置くこと、評価の実行で見本の生成の記録を読ませないこと、独立した見本での結果を記録することを足す。

## Impact

- 移動: `calibration/ai-screens/*/index.html` → `calibration/screens/<中立な名前>/index.html`、`calibration/ai-screens/*/prompt.md` → `calibration/provenance/`
- 追加: `calibration/screens/` に良い画面 6 枚、`tests/ui-review-fixtures/<画面>/answer-key.json` と README（18 組）、`tests/ui-review-eval/results/independent-v1/`（レポート・meta・summary・結果の表）
- 変更: `tests/ui-review-eval/lib/match.mjs`（途中からのパスを解決できない不具合の修正）とそのテスト、`calibration/screens.json`、`calibration/collect.mjs`（パスを読む箇所があれば）、`calibration/README.md`、`tests/ui-review-eval/lib/run.mjs`（読ませないものの一覧）とそのテスト
- 変わらないもの: `ui-reviewer.md`・`anti-patterns.md`・`metrics.mjs`、照合・指標の定義、PBI-26 の計測値と発火率の表
- 費用: 54 回の review（Sonnet）。PBI-21 の実績（1 回 $0.23〜0.38）と画面の大きさから、合計 $15〜30 の見込み。正解リストと良い画面を作るサブエージェントの費用も別にかかる。
