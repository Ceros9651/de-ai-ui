## 対象
- 画面: docs-3 (http://localhost:62627/)
- スクショ: before-mobile.png（見える範囲のみ。フルページ・narrow のスクショ、ダーク、タブ切替、2回撮りは、評価の簡略化のため撮っていない）
- 撮影の安定: 2回撮りは未実施（評価の簡略化）
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `grep`（評価対象は単一の `calibration/screens/docs-3/index.html`。`data-insp-path` は使わず、コードを直接読んで特定）
- フォント: なし（`fonts.failed` = 0。使っているのは OS 標準のフォントだけ）
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: 注入していないのでなし

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 1）
- 主ビューポート（mobile）の抜粋。値は judge の出力から取っている。
  - 角丸: `borderRadius.ge8.areaRatio` = 0（値の種類 `borderRadius.distribution.kinds` = 2。3px と 4px で、対象は code・pre・タブ・コピーボタン）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 11 / `spacing.gap.kinds` = 4
  - 中央揃え: 中央揃えの割合 0.016（`textAlignCenter.center.areaRatio / textAlignCenter.textElements.areaRatio`）
  - 文字の段階: `typography.fontSize.kinds` = 12
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: 最大は hiragino sans（既定リストに無い） / `typography.heavy.areaRatio` の割合 = 0.228 / 見出しの字間の値 = 0
  - 動き: `motion.animation` の最大 count = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0
  - 見える範囲に入るもの: h1/h2 が 6 件中 3 件
  - コントラスト: 基準未満 `contrast.failing.count` = 2（最小比 `contrast.minRatio` = 1.14）
- 他のビューポート: narrow も mobile とほぼ同じ値

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0） | —（areaRatio 0） |
| R2 | 角丸カード | —（kinds 2, count 18, 最多 3） | —（kinds 2, count 18, 最多 3） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | 超え（count 2） | 超え（count 2） |
| S1 | 余白・中央寄せ | —（padding.kinds 11, gap.kinds 4） | —（padding.kinds 11, gap.kinds 4） |
| S2 | 余白・中央寄せ | —（集中 0.259） | —（集中 0.259） |
| S3 | 余白・中央寄せ | —（中央 0.016） | —（中央 0.018） |
| S4 | 余白・中央寄せ | —（kinds 12） | —（kinds 12） |
| S5 | 余白・中央寄せ | —（h1/h2 6 件中 見える範囲 3） | —（h1/h2 6 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.228） | —（太字の割合 0.216） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: G4（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - G4: 見送り — 基準未満の2件は、2つの `.copy` ボタン（`div.code > button.copy`）で、`contrast.worst` の ratio は 1.14。文字色 #e8ece9 を、ページ背景 #fbfaf7 と比べたため。実際のボタンは、背景が暗い `pre`（`--code-bg` #1d2421）の上に `position:absolute` で重なっている（index.html:37, 44）。measure.js が見ていない重ねた背景のおかげで、スクショでも「コピー」は暗地に明色で読める。この閾値の見送りの目安に当たる。残りの文字は 5.39 以上で、基準を満たす。

## 指摘（重大度スコア順）
なし。

検出基準の8カテゴリを、スクショ・コード・計測の3つで確かめたが、反証前の段階で指摘にできる兆候は無かった。

- 角丸カード: カードは無い。角丸は 3px と 4px の小さな値だけで、区切りは罫線とテーブルで行っている（index.html:34, 48, 50）。
- 飾りアイコン: アイコンも絵文字も無い。
- グラデ・影: グラデーションも影も無く、アクセント色は1色（緑）。注意書きは意味のある警告色で、用途が合っている。
- 余白と中央寄せ: 左揃えで、余白に段階がある（見出し 40px、段落 8〜14px など）。文字は 12 段階あり、結論に当たる見出しは見える範囲に入っている。
- タイポグラフィ: 日本語フォントを明示している（index.html:17）。太さは見出し・強調・本文で分かれていて、字間は既定のまま。
- 文言: 機能名と対象を具体的に書いてあり、汎用的な言い回しは無い。
- アニメーション: アニメーションも transition も無い。
- ライブラリ既定値: ライブラリは使っていない。

参考として、設計の指摘ではない小さな観察を1件挙げる。
- mobile（390px）で、`.copy` ボタンがコードの1行目の右端に重なる。スクショで「invoices」の末尾がボタンの下に隠れている（index.html:44 の `position:absolute; top:8px; right:8px`）。`pre` は横スクロールできるので、読めなくなるわけではない。AIっぽさのカテゴリには当たらない。範囲外なので、指摘にも案にもしていない。

## 落とした指摘（反証に耐えなかったもの）
なし

## 落とした案
なし

## 新規参考
なし

## 計測（measure）に足したい項目
- `position:absolute` で兄弟要素の背景（暗い `pre`）に重なるボタンのコントラストを、実効背景として扱えるようにしたい。今回の G4 は、この重なりが原因の誤検知だった。
