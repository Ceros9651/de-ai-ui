# Tasks

## 1. 判定の変更とテスト

- [x] 1.1 `tests/ui-review-metrics/gradient-shadow.test.mjs` を作る。`measure.js` から目印コメントで囲んだ判定のブロックを取り出して評価し（見つからなければ失敗）、計算済みの値の形で次を確かめる。グラデーション: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))` は数えない、`linear-gradient(135deg, rgb(109, 40, 217), rgb(37, 99, 235))` と `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.6))` は数える、`url("a.png"), linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))` は数えない、`none` と `url("a.png")` だけは数えない、読めない色（`oklab(…)` など）を含むものは数える。影: `rgb(0, 0, 0) 0px 2px 0px 0px` は数えない、`rgba(0, 0, 0, 0.1) 0px 4px 12px 0px` は数える、`rgba(0, 0, 0, 0.2) 0px 1px 4px 0px inset` は数えない、`rgba(0, 0, 0, 0) 0px 4px 12px 0px` は数えない、`rgb(0, 0, 0) 0px 2px 0px 0px, rgba(0, 0, 0, 0.1) 0px 4px 12px 0px` は数える、`none` は数えない。まだブロックが無いのでテストが失敗することを `node --test tests/ui-review-metrics/gradient-shadow.test.mjs` で確かめる
- [x] 1.2 `plugins/de-ai-ui/skills/ui-review/fixtures/measure.js` に、目印コメントで囲んだ判定のブロック（`countedGradient`・`countedShadow` と補助。DOM・canvas・外側の変数に依存しない）を置き、`visit` の影とグラデーションの数え方をこの2つに置き換える。`isBoxed` と `effectiveBackground` は変えない。`node --test tests/ui-review-metrics/gradient-shadow.test.mjs` が通ることを確かめる
- [x] 1.3 `measure.js` の VERSION を 4 にし、`tests/ui-review-metrics/playwright-launch.test.mjs` の measure の期待値を 4 に直して、`node --test "tests/ui-review-metrics/*.test.mjs"` がすべて通ることを確かめる

## 2. 検出基準の説明

- [x] 2.1 `plugins/de-ai-ui/skills/ui-review/anti-patterns.md` の G1・G2 の閾値の下に、数えないもの（色の停止点がすべて透明なグラデーション、ぼかし 0 の影・inset の影・透明な影）と、複数の層・複数の影は1つでも数えるものがあれば数えることを書く。`metrics.mjs` の閾値と表の ID・条件が一致したままであることを `node --test "tests/ui-review-metrics/*.test.mjs"` で確かめ、`claude plugin validate plugins/de-ai-ui` が通ることを確かめる

## 3. 実ページでの確認

- [x] 3.1 Claude Code を再起動して VERSION 4 の計測関数を読み込んだあと（古いときは【ユーザー】に再起動を頼む）、Playwright MCP で次の3ページを開き、同梱の計測関数をそれぞれ1回だけ呼んで `gradient.count`・`boxShadow.count`・`boxShadow.areaRatio` と G1・G2 の判定を確かめ、値と日付をこのタスクの下に書く。`/ui-review` の通し実行はしない。
  - AI 版見本（`tests/ui-review-fixtures/sample-app/` を `serve.mjs` で配信）: G1 は超えのまま、`gradient`・`boxShadow` の値が VERSION 3 と変わらない
  - Hacker News（https://news.ycombinator.com/）: G1 が超えにならない
  - GOV.UK のトップ（https://www.gov.uk/）: G2 が超えにならない

  - 2026-12-06 の結果（measure の VERSION 4、各ページ1回だけ計測）:
    - sample-app: `gradient.count` = 1（areaRatio 0.104、G1 は超えのまま）、`boxShadow.count` = 0（元から影が無く、VERSION 3 と変わらない）
    - Hacker News: `gradient.count` = 0（投票矢印の `linear-gradient(transparent, transparent)` を数えず、G1 は超えにならない）、`boxShadow.count` = 0
    - GOV.UK のトップ: `boxShadow.count` = 0、`boxShadow.areaRatio` = 0（ボタンの下線代わりの影を数えず、G2 は超えにならない）、`gradient.count` = 0

## 4. 最終確認

- [x] 4.1 `openspec validate skip-invisible-gradient-and-line-shadow --strict` が通ることを確かめる
