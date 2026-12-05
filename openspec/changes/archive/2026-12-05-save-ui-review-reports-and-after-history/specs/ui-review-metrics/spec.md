# Spec Delta

## MODIFIED Requirements

### Requirement: 計測結果の保存

review の計測結果は `before-metrics.json`、verify の計測結果はその回の回数 n を付けた `after-<n>-metrics.json` として、change の `screenshots/` に保存しなければならない（SHALL）。前の回の `after-<n>-metrics.json` を上書きしてはならない（MUST NOT）。各ファイルは、そのとき撮影したすべてのビューポート（とダークモードの撮影があればその状態）の計測結果を含まなければならない（SHALL）。計測値は撮影用ブラウザの出力をそのままファイルにし、LLM が書き写してはならない（MUST NOT）。

#### Scenario: review の起票

- **WHEN** review で1件以上の指摘が採用され change が起票される
- **THEN** change の `screenshots/` に `before-*.png` と並んで `before-metrics.json` がある

#### Scenario: verify の実行

- **WHEN** `/ui-review --verify <change名>` を2回実行する
- **THEN** change の `screenshots/` に `after-1-metrics.json` と `after-2-metrics.json` が保存され、1回目のファイルは変わっていない

### Requirement: verify での Before/After 差分の報告

verify の結果報告には、`before-metrics.json` と今回の回の `after-<n>-metrics.json` の指標ごと・ビューポートごとの差分（Before の値、After の値、増減）の表を載せなければならない（SHALL）。差分はスクリプトで計算し、LLM が暗算してはならない（MUST NOT）。`before-metrics.json` が無い change では差分表を出さず、無い理由（この機能の導入前に起票された等）を伝えなければならない（SHALL）。

#### Scenario: 角丸を減らした change の verify

- **WHEN** 角丸カードを罫線に置き換える change を実装した後に verify する
- **THEN** 結果報告の差分表に、角丸 ≥ 8px の要素の件数と面積割合が Before より減っていることが数値で載る

#### Scenario: 計測導入前の change の verify

- **WHEN** `screenshots/` に `before-metrics.json` が無い change を verify する
- **THEN** 差分表の代わりに、Before の計測値が無いため比較できない旨が報告され、その回の `after-<n>-metrics.json` は保存される
