# Design

## Context

- `measure.js` の `visit` は、`s.boxShadow !== "none"` で影を、`s.backgroundImage.includes("gradient(")` でグラデーションを数えている（`fixtures/measure.js` の `visit` 内）。
- 判定に使う値は `getComputedStyle` の計算済みの値。Chromium では次の形になる。
  - box-shadow: `rgb(0, 0, 0) 0px 2px 0px 0px`。色が先、長さが4つ（x, y, ぼかし, 広がり）、inset のときは末尾に `inset`。複数の影は `, ` で区切られるが、色の中にもカンマがある。
  - background-image: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))`、`linear-gradient(135deg, rgb(109, 40, 217), rgb(37, 99, 235))`、`url("…")`。`transparent` や色名は `rgba()`/`rgb()` に直る。複数の層は `, ` で区切られる。
- 既存のテストは Node だけで動き、ブラウザを起動しない。`emoji.test.mjs` は `measure.js` の本文から定義行を正規表現で取り出して評価している。
- 計測関数は撮影用ブラウザの起動時に読み込まれる。`measure.js` を変えたら、実サイトでの確認の前に Claude Code の再起動が要る。

## Goals / Non-Goals

**Goals:**
- 判定を、計算済みの文字列だけを受け取る純粋な関数にして、Node のテストで確かめられるようにする。

**Non-Goals:**
- 角丸の「見える箱」の判定（`isBoxed`）とコントラストの実効背景（`effectiveBackground`）は変えない。ぼかし 0 の影も箱の輪郭を作るので「見える箱」のままでよく、透明なグラデーションの上の文字が判定不能になる件は閾値が無く誤発火にならないため。
- G1・G2 の閾値、出力のキー、面積の数え方は変えない。

## Decisions

### 判定は文字列だけを受け取る2つの関数にする

`measure.js` に `countedGradient(backgroundImage)` と `countedShadow(boxShadow)` を置き、`visit` から呼ぶ。2つの関数と、それが使う補助（トップレベルのカンマで分ける関数、色の alpha を読む関数）は、`measure.js` の中で始まりと終わりの目印コメントで囲んだ1つのブロックにまとめ、DOM・canvas・外側の変数に依存させない。テストはこのブロックを目印で取り出して `new Function` で評価する（見つからなければテストが落ちる）。

- 代案: Playwright で実ページを計測するテスト。本物の計算済みの値で確かめられるが、ブラウザの起動が要り遅い。グリルで純関数方式に決めた。
- 代案: 既存の `parseColor` を使う。canvas に依存し Node で動かないので、ブロック内に rgb/rgba/transparent だけを読む小さな関数を持つ。

### 文字列の分け方

- 括弧の深さが 0 のカンマで分ける（影ごと、背景の層ごと）。
- 影: 1つの影から `inset` の有無、色（`rgba?(…)` / `transparent` / その他の色関数）、長さ（`px` 付きの数値）を取り出す。3つ目の長さがぼかし半径。長さが3つ未満ならぼかしは 0。
- グラデーション: `gradient(` を含む層だけを見て、層の中の色（`rgba?(…)`・`transparent`・その他の色関数）をすべて取り出す。1つでも透明でない色があれば数える。色が1つも取り出せない層は、取りこぼさないよう数える。

### 読めない色は「見える」とする

`color(srgb …)`、`oklab(…)`、`lab(…)` など rgb/rgba 以外で計算済みの値が出る場合は alpha を読まず、透明でない色として扱う。誤って数える方向に倒し、AI っぽさの兆候を見逃さない。

### VERSION は "4"

既存の連番に従う。`playwright-launch.test.mjs` の期待値も合わせる。

## Risks / Trade-offs

- [ブラウザが計算済みの値の並び（色と長さの順）を変える] → 色と長さを位置でなく種類で取り出すので、順序の違いには影響されない。
- [`rgba(0, 0, 0, 0.001)` のようにほぼ透明な色] → 数える。alpha が厳密に 0 のものだけを除き、閾値は設けない。
- [ぼかし 0 でも広がり（spread）の大きい影で浮かせる表現] → 数えない。線・枠として使うのが普通で、浮かせる見た目にはならないため。
- [VERSION 3 の Before と VERSION 4 の After を比べる] → `metrics.mjs diff` が既存の仕組みでバージョン違いを警告する。
