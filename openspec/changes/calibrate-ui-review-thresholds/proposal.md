# Proposal

## Why

2026-12-01 の評価で、超えた閾値の数は AI 版見本 9・丁寧版見本 2 に対し、評判の良い実在サイト7つで中央値 3 だった（22件中7件は計測のバグで、PBI-23〜25 で直した）。「超え」は必ず調べる決まりなので、誤発火が多いと調査の手間と誤検出の余地が増える。また閾値ごとの当てになり具合が分からないため、確信度「高」の根拠としての重みも決められない。計測のバグを直した今、閾値ごとの発火率を実データで測り、閾値と確信度の扱いを較正する（PBI-26）。

## What Changes

- プラグインの外に `calibration/` を作り、較正用の画面一覧・AI 群の画面・計測値・スクリプト・記録を置く。
  - 良い群: 評判の良い実在サイト 13 画面（前回の7サイト＋6）。リポジトリにはページ自体を置かず、計測値 JSON に URL・計測日時・`measure.js` のバージョンを持たせる。
  - AI 群: 6種類の画面（SaaS の LP・料金・ダッシュボード・設定・ドキュメント記事・一覧）を、デザイン指示の無い素のプロンプトで生成した単一 HTML 12 画面（Claude の Sonnet 6＋Haiku 6。外部の生成ツールは使えないため、どちらも Claude 系）。プロンプトと生成元を画面ごとに残す。PBI-27 でも使い回す。
- 計測スクリプト `calibration/collect.mjs` を足す。Playwright（`calibration/package.json` で版固定）で各画面を mobile（390×844）と desktop（1440×900）で開き、時計の固定と `stabilize.js` の後に `measure.js` を実行して JSON を保存する。Cookie バナー等はそのまま測る。
- 集計スクリプト `calibration/rates.mjs` を足す。ネットに依存せず、固定の計測値と `metrics.mjs` の `THRESHOLDS` から、閾値ごと・群ごとに mobile・desktop それぞれの「超え」の率、両方で超えた率、「手前」の率、「対象外」の件数を Markdown の表で出す。
- 閾値の扱いの基準を先に決め、表を受けて閾値を変える（変える前に表と変更案をユーザーに承認してもらう）。
  1. 良い群の「両方で超え」の率が 50% を超える閾値は、確信度「高」の根拠にしない（「中」まで）。
  2. AI 群の率 − 良い群の率が 20pt 未満の閾値は、条件を見直す候補。見直しても差が出なければ 1 と同じく確信度を下げる。
  3. どちらの群でも発火しない閾値は、理由を書いて据え置くか見直す。
- `THRESHOLDS` の各閾値に確信度の上限（例 `confidenceCap: "中"`）を持てるようにし、judge の表に出す。`anti-patterns.md` の「確信度」の節に、上限のある閾値の ID と良い群の発火率を列挙する。
- 変更前後の表、各閾値の判断（変えた・変えなかった理由）を `calibration/README.md` に記録する。

## Capabilities

### New Capabilities
- `ui-review-calibration`: 良い群と AI 群の固定の計測値から閾値ごとの発火率を出し、その結果と閾値の判断を記録する仕組み。

### Modified Capabilities
- `ui-review-scoring`: 閾値が確信度の上限を持てるようにし、上限のある閾値だけが根拠の指摘は、すべてのビューポートで超えていても確信度を上限までにする。

## Impact

- 新規: `calibration/`（`README.md`、`screens.json`、`collect.mjs`、`rates.mjs`、`package.json`、`ai-screens/`、`data/`）
- 変更: `plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs`（`THRESHOLDS` の値と確信度の上限、judge の表示）、`plugins/de-ai-ui/skills/ui-review/anti-patterns.md`（閾値表、確信度の節）、`tests/ui-review-metrics/`（rates と確信度の上限のテスト、閾値の変更に合わせたテスト）
- 依存: 計測時だけ `calibration/` で Playwright を `npm install` する。集計とテストは Node.js の標準モジュールだけで動く。プラグインの配布物には依存を足さない。
- 閾値の値が変わると、利用者の review で「超え」になる閾値が変わる。別の見本での確認は PBI-27 で行う。
