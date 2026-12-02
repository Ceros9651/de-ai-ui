# Proposal

## Why

`/ui-review` の Before（review）と After（verify）は別の日・別の読み込みで撮るので、アニメーションの途中、Web フォントの読み込み前後、日付に依存する表示（「今月」の集計など）が揃わず、コードを変えていない所に偽の差分が出る（PBI-9）。`document.fonts.ready` を待つ処理は PBI-3 で `measure.js` に入ったが計測のときだけで、撮影（`browser_take_screenshot`）の前には無い。アニメーションの停止と日付の固定はどこにも無い。

## What Changes

- **日付の固定**: 新しい `.claude/skills/ui-review/fixtures/freeze-clock.js` を Playwright MCP の `--init-script` で読ませ、ページ自身のスクリプトより前に `Date` を差し替える。`new Date()`（引数なし）・`Date.now()`・`Date()` はファイル先頭の定数 `NOW`（既定 `2026-01-15T12:00:00`、ローカル時刻）を常に返す（時計を完全に止める）。`.mcp.json` の `playwright` の args に `--init-script` を足す。
- **撮影前の安定化**: 新しい固定スクリプト `.claude/skills/ui-review/fixtures/stabilize.js`（関数式1つ）を、`ui-reviewer` が**撮影の前に毎回**、全文を変えずに `browser_evaluate` へ渡す。中身は `document.fonts.ready` 待ち、animation / transition / キャレットを止める CSS の注入、実行中のアニメーションを終わらせる処理、2フレーム待ち、日付が固定されているかの確認。結果（フォント・動き・時計の状態）を返す。
- **reduced-motion**: 撮影を始める前に `browser_emulate_media` で `reducedMotion: "reduce"` をエミュレートする（ダークモード撮影の後も解除しない）。
- **2回撮りの確認**: `metrics.mjs` に `same <a.png> <b.png>` を足す（Node 標準の zlib で PNG を展開して画素を比べ、「差分なし」か「差分 <n> 画素（範囲 x,y,w,h）」を出す）。review / verify で毎回、主ビューポートの見える範囲を、再読み込みしてもう1回撮り（`recheck-<before|after>-<ビューポート名>.png`）、`same` で比べ、レポートの「対象」に「撮影の安定」として書く。差分が出た範囲の変化は、指摘・判定の根拠にしない。
- **日付が固定できていないとき**: 撮影は続け、レポートの「対象」に「日付の固定: なし（理由）」と書く。`/ui-review`（SKILL.md）はそれを利用者に伝え、`.mcp.json` の直し方を案内する。
- `ui-reviewer.md` の撮影手順（「スクショの保存」の前に新しい節「撮影の安定化」）に上の3点（フォント待ち・動きの停止・日付の固定）を書く。Bash の許可に `metrics.mjs same` を足す。
- `project.md`（とテンプレート）に新しい節「撮影の固定日時」を足し、固定値と変え方（`freeze-clock.js` の `NOW` を書き換えて MCP を再起動）を書く。SKILL.md の初回設定で `.mcp.json` に `--init-script` があるか確かめ、無ければ利用者に確認してから足す。README（日英）の `.mcp.json` 例と説明を更新する。
- 動作確認用に、AI 版 `sample-app` に不安定な要素を足す: ふわっと出るアニメーション、`Date` から求める「今月（<n>月）」の見出しと日付依存の集計、同梱の OFL フォント（`serve.mjs` が `/fonts/` だけ応答を約1.5秒遅らせる）。

## Capabilities

### New Capabilities

- `ui-review-capture-stability`: `/ui-review` の撮影を、フォント・動き・日付の揺れに左右されないようにし、同じ画面を続けて撮った画像が一致することを毎回確かめて報告する振る舞い。

### Modified Capabilities

（なし）— 計測（`ui-review-metrics`）の中身と `measure.js` の VERSION、プレビュー（`ui-review-preview`）の注入スクリプトと崩れ判定は変わらない。安定化はそれらの前に挟むだけ。

## Impact

- 追加: `.claude/skills/ui-review/fixtures/freeze-clock.js`、`.claude/skills/ui-review/fixtures/stabilize.js`、`tests/ui-review-metrics/same.test.mjs`、`tests/ui-review-fixtures/sample-app/fonts/`（woff2 と OFL.txt）
- 変更: `.mcp.json`、`.claude/agents/ui-reviewer.md`（撮影の安定化の節、各撮影手順、Bash の許可、返却フォーマットの「対象」）、`.claude/skills/ui-review/fixtures/metrics.mjs`（`same`）、`.claude/skills/ui-review/SKILL.md`（初回設定、未固定の案内）、`.claude/skills/ui-review/project.md` と `templates/project.md`（撮影の固定日時）、`tests/ui-review-fixtures/sample-app/`（index.html / styles.css / serve.mjs）、`README.md` / `README.en.md`
- 変わらないもの: `measure.js` と `inject-preview.js`（VERSION も）、閾値と採点、反証、プレビューの崩れ判定、丁寧版 `careful-app`
- 影響: この Playwright MCP で開くすべてのページで時計が止まる（ui-review 専用の MCP として扱う）。`.mcp.json` を変えたら Claude Code（MCP）の再起動が要る。既存の change の Before 画像は安定化なしで撮られているので、verify で日付やアニメに由来する差が出ることがある。
- 受入確認: sample-app を安定化ありで続けて2回撮った画像が `same` で「差分なし」になること（安定化なしでは差分が出ることも確かめる）。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ること。
