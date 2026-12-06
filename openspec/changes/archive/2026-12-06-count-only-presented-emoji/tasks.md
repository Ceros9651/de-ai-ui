# Tasks

## 1. 判定の変更とテスト

- [x] 1.1 `tests/ui-review-metrics/emoji.test.mjs` を作る。`measure.js` から `const EMOJI = …;` の行を取り出して評価し（見つからなければ失敗）、© ® ™ ↗・「© Crown copyright」・FE0F なしの ⚙ が 0、✨ 🚀 📊 🏠 ⚙️ がそれぞれ数えられること、careful-app の `index.html` の本文で 🍜 🎂 が数えられ sample-app は 0 のままであることを確かめる。現行の判定で © などのケースが失敗することを `node --test tests/ui-review-metrics/emoji.test.mjs` で確かめる
- [x] 1.2 `plugins/de-ai-ui/skills/ui-review/fixtures/measure.js` の `EMOJI` を `/\p{Emoji_Presentation}|\p{Emoji}️/gu` にし、`node --test tests/ui-review-metrics/emoji.test.mjs` が通ることを確かめる
- [x] 1.3 `measure.js` の VERSION を 3 にし、`tests/ui-review-metrics/playwright-launch.test.mjs` の measure の期待値を 3 に直して、`node --test tests/ui-review-metrics/*.test.mjs` がすべて通ることを確かめる

## 2. 検出基準の説明

- [x] 2.1 `plugins/de-ai-ui/skills/ui-review/anti-patterns.md` の I1 に、数える文字（Emoji_Presentation と FE0F 付き）・数えない文字（© ® ™ ↗、FE0F なしの ⚙ ❤ など）と、FE0F なしの文字がスクショで絵文字に見えれば計測とは別に指摘してよいことを書く。`metrics.mjs` の閾値と表の ID・条件が一致したままであることを `node --test` で確かめ、`claude plugin validate plugins/de-ai-ui` が通ることを確かめる

## 3. 実サイトでの確認

- [x] 3.1 Playwright MCP で GOV.UK のトップ（https://www.gov.uk/）を開き、同梱の計測関数を1回だけ呼んで `icons.emoji.chars` を確かめ（0 で I1 が超えにならないこと）、値と日付をこのタスクの下に書く。`/ui-review` の通し実行はしない。Claude Code の再起動が要るなど計測関数が古いときは、【ユーザー】に再起動を頼んでから行う

  - 2026-12-06 の結果: 旧版（measure の VERSION 2）は GOV.UK のトップで `icons.emoji.chars` = 1（フッターの `a.govuk-footer__copyright-logo` の © 1文字、I1 は超え）と数え、不具合を再現した。Claude Code を再起動して VERSION 3 の関数を読み込んだあとの計測では `icons.emoji.chars` = 0、`icons.emojiList` は空で、I1 は超えにならない。

## 4. 最終確認

- [x] 4.1 `openspec validate count-only-presented-emoji --strict` が通ることを確かめる
