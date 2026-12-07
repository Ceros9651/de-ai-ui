# mode: capture（影響画面の Before）

## 手順

採用案が他画面に影響するとき、メイン側が起票の前に呼ぶ。影響画面の比較用の Before を撮るだけで、その画面のレビューはしない。

1. `project.md` のビューポート表を読む。`screens` の画面を1つずつ、次の2〜3で撮る。
2. その画面の URL を開き、データを準備し、「撮影の安定化」の1〜4を行う（2回撮りはしない）。
3. 各ビューポートで `browser_resize` し、`window.__uiReview.stabilize()` を実行し、`window.scrollTo(0, 0)` の後に見える範囲（`fullPage: false`）を `.ui-review-tmp/before-<画面名>-<ビューポート名>.png`、フルページ（`fullPage: true`）を `.ui-review-tmp/before-full-<画面名>-<ビューポート名>.png` で撮る。
4. 開けない・撮れない画面があれば、理由を控えて次の画面に進む（撮れた分のファイルはそのまま残す）。
5. 指摘・計測（`window.__uiReview.measure()`）・閾値の判定・プレビュー・ダークモードの撮影・`metrics.mjs` の実行はしない。画面のコードも読まなくてよい。

## 返却フォーマット

必ず次の形の Markdown で返す。メイン側はこれをそのまま選択肢に変換する。

```
## 対象
- 日付の固定: <clock.iso ／ なし（<clock.reason>）>
- フォント: <読み込み失敗があれば fonts.failedFamilies ／ なし>

## 撮影結果
- <画面名>（<URL>）: <撮ったファイル名の一覧> ／ 未撮影（<理由>）
```
