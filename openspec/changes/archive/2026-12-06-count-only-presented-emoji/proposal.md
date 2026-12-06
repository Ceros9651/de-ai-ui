# Proposal

## Why

`measure.js` の絵文字の判定（`/\p{Extended_Pictographic}/gu`）が、© ® ™ ↗ のように文字として表示される記号にも当たる。2026-12-01 の評価では GOV.UK・GOV.UK Design System・Wikipedia・MDN の4サイトすべてで、フッターの © 1文字だけを理由に I1 が「超え」になった。I1 の見送りの目安は「利用者の入力したデータの中だけ」しか無いので、エージェントは誤検出するか、毎回その場の判断で見送ることになる（PBI-23）。

## What Changes

- `measure.js` が絵文字として数える文字を、絵文字として表示される文字（`Emoji_Presentation` の文字、または直後に異体字セレクタ U+FE0F が付いた文字）に絞る。
- © ® ™ ↗ と、FE0F の無い ⚙ ❤ ☀ ✔ ▶ ↩ などの文字表示が既定の文字は数えない。
- `measure.js` の VERSION を 2 から 3 に上げる。
- `anti-patterns.md` の I1 に、数える文字・数えない文字と、FE0F なしの文字がスクショで絵文字に見えるときの扱いを書く。
- 判定を確かめるテストを `tests/ui-review-metrics/` に足す。
- I1 の条件（`icons.emoji.chars >= 1`）と、出力のキーは変えない。

## Capabilities

### New Capabilities

### Modified Capabilities
- `ui-review-metrics`: 絵文字として数える文字の要件を足す。

## Impact

- `plugins/de-ai-ui/skills/ui-review/fixtures/measure.js`（判定と VERSION）
- `plugins/de-ai-ui/skills/ui-review/anti-patterns.md`（I1 の説明）
- `tests/ui-review-metrics/`（新しいテスト、`playwright-launch.test.mjs` の VERSION の期待値）
- VERSION 2 で撮った Before と VERSION 3 の After を比べると、`metrics.mjs diff` がバージョン違いを警告する（既存の仕組みどおり）。
