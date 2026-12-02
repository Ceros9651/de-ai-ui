# Tasks

## 1. 比較スクリプト（metrics.mjs same）

- [ ] 1.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に `same <a.png> <b.png>` を足す（design.md の Decision 5: zlib で IDAT を展開、フィルタ0〜4を戻す、ビット深度8・カラータイプ2/6・インターレースなしのみ対応、出力は「差分なし」「差分 <n> 画素（範囲 x=…, y=…, w=…, h=…）」「サイズ違い: …」の1行、非対応形式と読めないファイルは終了コード1）。`main` の使い方の表示にも足す
- [ ] 1.2 `tests/ui-review-metrics/same.test.mjs` を作る。テスト内で `zlib.deflateSync` を使って小さな PNG（RGB と RGBA、各フィルタ種別の行を含む）を組み立て、同一→「差分なし」、1画素違い→「差分 1 画素」と正しい範囲、離れた2画素→範囲が両方を囲む、サイズ違い、カラータイプ3（パレット）→エラー、を確かめる。`node --test "tests/ui-review-metrics/*.test.mjs"` が全件通ることを確認する

## 2. 日付の固定（freeze-clock.js と .mcp.json）

- [ ] 2.1 `.claude/skills/ui-review/fixtures/freeze-clock.js` を Decision 1 のとおり作る（`NOW = "2026-01-15T12:00:00"`、引数なしの `new Date()`・`Date.now()`・`Date()` は固定値、引数ありは元のまま、`instanceof Date` を保つ、`window.__uiReviewClock`）。Node で `vm` を使って読み込み、`new Date().toISOString()` が固定値、`new Date(0).getTime() === 0`、`Date.now()` が2回とも同じ、`new Date() instanceof Date`、`Date.parse` / `Date.UTC` が元と同じ結果、を確かめるテストを `tests/ui-review-metrics/freeze-clock.test.mjs` に書いて通す
- [ ] 2.2 `.mcp.json` の `playwright` の args に `"--init-script", ".claude/skills/ui-review/fixtures/freeze-clock.js"` を足す。Claude Code を再起動し、Playwright MCP で任意のページを開いて `browser_evaluate` で `window.__uiReviewClock` と `new Date().toString()` を見て固定されていることを確認する。相対パスで読まれなければ、解決方法を design.md の Decision 1 に追記し、README の案内（5.2）に反映する

## 3. 撮影前の安定化（stabilize.js）

- [ ] 3.1 `.claude/skills/ui-review/fixtures/stabilize.js` を Decision 2 のとおり作る（fonts.ready 待ち、`ui-review-stabilize` の停止 CSS を1回だけ注入、`getAnimations()` の finish／無限は pause、2フレーム待ち、`meta` / `fonts` / `motion` / `clock` を返す）。2回続けて実行しても `<style>` が1つのままで、結果が同じ形であることを Playwright MCP で確かめる
- [ ] 3.2 init-script を外した状態（`.mcp.json` を一時的に戻すか、`--init-script` なしのブラウザ）で `stabilize.js` を実行し、`clock.fixed` が `false`・`reason` が「init-script が読まれていない」になることを確かめ、`.mcp.json` を戻す

## 4. 見本（sample-app）

- [ ] 4.1 Inter（OFL）の woff2 を公式配布（rsms/inter のリリースか Google Fonts）から取得し、ラテン文字のサブセットを `tests/ui-review-fixtures/sample-app/fonts/` に置く。同じ場所に配布元の `OFL.txt` を置き、ライセンスが OFL であることと出典を `tests/ui-review-fixtures/sample-app/fonts/README.md` に1〜2行で書く
- [ ] 4.2 `serve.mjs` に `.woff2`（`font/woff2`）と `.txt` の content-type を足し、パスが `/fonts/` で始まるリクエストだけ約1500ms 遅らせて応答する。`curl -s -o /dev/null -w "%{http_code} %{time_total}" http://localhost:5173/fonts/<ファイル名>` で 200 かつ 1.5秒前後、`/` は遅れないこと、`/serve.mjs` が 404 のままであることを確認する
- [ ] 4.3 `index.html` / `styles.css` に Decision 8 の要素を足す（カードのふわっと出るアニメと無限点滅のバッジ、インライン `<script>` による「今月（<n>月）」「残り <n> 日」と日付付きデータからの今月の合計、`@font-face` で金額の数字に Inter）。390×844 と 320×640 で崩れやはみ出しが無いこと、固定日時の下で「今月（1月）」と1月分の合計が出ることを確かめる。既存の AIっぽさ（角丸カード・絵文字・グラデーションと影・均一な余白と中央寄せ）が残っていることを差分で確認する

## 5. 手順と設定の更新

- [ ] 5.1 `.claude/agents/ui-reviewer.md` に節「撮影の安定化（review / verify で毎回）」を「データの準備」と「スクショの保存」の間に足す（Decision 3・4: reducedMotion のエミュレート、`stabilize.js` を全文変えずに撮影前に毎回、再読み込み・ビューポート変更・状態の切替・ダーク切替のたびにやり直す、フォント待ち・動きの停止・日付の固定の3点を明記、`clock.fixed` の確認）。「絶対ルール」の固定スクリプトの列挙に `stabilize.js` を、Bash の許可に `metrics.mjs same` を足す。「計測」「プレビュー撮影と崩れ確認」の各手順に `stabilize.js` の位置を足す。ダークの撮影で `colorScheme` だけを渡すことを書く
- [ ] 5.2 同じファイルの mode: review / verify に2回撮りの手順（Decision 5、`recheck-before-<主>.png` / `recheck-after-<主>.png`、`same` の実行、差分範囲の扱い）と、verify での固定日時の照合（Decision 6）を足す。返却フォーマットの review / verify の「対象」に `撮影の安定: …` と `日付の固定: …` の行を足す。手順で書かせる項目がフォーマットにすべて出ていること、手順番号の参照がずれていないことを `grep -n "手順" .claude/agents/ui-reviewer.md` と読み比べで確認する
- [ ] 5.3 `.claude/skills/ui-review/SKILL.md` を更新する: 開始前チェック（手順5）と「プロジェクト設定（初回のみ）」に `.mcp.json` の `--init-script` の確認と、無いときの AskUserQuestion での確認・再起動の案内（Decision 7）。レビューフローで、レポートに `日付の固定: なし` があれば最初の質問の前の本文で伝えて直し方を案内すること、`撮影の安定` が差分ありならそれも伝えること。起票の「書く内容」に `撮影の固定日時: <iso>` の行（Decision 6）。`recheck-*.png` を `screenshots/` に移さないこと
- [ ] 5.4 `.claude/skills/ui-review/project.md` と `templates/project.md` に節「撮影の固定日時」を足す（値 `2026-01-15T12:00:00`（ローカル時刻）、変え方は `freeze-clock.js` の `NOW` を書き換えて Claude Code を再起動、データが実際の日付に依存するならデータに合わせる）。`freeze-clock.js` の `NOW` と値が一致することを確認する
- [ ] 5.5 `README.md` と `README.en.md` の `.mcp.json` 例に `--init-script` を足し、導入手順と設計メモに、撮影前にフォント待ち・動きの停止・日付の固定をすること、時計は固定日時で止まりその変え方、毎回2回撮って一致を確かめることを1〜3行で足す。ファイル一覧に `freeze-clock.js` / `stabilize.js` を足す。日英で内容が一致することを節ごとに読み比べて確認する

## 6. 受入確認

- [ ] 6.1 sample-app を起動し、Playwright MCP で主ビューポート（390×844）を開いて、**安定化なし**で読み込み直後に撮る → 再読み込みして撮る、を行い `metrics.mjs same` の結果を控える（差分が出ることの確認。出なければ 4.3 の不安定要素を見直す。init-script は外せないので、日付以外の要素で差が出ることを確かめれば足りる）
- [ ] 6.2 同じ画面を ui-reviewer.md の手順どおり（reducedMotion → `stabilize.js` → 撮影 → 再読み込み → `stabilize.js` → 撮影）で2回撮り、`same` が「差分なし」になることを確認する。320×640 でも同じ確認をする。結果（6.1 と 6.2 の出力）をこの change の `evaluation.md` に記録する
- [ ] 6.3 Agent ツールで `ui-reviewer` を `mode: review`、`screen: home (http://localhost:5173/)` で呼び、レポートの「対象」に `撮影の安定: 差分なし` と `日付の固定: 2026-01-15T12:00:00` が出ること、AI 版の4カテゴリが引き続き指摘されることを確かめて `evaluation.md` に書く。出なければ定義が読み込まれていないのでセッションを再起動してやり直す。実行後に `.ui-review-tmp/` を消す
- [ ] 6.4 `openspec validate stabilize-ui-review-screenshots --strict` と `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [ ] 6.5 （ユーザーが実行）`/ui-review home` を実行し、本文や質問の流れに問題が無く、起票した change に `撮影の固定日時` の行が入り、`recheck-*.png` が `screenshots/` に入らないことを確かめる。実装担当はこのタスクにチェックを付けない
