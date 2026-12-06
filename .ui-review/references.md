# 参考アプリ（厳選リスト）

/de-ai-ui:ui-review が修正案を作るときに最優先で参照する、実在アプリの一覧。
初回の /de-ai-ui:ui-review 実行時に候補が提示され、選んだものがここに追記される。手で追加・削除してもよい。

## 書式

```
## <アプリ名>
- URL: <...>
- 参考にする画面: <画面名やURL>
- 参考にする点: <何をどう処理しているか。1〜3行>
- 追加日: YYYY-MM-DD
```

<!-- ここから下に追記 -->

## YNAB（You Need A Budget）
- URL: https://support.ynab.com/en_us/the-plan-header-BkmiuJ_C9.md / https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko.md
- 参考にする画面: Plan タブ（予算画面）の上部の帯と、カテゴリ一覧の Available 列
- 参考にする点: 「Ready to Assign」の帯を最上部に置き、状態で色と文言を変える（余りあり＝緑と金額と Assign Money ボタン、割り当て済み＝灰色、割り当てすぎ＝赤と Fix This ボタン）。カテゴリ行の Available の金額は意味で色分けする（赤・黄・緑・灰）。色を装飾に使わず状態だけに当てる。
- 追加日: 2026-12-06

## Monzo（Trends）
- URL: https://monzo.com/help/budgeting-overdrafts-savings/trends-spending-and-balance-web / https://monzo.com/help/budgeting-overdrafts-savings/what-is-left-to-spend/
- 参考にする画面: Trends の Balance・Spending・Targets、ホーム画面の Spotlight
- 参考にする点: 今後の予定の支払いを差し引いた「使える残り」を示す（Left to Spend ＝ 現在の残高 − 今後の予定の支払い − 設定した予算）。Targets は月全体またはカテゴリごとの上限を設定し、進み具合をグラフで見せる。今後の引き落としを残りの計算に含めるかの文言の参考になる。
- 追加日: 2026-12-06
