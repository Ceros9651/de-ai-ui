# Tasks

## 1. 計測スクリプト measure.js

- [x] 1.1 検証用ページ `tests/ui-review-metrics/sample.html` を作る（配布対象の `.claude/` の外）。表示中／`display: none`／`visibility: hidden`／`opacity: 0`／`aria-hidden` の角丸要素、影・グラデーション、中央揃えの文、svg と絵文字、白地に `#aaaaaa` 14px の文、グラデーション背景上の文を含める。ファイルを開いて要素がそろっていることを目視で確認する
- [x] 1.2 `.claude/skills/ui-review/fixtures/measure.js` に、design.md の Decision 1・4・5 に沿って表示判定・面積計算・セレクタ生成と、`elements` / `borderRadius` / `boxShadow` / `gradient` / `backdropFilter` / `spacing` / `textAlignCenter` / `typography` / `icons` / `firstView` の集計を実装する。`sample.html` を `python -m http.server` などで配信し、Playwright MCP の `browser_evaluate` に全文を渡して、非表示の角丸要素が数えられていないこと、各指標に count / area / areaRatio が出ることを確認する
- [x] 1.3 measure.js に `contrast`（Decision 6）を実装する。`sample.html` で `#aaaaaa` の文が比 約2.32 で基準未満に、グラデーション上の文が判定不能に数えられることを確認する
- [x] 1.4 再現性を確認する: `sample.html` を再読み込みして2回計測し、`filename` で保存した2つのファイルが `meta.measuredAt` 以外で一致することを `diff` で確認する。続けて、`filename` で保存されたファイルの実際の形式（オブジェクトか文字列化 JSON か、前後の文の有無）を記録し、design.md の Decision 2 と違えば design.md を直す

## 2. merge / diff スクリプト metrics.mjs

- [x] 2.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に `merge <before|after> <dir>` を Node 標準モジュールだけで実装する（Decision 2・3）。1.4 で保存したファイルを `before-metrics-mobile.json` / `before-metrics-dark-mobile.json` として置いて実行し、`viewports` のキーが名前順にまとまった `before-metrics.json` ができること、壊れたファイルを混ぜるとファイル名を挙げて終了コード1で止まることを確認する
- [x] 2.2 `metrics.mjs` に `diff <before.json> <after.json>` を実装する。`sample.html` の角丸を一部外して after を取り直し、差分表で角丸 ≥ 8px の件数と面積割合の減少が数値で出ること、片側だけのビューポートが「—」になること、`meta.version` が違うと警告が出ることを確認する
- [x] 2.3 `tests/ui-review-metrics/metrics.test.mjs` に merge / diff のテストを `node:test` で書き（固定の JSON を入力に使う）、`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する

## 3. ui-reviewer.md の更新

- [x] 3.1 `.claude/agents/ui-reviewer.md` の mode: review の「計測」手順を、measure.js を Read して全文を加工せずに `browser_evaluate` に渡し、ビューポートごと（ダークがあれば `dark-<名前>` も）に `filename: ".ui-review-tmp/before-metrics-<名前>.json"` で保存する手順に置き換える。その場で計測用の JS を書かないことを「絶対ルール」に足す。読み返して、旧手順の項目列挙が残っていないことを確認する
- [x] 3.2 mode: verify に、review と同じ条件で `after-metrics-<名前>.json` を保存する手順と、`screenshots/before-metrics.json` があれば Read して指摘の根拠に使ってよい旨を足す。祖先方式のコントラストの限界（重ねた背景を見落とす）を踏まえ、計測値はスクショと突き合わせて使う旨を書く
- [x] 3.3 返却フォーマットの「計測サマリ」を Decision 7 の形（保存したファイル名、根拠に使う数値をキー名付きで抜粋、コントラスト基準未満の件数と最小比）に直し、verify のフォーマットに「計測ファイル」の行を足す。review / verify の両フォーマットに `contrast` が入っていることを確認する

## 4. SKILL.md・anti-patterns.md の更新

- [x] 4.1 `SKILL.md` の起票の `screenshots/` の説明に、`node .claude/skills/ui-review/fixtures/metrics.mjs merge before .ui-review-tmp` で `before-metrics.json` を作り、png と一緒に change の `screenshots/` へ移す手順を足す（ビューポート別の一時ファイルは移さない）。採用0件で終わる場合は作らない
- [x] 4.2 `SKILL.md` の検証フローに、after の merge、`screenshots/` への移動、`metrics.mjs diff` の出力を結果報告に載せる手順を足す。`before-metrics.json` が無い場合・Node.js が無い場合・merge が失敗した場合は差分表を出さずに理由を伝える旨を書く
- [x] 4.3 `anti-patterns.md` の各「計測の目安」を measure.js の指標名（例: `borderRadius.ge8.areaRatio`、`spacing.padding.kinds`、`textAlignCenter`）で書き直し、件数だけでなく面積割合で見る旨を添える。コントラストの目安（基準未満の文字がある）を 3. の節に足す。指標名が measure.js の出力キーと一致することを grep で確認する

## 5. README の更新

- [x] 5.1 `README.md` と `README.en.md` の「構成」に `fixtures/measure.js`（固定の計測スクリプト）と `fixtures/metrics.mjs`（metrics JSON の結合と差分）を足し、verify の説明に「Before/After の計測値の差分も載る」旨を足す。日英で内容が一致することを節ごとに読み比べて確認する

## 6. 結合確認

- [x] 6.1 `openspec validate fix-ui-review-measure-script --strict` が通ることを確認する
- [ ] 6.2 （ユーザーが実行）導入先のアプリで同じ画面を `/ui-review` で2回 review し、2回の `before-metrics.json` が `meta.measuredAt` 以外で一致することを確認する。その後 change を実装して `/ui-review --verify <change名>` を実行し、結果報告に差分表が載り、`screenshots/` に `before-metrics.json` と `after-metrics.json` があることを確認する。実装担当はこのタスクにチェックを付けない
