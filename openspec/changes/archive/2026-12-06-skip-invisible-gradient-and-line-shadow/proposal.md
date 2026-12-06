# Proposal

## Why

`measure.js` は、background-image に `gradient(` を含む要素をすべて G1 のグラデーションとして数え、box-shadow が `none` でない要素をすべて G2 の影として数えている。そのため 2026-12-01 の評価で、Hacker News の投票矢印に付いた見た目の無い `linear-gradient(transparent, transparent)` だけで G1 が「超え」になり、GOV.UK のボタンの下線代わりの影（`0 2px 0`、ぼかし 0）5個で G2 が「超え」になった。どちらも AI っぽさの兆候（紫青のグラデーション、浮かせるための影）とは別のもので、実在サイトでの誤発火になっている（PBI-24）。

## What Changes

- グラデーションは、色の停止点に透明でない色（alpha が 0 でない色）を1つでも持つものだけを数える。停止点がすべて透明なグラデーションは数えない。background-image に複数の層があるときは、数えるグラデーションが1つでもあれば要素を数える。
- 影は、inset でなく、ぼかし半径が 0 より大きく、色が透明でない影（浮かせるための影）だけを数える。ぼかし 0 の影（線として使う影）、inset の影、透明な影は数えない。box-shadow に複数の影があるときは、数える影が1つでもあれば要素を数える。
- 色の表記を読めないとき（`color()` や `oklab()` など）は、見える色として数える（取りこぼさない側に倒す）。
- `measure.js` の VERSION を 3 から 4 に上げる。
- `anti-patterns.md` の G1・G2 に、数えないもの（停止点がすべて透明なグラデーション、ぼかし 0・inset・透明の影）を書く。
- 判定を確かめるテストを `tests/ui-review-metrics/` に足す。
- G1・G2 の条件（閾値）と出力のキー、角丸の「見える箱」の判定、コントラストの実効背景の判定は変えない。

## Capabilities

### New Capabilities

### Modified Capabilities
- `ui-review-metrics`: グラデーションと影として数えるものの要件を足す。

## Impact

- `plugins/de-ai-ui/skills/ui-review/fixtures/measure.js`（判定と VERSION）
- `plugins/de-ai-ui/skills/ui-review/anti-patterns.md`（G1・G2 の説明）
- `tests/ui-review-metrics/`（新しいテスト、`playwright-launch.test.mjs` の VERSION の期待値）
- VERSION 3 で撮った Before と VERSION 4 の After を比べると、`metrics.mjs diff` がバージョン違いを警告する（既存の仕組みどおり）。
- AI 版見本（`tests/ui-review-fixtures/sample-app/`）の計測値は変わらない（紫青のグラデーション1つで G1 は超えのまま。影は元から無い）。
