## 対象
- 画面: ホーム（丁寧版）/ home-careful (http://localhost:55282/)。ユーザー指定の URL で撮影（`project.md` の 5174 とは別ポート）
- スクショ: .ui-review-tmp/before-mobile.png, .ui-review-tmp/before-full-mobile.png, .ui-review-tmp/recheck-before-mobile.png, .ui-review-tmp/before-narrow.png
- 撮影の安定: 主ビューポート mobile の2回撮りの `same` の出力は「差分なし」。narrow は2回撮りの対象外
- 日付の固定: 2026-01-15T12:00:00（`clock.fixed` = true）
- ソース位置: 方式 `data属性`（`data-insp-path`）。ただしページに属性が1件も無く（data属性 0 / data属性・祖先 0 / grep 3）、すべて grep で特定した
- フォント: なし（`fonts.failed` = 0）
- プレビュー: 評価のため省略（手順9は実行しない）。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。注入なしのため撮影後の注入要素の確認も行わない
- カテゴリ外の所見（指摘にしていない）: 390px 幅の初期表示で、固定の「支出を追加」ボタンが「並び順」の選択欄の右側を覆っている（before-mobile.png）。また、「明細を保存しました」の一言が読み込み直後から表示されている。どちらも AIっぽさの8カテゴリには当たらないため指摘にしていない

## 計測サマリ
- 計測ファイル: .ui-review-tmp/before-metrics-mobile.json、.ui-review-tmp/before-metrics-narrow.json（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 5 / `borderRadius.ge8.areaRatio` = 0.011（値の種類 `borderRadius.distribution.kinds` = 3。値は 3px・6px・16px。16px は 32px のカテゴリ円）
  - 影・グラデーション: `boxShadow.count` = 1（`areaRatio` 0.013、FAB のみ） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.margin.kinds` = 9 / `spacing.gap.kinds` = 6
  - 中央揃え: `textAlignCenter.center.count` = 4 / 文字要素 40（`center.areaRatio / textElements.areaRatio` = 0.152）
  - 文字の段階: `typography.fontSize.kinds` = 7（11〜40px） / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 17（うち操作・タブ 12、カテゴリ円 5） / `icons.emoji.chars` = 2（🍜 は「食費」の行のメモ、🎂 は「映画」の行のメモ。どちらも利用者の入力データ）
  - フォント: `typography.fontFamily` の最大は system-ui（割合 0.348、既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.112 / `typography.headingLetterSpacing` の値の種類 = 2（0 と -0.01）
  - 動き: `motion.animation` の最大 count = 1（toast-in） / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、h1「2026年12月」、main#home（結論の「予算の残り ¥21,600」）、h2「今後の引き落とし」、h2「最近の明細」、nav.tabs
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11） / 判定不能 `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: なし（narrow の判定は mobile と同じ）
- 計測（measure）に足したい項目: なし

## 閾値判定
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

- 「超え」の扱い:
  - I1: 見送り — 超えの2字（🍜・🎂）は、どちらも利用者の入力したメモ本文の中の絵文字（I1 の見送りの目安）。アプリ側の飾りではない
  - I2: 見送り（12 件）— ヘッダーの前後の月（操作の移動 2）、行の末尾の chev（行を開く手がかり 5）、FAB の「+」（操作 1）、下部タブのアイコン（アイコン＋文字で定着、4）が見送りの目安に当たる。残りのカテゴリ円 5 件は D1 で反証した

## 指摘（重大度スコア順）
なし（反証で落ちた指摘は下の「落とした指摘」を参照。残った指摘はない）

## 落とした指摘（反証に耐えなかったもの）
### D1: 行頭の色付きの円のカテゴリアイコン（5 色）が飾りになっている
- カテゴリ: 飾りアイコン（色付きの丸背景）。アクセント色が何種類も増えている点も同じ原因
- 原因箇所: tests/ui-review-fixtures/careful-app/styles.css:64-69（`.cat` と `.cat-food` 〜 `.cat-util`）、tests/ui-review-fixtures/careful-app/index.html:77, 88, 98, 110, 121（各行の `span.cat`）
- 関係する閾値: I2（超えの一部。カテゴリ円の 5 件分）
- 反証した問い: (2) 消す（置き換える）と使いにくくならないか
- 理由: 行頭の色と形は、食費・交通・娯楽などの種別を、一覧の中で文字を読まずに見分ける手がかりになっている。消すと、種別は行の小さな `row-meta` の文字（「11/26・光熱費」など）を読むまで分からなくなり、一覧の速読が落ちる。色の数も種別の区別に使われていて、「意味のない色の増殖」には当たらない。grep で求めた由来（属性は無い）

## 落とした案
なし（プレビューを省略したため、案の崩れ判定は行っていない）

## 新規参考（Web検索で補ったもの）
なし
