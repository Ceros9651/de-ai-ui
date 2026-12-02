# Design

## Context

- `ui-reviewer` は Playwright MCP（`.mcp.json` の `@playwright/mcp@latest --isolated --output-dir .ui-review-tmp`）で撮影する。ページで JS を動かす手段は `browser_evaluate` だけで、これはページの読み込み後に動く。読み込み時に描画された「今月」の見出しや集計は、後から `Date` を差し替えても変わらない。
- Playwright MCP には `--init-script <path>`（全ページで、ページ自身のスクリプトより前に評価される JS ファイル。複数可）がある。`browser_emulate_media` は `colorScheme` のほかに `reducedMotion` を受け付け、省略したパラメータは変えない。`browser_take_screenshot` にはアニメーション停止やキャレットを隠すオプションは無い。任意コードを実行する `browser_run_code_unsafe` もあるが、`page.clock` に届くかは未確認で、`ui-reviewer` の「その場で JS を書かない」方針とも合わない。
- PBI-3 以降、ブラウザで動かす JS は固定ファイル（`measure.js`、`inject-preview.js`）の全文をそのまま渡す方針。どちらも内部で `document.fonts.ready` と2フレームを待つが、`browser_take_screenshot` の前には何も無い。
- SKILL.md は起票時に `.ui-review-tmp/before-*.png` を change の `screenshots/` へ移す。
- 見本の `sample-app` / `careful-app` には、アニメーション・Web フォント・日付に依存する表示が無い。

## Goals / Non-Goals

**Goals:**
- 同じ画面を続けて撮った画像が画素単位で一致する。
- Before と After で、フォント・動き・日付による差が出ない。
- 安定化が効いていないこと（日付が固定されていない、2回の画像が一致しない）にレポートで気付ける。

**Non-Goals:**
- ランダムな表示、動画、外部の広告・地図など、安定化で止められないものを止めること（差分として報告するだけ）。
- `measure.js` / `inject-preview.js` の変更（VERSION も上げない）。
- Before/After の画像差分を自動で判定に使うこと（`same` は安定性の確認用）。

## Decisions

### 1. 日付は `--init-script` で読み込み前に固定し、時計を完全に止める

`.claude/skills/ui-review/fixtures/freeze-clock.js` を作り、`.mcp.json` の args に `"--init-script", ".claude/skills/ui-review/fixtures/freeze-clock.js"` を足す（パスはリポジトリ直下からの相対。MCP の起動ディレクトリで解決されることを実装時に確かめ、解決されなければ README に絶対パスで書く旨を足す）。

中身（即時実行の関数1つ）:

- 先頭に `const NOW = "2026-01-15T12:00:00";`（タイムゾーンを付けない＝ブラウザのローカル時刻。月の中旬・正午で、月末や日付の境目を避ける）。
- 元の `Date` を退避し、関数 `FixedDate` で置き換える。`new` 付きで引数なしなら固定値、引数ありなら元の `Date` にそのまま渡す（`Reflect.construct(RealDate, args, new.target)`）。`new` なしの呼び出し（`Date()`）は固定値の文字列を返す。`FixedDate.now()` は固定値。`parse` / `UTC` は元のものを渡す。`FixedDate.prototype = RealDate.prototype`、`prototype.constructor = FixedDate` にして `instanceof Date` を保つ。
- `window.__uiReviewClock = { now: <固定値の ms>, iso: NOW }` を書き込み不可で定義する（安定化スクリプトの確認用）。
- `performance.now`、`setTimeout`、`requestAnimationFrame` は変えない（ページが動かなくなるのを避ける）。

固定値は `project.md` の新しい節「撮影の固定日時」に記録する（値と、変えるときは `freeze-clock.js` の `NOW` を書き換えて Claude Code を再起動すること。データが実際の日付に依存するアプリでは、データに合う日時にすること）。

- 採らなかった案: 固定日時から進める → 秒単位の表示がずれる。`browser_evaluate` で差し替える → 読み込み時の描画に効かない。URL クエリで渡す → ハッシュルーターやリダイレクトで消え、全 URL の管理が要る。`browser_run_code_unsafe` の `page.clock` → 任意コード実行の許可が要る。

### 2. 撮影前の処理は固定スクリプト `stabilize.js` にまとめる

`.claude/skills/ui-review/fixtures/stabilize.js`（関数式1つ、`VERSION = "1"`）。何度実行しても同じ結果になるようにする。

1. `document.fonts.ready` を待つ。
2. `id="ui-review-stabilize"` の `<style>` が無ければ `head` に足す:
   `*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; caret-color: transparent !important; scroll-behavior: auto !important; }`
3. `document.getAnimations()` のそれぞれに `finish()` を試し、例外（無限の Web Animations など）なら `pause()` して `currentTime = 0` にする。
4. 2フレーム待つ（`requestAnimationFrame` を2回）。
5. 返す: `{ meta: { version, url }, fonts: { status, loaded, failed }, motion: { reducedMotion, styleInjected, finished, paused, running }, clock: { fixed, iso, reason } }`。`reducedMotion` は `matchMedia("(prefers-reduced-motion: reduce)").matches`、`running` は手順3の後に `playState === "running"` のまま残ったアニメーション数。`clock.fixed` は `window.__uiReviewClock` があり、`Date.now()` と `new Date().getTime()` が2回ともその `now` と一致するとき `true`。`false` のときは `reason` に「init-script が読まれていない」か「値が一致しない」を入れる。

`<style>` は再読み込みで消えるので、再読み込みのたびにやり直す。`inject-preview.js` の後始末の確認（`meta.leftover`）は自分の ID だけを見るので干渉しない。返り値は小さいので `filename` を付けずに受け取る。`measure.js` の前にも実行する（計測中に transition の途中の値を拾わないため）。

- 採らなかった案: 停止 CSS も init-script に入れる → 撮影ごとの確認が結局要り、フォント待ちは init-script ではできない。文章で手順だけ書く → 毎回違う JS を書くことになり、PBI-3 の方針に逆行する。

### 3. reduced-motion は撮影の最初に1回エミュレートする

各モード（review / verify）の撮影を始める前に `browser_emulate_media` で `reducedMotion: "reduce"` にする。ダークモードの切替では `colorScheme` だけを渡すので解除されない。`stabilize.js` の `motion.reducedMotion` が `false` なら、エミュレートし直す。prefers-reduced-motion に対応したアプリでは reduce 用の表示で写ることになるが、Before と After の両方で同じなので比較には影響しない。

### 4. 撮影手順の中での位置

ui-reviewer.md に新しい節「撮影の安定化（review / verify で毎回）」を「データの準備」と「スクショの保存」の間に置き、上の 1〜3 と次を書く:

- 順序は「ページを開く／再読み込み → `stabilize.js` → （`measure.js` / `inject-preview.js`）→ `browser_take_screenshot`」。ビューポートを変えたとき、タブなど状態を切り替えたとき、DOM の文字を書き換えたとき、ダークに切り替えたときも、撮る前に `stabilize.js` を実行し直す。
- プレビュー撮影では「再読み込み → `stabilize.js` → `inject-preview.js` → 撮影」とする（`inject-preview.js` 自体も注入後にフォントと2フレームを待つ）。
- 最初の `stabilize.js` の結果で `clock.fixed` を確かめ、`fonts.failed` があれば何のフォントかをレポートに書く。

### 5. 2回撮りの確認と `metrics.mjs same`

review / verify で、主ビューポートの見える範囲（`before-<主>.png` / `after-<主>.png`）を撮った後、再読み込み → データ表示の確認 → `scrollTo(0, 0)` → `stabilize.js` → `recheck-before-<主>.png`（verify は `recheck-after-<主>.png`）を撮り、`node .claude/skills/ui-review/fixtures/metrics.mjs same .ui-review-tmp/before-<主>.png .ui-review-tmp/recheck-before-<主>.png` を実行する。ファイル名を `recheck-` で始めるのは、SKILL.md が起票時に移す `before-*.png` に混ざらないようにするため（`.ui-review-tmp/` ごと消える）。

再読み込みを挟むのは、Before と After が別の読み込みで撮られるのと同じ条件で、読み込みごとに変わるもの（日付、フォントの到着、読み込み時のアニメーション）を確かめるため。

`same` の実装（依存パッケージなし）:

- PNG のシグネチャ・IHDR・IDAT・IEND を読み、IDAT を連結して `zlib.inflateSync` で展開し、行ごとのフィルタ（0〜4）を戻す。対応はビット深度8、カラータイプ2（RGB）と6（RGBA）、インターレースなし（Playwright のスクショの形式）。それ以外はエラー終了（終了コード 1）。
- 幅・高さが違えば「サイズ違い: <w>x<h> / <w>x<h>」。同じなら画素（RGBA に揃えて）を比べ、「差分なし」か「差分 <n> 画素（範囲 x=<x>, y=<y>, w=<w>, h=<h>）」を1行で出す。差分の有無では終了コードを変えない（0）。

レポートの「対象」に `撮影の安定: 差分なし` / `差分 <n> 画素（範囲 …）` を書く。差分があれば、その範囲に写っている要素を書き、その範囲の変化を指摘・判定の根拠にしない（`same` が失敗したときは、その理由を書き、目視で2枚を比べる）。

### 6. 日付が固定できていないときは続けて警告する

`clock.fixed` が `false` でも撮影を続け、レポートの「対象」に `日付の固定: なし（<reason>）` と書く（固定できていれば `日付の固定: <iso>`）。SKILL.md のレビューフローでは、レポートにこの行があれば最初の質問の前の本文で伝え、`.mcp.json` に `--init-script` を足して Claude Code を再起動するよう案内する。

起票時、SKILL.md は proposal.md の Impact（または docs 版の proposal.md）に `撮影の固定日時: <iso>`（固定できていなければ「なし」）を1行書く。verify では `ui-reviewer` がその行と `clock.iso` を比べ、違えば（`NOW` を書き換えた、固定が外れた）レポートの「対象」に書き、日付に依存する表示の差を判定の根拠にしない。行が無い change（この変更の前に起票）は「Before は安定化導入前」と書く。

### 7. 初回設定と README

SKILL.md の「プロジェクト設定（初回のみ）」に、`.mcp.json` の `playwright` の args に `--init-script` と `freeze-clock.js` があるかを確かめる手順を足す。無ければ足す変更を示して AskUserQuestion で確認し（「足す（推奨）／足さない」）、足したら Claude Code の再起動が要ることを伝える。開始前チェック（手順5）にも、`.mcp.json` に無ければ案内する一文を足す。`templates/project.md` に「撮影の固定日時」の節を足す。README（日英）の `.mcp.json` 例に `--init-script` を足し、導入手順で「撮影中は時計が固定日時で止まる」ことと変え方を1〜2行で説明する。

### 8. sample-app に不安定な要素を足す

AI 版 `tests/ui-review-fixtures/sample-app/` に足す（丁寧版は触らない）:

- **アニメーション**: カードの読み込み時のふわっと出る動き（`opacity` と `transform`、0.6秒、`animation-fill-mode: both`）と、バッジの無限の点滅（`infinite`）。AIっぽさの例としても自然なもの。
- **日付**: `index.html` の小さなインライン `<script>` で、`new Date()` から「今月（<n>月）」の見出しと「残り <n> 日」を出し、日付付きの取引データ（`2025-12` と `2026-01` にまたがる固定配列）から今月分の合計を求めて表示する。固定日時（2026-01-15）では1月分が集計される。
- **Web フォント**: OFL の欧文フォント（Inter の woff2。公式配布から取得し、ラテン文字のサブセットのみ）と `OFL.txt` を `sample-app/fonts/` に置き、`@font-face`（`font-display: swap`）で金額の数字に使う。`serve.mjs` は `/fonts/` へのリクエストだけ応答を約1.5秒遅らせ、`.woff2`（`font/woff2`）と `.txt` の content-type を足す。

これで、安定化なしでは「アニメの途中」「代替フォントの数字」「実際の月の見出し」が写って2回の画像に差が出やすく、安定化ありでは一致する、という比較ができる。

## Risks / Trade-offs

- [この MCP で開く全ページの時計が止まる] → ui-review 専用の MCP として README に書く。トークンの有効期限やポーリングで `Date.now()` を使うアプリは、固定日時次第で振る舞いが変わりうる。`NOW` をデータに合わせて変えられるようにし、project.md に書く。
- [reduced-motion 用の表示で撮る] → 実利用者の大半の見た目と違う場合があるが、Before/After 両方で同じなので比較は成り立つ。指摘が reduced-motion 時だけの見た目に基づかないよう、気になる場合は CSS 停止だけで撮り直せる（手順では求めない）。
- [`--init-script` の相対パス解決] → MCP の起動ディレクトリに依存する。実装時に確かめ、駄目なら README で絶対パスを案内する。
- [sample-app の中身が変わる] → PBI-8 の評価（`evaluation.md`）は導入時点の画面での記録として残す。AI 版の4カテゴリの問題はそのまま残す。
- [既存 change の Before は安定化なし] → verify で「Before は安定化導入前」と書き、日付・アニメ由来の差を判定の根拠にしない。
- [`same` の対応形式] → Playwright の PNG 以外（パレット、16ビット、インターレース）はエラーにする。ui-reviewer は失敗時に目視で比べる。
