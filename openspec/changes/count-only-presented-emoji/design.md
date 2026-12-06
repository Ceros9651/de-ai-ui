# Design

## Context

`measure.js` は自己完結の関数式で、撮影用ブラウザが起動時に読み込み、ui-reviewer が呼ぶ。絵文字は `const EMOJI = /\p{Extended_Pictographic}/gu;` で数え、要素のテキストに当てた一致の数を `icons.emoji.chars` に足している。リポジトリに package.json も jsdom も無く、Node のテストは `measure.js` を DOM ごと動かせない。動機は proposal.md を参照。

## Goals / Non-Goals

**Goals:**
- 判定を1か所の定数のまま変え、テストで固定する。
- 既存の見本（sample-app・careful-app）の I1 の結果を変えない。

**Non-Goals:**
- 環境ごとのフォントで実際に絵文字として描かれたかの検出。
- I1 の閾値と見送りの目安の変更（説明の追記だけ）。

## Decisions

- **判定は `/\p{Emoji_Presentation}|\p{Emoji}️/gu`。** `Emoji_Presentation` は既定で絵文字として描かれる文字。`\p{Emoji}️` は、文字表示が既定の文字に FE0F を付けて絵文字表示にしたもの（⚙️ ❤️、キーキャップの 1️⃣ を含む）。`Extended_Pictographic` から除外リストで記号を外す案は、除外の漏れ（‼ ℹ ↔ など）で同じ誤検出が再発するので採らない。よく使われる文字の許可リストは、根拠が環境ごとに揺れるので採らない。
- **FE0F なしの ⚙ などは数えない。** 環境によって絵文字で描かれることはあるが、計測では区別できない。`anti-patterns.md` に「スクショで絵文字に見えれば、計測とは別に指摘してよい」と書き、取りこぼしはスクショで拾う。
- **数え方は一致の数のまま。** I1 は `>= 1` なので、国旗（地域指示記号2文字）や肌色の修飾子で数が増えても判定は変わらない。
- **テストは定義行を取り出して試す。** テストは `measure.js` の本文から `const EMOJI = …;` の1行を正規表現で取り出し、Node で評価して文字列に当てる。`measure.js` は自己完結のまま。定義行の形が変わったらテストが「定義行が見つからない」で落ちるようにし、テストの冒頭にその旨を書く。careful-app と sample-app は `index.html` の本文（script と style を除く）に当てて確かめる。
- **VERSION は 3。** `metrics.mjs diff` の既存のバージョン違いの警告で、VERSION 2 の Before との比較に気付ける。`playwright-launch.test.mjs` の期待値も 3 にする。
- **実サイトは1回だけ計測する。** 実装後に Playwright MCP で GOV.UK のトップを開き、同梱の計測関数を1回呼んで `icons.emoji.chars` を確かめ、結果を tasks.md に書く。`/ui-review` の通し実行はしない。

## Risks / Trade-offs

- FE0F なしの ⚙ ✔ を使った AI っぽい画面を計測で取りこぼす → anti-patterns.md の追記でスクショ側の確認に回す。
- 定義行を取り出すテストは、行の書き方に依存する → 見つからなければ明示的に落ちるので、黙って通ることはない。
- GOV.UK のページは変わりうる → 実サイトの計測は記録として1回だけ行い、恒常的な確認はテストの文字列で行う。
