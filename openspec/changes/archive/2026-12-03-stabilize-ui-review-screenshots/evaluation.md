# Evaluation

## 検証環境

- Node.js v22.23.5（`C:\Users\USER\tools\node-v22.23.5-win-x64`、公式 zip を SHA256 で照合）
- openspec CLI 2.2.0（`openspec validate stabilize-ui-review-screenshots --strict` は通過）
- ブラウザ: Edge（`C:\Program Files (x86)\Microsoft\Edge`）を playwright-core 1.65.2 で操作。Playwright MCP（`@playwright/mcp` 0.0.86、`--init-script` 対応を確認済み）は、このセッションでは接続されていない。`.mcp.json` の再読み込みには Claude Code の再起動が要る。
- 手順は `ui-reviewer.md` の「撮影の安定化」に合わせた。初期化スクリプトは `addInitScript` で `freeze-clock.js` を、撮影前の処理は `stabilize.js` の全文を渡している。

## 単体テスト

- `node --test "tests/ui-review-metrics/*.test.mjs"`: 43 件すべて成功（内訳: breakage 11、freeze-clock 5、judge 13、metrics 6、same 8）

## 撮影の安定性（sample-app、http://localhost:5173/）

| 条件 | ビューポート | 結果 |
| --- | --- | --- |
| 6.1 安定化なし（読み込み直後 → 3秒後） | 390×844 | 差分 3104 画素（範囲 x=139, y=165, w=112, h=29。金額の表示＝フォントの差し替え） |
| 6.1 安定化なし | 320×640 | 差分 3104 画素（範囲 x=104, y=202, w=112, h=29） |
| 6.2 安定化あり（reducedMotion → stabilize.js → 撮影 → 再読み込み → stabilize.js → 撮影） | 390×844 | 差分なし |
| 6.2 安定化あり | 320×640 | 差分なし |

- 安定化の返り値（1回目・2回目とも）: `fonts.status = loaded`、`fonts.failed = 0`、`motion.reducedMotion = true`、`clock.fixed = true`、`clock.iso = 2026-01-15T12:00:00`。
- 日付の表示（固定日時の下）: 「今月（1月）」、1月分の合計 ¥55,600、「月末まであと 16 日」。

## 3.2 init-script なし

- `stabilize.js` の `clock` は `{ fixed: false, iso: null, reason: "init-script が読まれていない" }`。

## 配信・レイアウト（4.2 / 4.3）

- `serve.mjs`: `/` は即応答（約 0.02 秒）、`/fonts/Inter-Bold-subset.woff2` は約 1.5 秒、`/serve.mjs` と `/../sample-app/index.html` は 404。
- 横のはみ出し: 390 幅・320 幅とも `scrollWidth = innerWidth`（はみ出しなし）。
- AI っぽさは残っている（角丸カード、絵文字アイコン、グラデーションと影、均一な余白と中央寄せ）。

## Playwright MCP での確認（Claude Code 再起動後）

- 2.2: `--init-script` で読まれている。`window.__uiReviewClock.iso` = `2026-01-15T12:00:00`、`new Date().toString()` = Thu Jan 15 2026 12:00:00 JST、「今月（1月）」。
- 3.1: `stabilize.js` を同じページで2回実行。1回目 `styleInjected: true`、2回目 `styleInjected: false`。`style#ui-review-stabilize` は1つのまま。結果の形は同じ。

## ui-reviewer による review（6.3、mode: review、home）

- 「撮影の安定」: 主ビューポート（mobile）の2回撮り（`before-mobile.png` と `recheck-before-mobile.png`）を `same` にかけ、「差分なし」。`ui-reviewer` の報告を受けて、保存された画像でも同じ結果を再確認した。
- 「日付の固定」: 2026-01-15T12:00:00（`clock.fixed = true`）。計測 JSON の `measuredAt` は 2026-01-15T03:00:00Z（= 12:00 JST）。
- AI 版の4カテゴリはすべて指摘として残った: 角丸カード（F2、R1・R2 超え）、絵文字アイコン（F3、I1 超え）、グラデーションと影（F6・F7・F8、G1・G2・G4 超え）、均一な余白と中央寄せ（F4・F5・F9・F10、S1〜S3 超え）。
- 追加で出た指摘: コントラスト不足（F1、G4 超え、最小比 2.42）。
- 落とした指摘は 0 件、プレビューの案は省略（検証のため）。`references.md` は空のため、反証の問い(1)は試していない。

## フォントのサブセット化（4.1）

- `Inter-Bold.woff2`（114,840 バイト）を、印字できる ASCII と ¥（U+00A5。sample-app の「¥」はこのコードポイント）の 96 文字にサブセット化し、`Inter-Bold-subset.woff2`（19,244 バイト）に置き換えた。ツールは subset-font 2.10.0（Node.js。リポジトリの依存には入れていない）。
- 表示の比較（安定化して撮影。完全版 → サブセット）: mobile の見える範囲・フルページ、narrow の見える範囲は「差分なし」。
- narrow のフルページだけ、CTA の位置（top 1569、高さ 79）に 6,604 画素の差が出た。サブセット同士で2回撮っても同じ差が出るため、フォントではなく、sticky の下部タブがフルページ撮影で写り込む位置の揺れ（`ui-reviewer.md` で「撮影上の都合」としているもの）。2回撮りの確認は見える範囲で行うので影響しない。

## 未確認（この記録の時点）

- 6.5: `/ui-review home` による実運用の確認は利用者が行う。
- 計測の残り: グラデーションの背景の文字（ヒーローと CTA の白文字）は、コントラスト比が測れない（判定不能 5 件）。measure.js への追加が必要。
