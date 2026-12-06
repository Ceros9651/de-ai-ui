## 対象
- 画面: ホーム（丁寧版） / home-careful (http://localhost:55560/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `.ui-review-tmp/before-full-mobile.png`, `.ui-review-tmp/recheck-before-mobile.png`（2回撮り用）, `.ui-review-tmp/before-narrow.png`
- 撮影の安定: 主ビューポート（mobile）の2回撮り `same` = 差分なし
- 日付の固定: 2026-01-15T12:00:00（clock.fixed = true）
- ソース位置: 方式 `data属性`（`data-insp-path`）。ページに属性が1件も無いため、data属性 0 件 / data属性・祖先 0 件 / grep 6 件（この URL は `serve.mjs --source-attr` で配信されていない）
- フォント: なし
- プレビュー: 評価のため省略
- 計測の整合: `window.__uiReview.version.measure` = 4、`meta.version` = 4、`elements.count` = 103、`motion.restored` = true
- 評価条件により、README.md・answer-key.json・tests/ui-review-eval/・evaluation.md は読んでいない
- カテゴリ外の観察（指摘にしていない）: 固定の「支出を追加」ボタン（`.fab`、styles.css:77）が 390 幅で、明細の並び順の選択欄（`.sort`）の一部を覆っている（before-mobile.png の下部）。AI っぽさの 8 カテゴリには当たらないため、報告のみ

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`、`.ui-review-tmp/before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 5 / `borderRadius.ge8.areaRatio` = 0.011（`borderRadius.any.count` = 11、`areaRatio` 0.062）。値の種類 `borderRadius.distribution.kinds` = 3（3・6・16）
  - 影・グラデーション: `boxShadow.count` = 1（`areaRatio` 0.013。FAB のみ） / `gradient.count` = 0 / `backdropFilter.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.margin.kinds` = 9 / `spacing.gap.kinds` = 6
  - 中央揃え: `textAlignCenter.center.count` = 4 / 文字要素 40（面積比 0.152。空状態の文と見出しの一部）
  - 文字の段階: `typography.fontSize.kinds` = 7（11〜40） / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 17（機能アイコン 12: 下部タブ 4、前後の移動 2、行の矢印 5、FAB の＋ 1。分類アイコン 5） / `icons.emoji.chars` = 2（明細のメモ内。index.html:80、102）
  - フォント: `typography.fontFamily` の最大 `system-ui`（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.112 / `typography.headingLetterSpacing` の値の種類 = 2（0、-0.01）
  - 動き: `motion.animation` の最大 count = 1（`toast-in`） / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1（2026年12月）、h2「今後の引き落とし」、h2「最近の明細」、下部タブ。結論の数字（予算の残り ¥21,600）も見える範囲
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11） / 判定不能 `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: なし（narrow は mobile とほぼ同じ。`firstView` の h2 が 1 件だけ見える範囲から外れる）
- 計測（measure）に足したい項目: なし

## 閾値判定
```
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0.011） | —（areaRatio 0.013） |
| R2 | 角丸カード | 手前（kinds 3, count 11, 最多 16） | 手前（kinds 3, count 11, 最多 16） |
| I1 | 飾りアイコン | 超え（chars 2） | 超え（chars 2） |
| I2 | 飾りアイコン | 超え（count 17, 割合 0.425） | 超え（count 17, 割合 0.425） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 1, areaRatio 0.013） | —（count 1, areaRatio 0.015） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 7, gap.kinds 6） | —（padding.kinds 7, gap.kinds 6） |
| S2 | 余白・中央寄せ | —（集中 0.408） | —（集中 0.408） |
| S3 | 余白・中央寄せ | —（中央 0.152） | —（中央 0.149） |
| S4 | 余白・中央寄せ | —（kinds 7） | —（kinds 7） |
| S5 | 余白・中央寄せ | —（h1/h2 3 件中 見える範囲 3） | —（h1/h2 3 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ system-ui（既定リストに無い）） | —（最大のファミリ system-ui（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.322） | —（太字の割合 0.345） |
| Y3 | タイポグラフィ | —（見出しの字間 2 種類） | —（見出しの字間 2 種類） |
| A1 | アニメーション | —（同じ名前の最大 1） | —（同じ名前の最大 1） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: I1（mobile, narrow・上限 中）, I2（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）
```

- 「超え」の扱い:
  - I1: 見送り — 絵文字（🍜・🎂）は、利用者が入力したメモ（index.html:80、102）の中だけにある。
  - I2: 見送り — 17 件のうち 12 件が機能アイコン（下部タブ 4、前後の移動 2、行の矢印 5、FAB の＋ 1）で、目安の「大半が操作アイコン・下部タブ」に当たる。残りの分類アイコン 5 件は、F1 の根拠として扱った。

## 指摘（重大度スコア順）
### F1: 分類の印を、色付きの円と分類名の両方で示している
- 層: 画面固有
- カテゴリ: 飾りアイコン
- 重大度: 2/9 → 1/9（影響範囲 1: 明細の 5 行だけで、セクション 1 つ / ファーストビュー 0: 先頭の 1 行の端が見えるだけで、大部分はスクロール後 / 操作の妨げ 0: 見た目の印象で、読み取りは妨げられない）
- 確信度: 低 — I2 の超えのうち分類アイコン 5 件の部分（見送りの目安の対象外）。計測で測れない兆候（色付きの円、分類名の重複）をスクショとコードで確認した。色を分類の印に使うかは判断が分かれる。
- 反証: 部分的 — (2) 分類を色で見分ける速さは、色を外すと一部落ちる可能性がある（ただし分類名と形は残る）ため、確信度を低にした。(1) YNAB の色とアイコンは、残高の余り・不足・達成など状態を示すもので、分類の印には使っていない（references.md の URL を WebFetch で確認）。よって (1) では反証できない。
- 関係する閾値: I2（超え。分類アイコン 5 件のみ根拠に含める）
- 原因箇所: index.html:77, 88, 99, 110, 121（`.cat` の span）、styles.css:64–69（`.cat` と `.cat-*` の直書きの色）
- 症状:
  - S1: 5 行の分類アイコンが、5 色（橙・青・紫・緑・黄）の淡い円に入っている — index.html:77 ほか / styles.css:64–69（grep。属性なし）
  - S2: 同じ行の 2 行目に分類名（食費・交通・娯楽・日用品・光熱費）が文字で出ていて、アイコンが同じ情報を繰り返している — index.html:80 ほか（grep。属性なし）
- 案A（推奨）: 分類の円の背景と色を外し、アイコンを本文寄りの無彩色の線画にする。分類の区別は分類名とアイコンの形で行う。
  - 症状ごとの変化: S1 → 円と 5 色が消え、無彩色の線画だけになる / S2 → 分類名は変わらず残るので、情報は減らない
  - 参考: YNAB: 色は残高の余り・不足・達成など状態だけに当て、装飾には使わない（出典: `.ui-review/references.md`、URL: https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko.md）
  - 影響範囲: この画面の `.cat` と `.cat-*`（styles.css）だけ。他画面への波及は確認していない
  - プレビュー画像: 評価のため省略
  - 実画面に当てる CSS（未注入）:
    ```css
    .cat, .cat-food, .cat-transit, .cat-fun, .cat-daily, .cat-util { background: none; color: var(--ink-sub); }
    ```
    対象セレクタ: `.cat`（S1 の要素）
  - 崩れ判定: 省略（評価のため）
  - プレビュー:
    ```
    [行]  (絵)  ラーメン一蘭 …         ¥1,280
                食費・メモ: …
    ```
    （絵は色の円を外した単色の線画）
  - 衝突しうる案: 案B・案C（同じ `.cat` に作用し、両立しない）
  - 前提になる案: なし
  - 推奨理由: 色は状態にだけ使い、分類の印は文字とアイコンの形で示す。情報を減らさずに色の数を減らせる。
  - 方針ルール: [ホーム（丁寧版）] 明細の分類の印は、色付きの円ではなく無彩色で示す
  - 仮ルールとの衝突: なし（design-principles.md にはルールがない）
  - spec 要件案: 「明細の各行は、分類を文字で区別できなければならない（SHALL）」 / シナリオ: WHEN 最近の明細を mobile の幅で表示する THEN 各行の分類名が文字で読み取れる
- 案B: 円の背景を無彩色（`--bg-sub` 相当）1 色に統一し、アイコンは残す。
  - 参考: 一般的な手法: 分類の印を無彩色に統一する（出典なし）
  - 症状ごとの変化: S1 → 円は残るが、色は 1 色になる / S2 → 変わらない
  - 影響範囲: 案A と同じ
  - 実画面に当てる CSS（未注入）:
    ```css
    .cat, .cat-food, .cat-transit, .cat-fun, .cat-daily, .cat-util { background: var(--bg-sub); color: var(--ink-sub); }
    ```
  - 衝突しうる案: 案A・案C（択一）
  - 方針ルール: [ホーム（丁寧版）] 明細の分類の円は、1 色（無彩色）に統一する
  - spec 要件案: 案A と同じ
- 案C: 行の分類アイコンを隠し、分類名だけで示す。
  - 参考: 一般的な手法: 文字で示せる場所のアイコンは外し、文字の太さ・大きさ・位置で区別する（出典なし）
  - 症状ごとの変化: S1 → アイコンが消える / S2 → 分類名だけが残る。アイコンの形による見分けは無くなる（この点で (2) の不便が出る）
  - 実画面に当てる CSS（未注入）:
    ```css
    .cat { display: none; }
    ```
  - 衝突しうる案: 案A・案B（択一）
  - 方針ルール: [ホーム（丁寧版）] 明細の行では、分類を示すアイコンを出さず分類名で示す
  - spec 要件案: 案A と同じ

## 落とした指摘（反証に耐えなかったもの）
### D1: 保存の一言が常に見えていて、動きが状態の変化を伝えていない
- カテゴリ: アニメーション
- 原因箇所: index.html:56（`.toast`）、styles.css:20–22（`.toast` と `toast-in`）
- 関係する閾値: A1（超えず。`motion.animation.values.toast-in.count` = 1）
- 反証した問い: (3) 見送りの目安
- 理由: 見送りの目安「画面の状態の変化を伝える動き（保存の完了）が 1 か所だけのとき」に当たる。動きは `toast-in` の 1 件だけで、一律の動きではない。ただし別の問題はある: index.html に消す処理が無く（スクリプトも無い）、styles.css:20 のコメント「1 回だけ出て消える」と食い違っている。before-mobile.png でも「明細を保存しました」が明細の途中に出たままになっている。これは AI っぽさではなく機能の問題なので、指摘にはしない。

## 落とした案（注入で崩れたため提案しないもの）
なし（手順9を省略したため、注入の確認はしていない）

## 超えの扱い
- I1: 見送り — 絵文字は利用者が入力したメモの中だけにある（index.html:80、102）。
- I2: 見送り — 機能アイコンが大半（12/17）。分類アイコン 5 件は F1 として扱った。

## 新規参考（Web検索で補ったもの）
なし（WebFetch は、references.md にある YNAB の URL の本文を、F1 の反証 (1) の確認に使っただけ）
