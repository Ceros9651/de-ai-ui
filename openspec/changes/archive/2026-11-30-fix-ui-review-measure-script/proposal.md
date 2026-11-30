# Proposal

## Why

現状の計測は `ui-reviewer.md` の「計測」手順に項目を並べているだけで、毎回 LLM がその場で `browser_evaluate` 用の JS を書いている。非表示要素を含めるか、何を1件と数えるかが実行ごとに揺れるため、同じ画面を2回レビューしても計測値が一致せず、`--verify` でも Before/After を数値で比べられない（PBI-3）。指摘の根拠として計測値を使う以上、毎回同じ手順で同じ値が出る必要がある。

## What Changes

- 固定の計測スクリプト `.claude/skills/ui-review/fixtures/measure.js` を同梱する。`ui-reviewer` は review / verify のたびにこれを `browser_evaluate` でそのまま実行し、その場で JS を書かない。
- 計測対象は表示中の要素だけに限る（`display: none`・`visibility: hidden`・`opacity: 0`・大きさ0・`aria-hidden` の子孫を含めない、など判定条件をスクリプトに固定する）。
- 各指標は件数に加えて、要素の面積で重み付けした割合も出す（例: 角丸 ≥ 8px の要素が表示面積の何%を占めるか）。
- 計測項目にコントラスト比（文字色と実効背景色、WCAG 2.x の式）を加える。基準未満の文字要素の件数・面積と、比の低い要素の一覧を出す。
- 計測結果をビューポートごとに `browser_evaluate` の `filename` で直接ファイルに保存し、`before-metrics.json` / `after-metrics.json` にまとめて change の `screenshots/` に置く。LLM が値を書き写さない。
- `--verify` の結果報告に、Before/After の指標差分の表を載せる。差分はスクリプト（`.claude/skills/ui-review/fixtures/metrics.mjs`）で機械的に計算する。
- `ui-reviewer.md` の計測手順・返却フォーマット、`SKILL.md` のレビュー／起票／検証フロー、`anti-patterns.md` の計測の目安、README（日英）の構成欄を合わせて更新する。

## Capabilities

### New Capabilities

- `ui-review-metrics`: `/ui-review` の review / verify で画面の見た目を計測する手順・計測項目・保存先・Before/After 差分の報告に関する振る舞い。

### Modified Capabilities

（なし）— 既存の spec は無い。

## Impact

- 追加: `.claude/skills/ui-review/fixtures/measure.js`、`.claude/skills/ui-review/fixtures/metrics.mjs`
- 変更: `.claude/agents/ui-reviewer.md`（計測手順・返却フォーマット）、`.claude/skills/ui-review/SKILL.md`（metrics JSON の保存・移動、verify の差分報告）、`.claude/skills/ui-review/anti-patterns.md`（計測の目安を新しい指標名に合わせる）、`README.md` / `README.en.md`（構成欄に fixtures を追記）
- 実行環境: 差分計算に Node.js が要る（Playwright MCP を `npx` で起動するため、導入先には既にある前提）。npm 依存は追加しない。
- 既存の change（この機能を入れる前に起票されたもの）には `before-metrics.json` が無い。その場合の verify は差分表を出さず、その旨を伝える。
