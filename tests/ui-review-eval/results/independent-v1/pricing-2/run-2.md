## 対象
- 画面: pricing-2 (http://localhost:50831/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `recheck-before-mobile.png`
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）。指摘が無いので、症状の該当コードはありません
- フォント: なし（読み込み失敗なし）
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（値の種類 `borderRadius.distribution.kinds` = 1、4px のみ）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 9 / `spacing.margin.kinds` = 10 / `spacing.gap.kinds` = 1
  - 中央揃え: `textAlignCenter.center.count` = 5 / 文字要素 73
  - 文字の段階: `typography.fontSize.kinds` = 8（主に 14px。見出し 30px、価格 34px） / `typography.fontWeight.kinds` = 3
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans、`areaRatio` = 0.547（文字要素の面積のすべて。既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.18 / `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、nav、main、h1、フリープランの h2。スタンダードの h2（top 845）以降は入らない
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 5.17） / 判定不能 `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: 閾値に関わる値の大きな差はありません。
- 検出基準の外で気づいた点（指摘には数えていません）: narrow のフルページでは、比較表の列見出しと値が語の途中で折り返します（「フリ／ー」「スタンダ／ード」「ビジネ／ス」「上限／なし」）。表は `width:100%`（`calibration/screens/pricing-2/index.html:39`）なので、`.table-wrap{overflow-x:auto}`（同:46）があっても横スクロールにならず、列が詰まります。直す場合は、セルの折り返しを抑えて横スクロールにするのが一案です。

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0） | —（areaRatio 0） |
| R2 | 角丸カード | —（kinds 1, count 7, 最多 4） | —（kinds 1, count 7, 最多 4） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 9, gap 使用 1） | —（padding.kinds 9, gap 使用 1） |
| S2 | 余白・中央寄せ | —（集中 0.384） | —（集中 0.375） |
| S3 | 余白・中央寄せ | —（中央 0.093） | —（中央 0.085） |
| S4 | 余白・中央寄せ | —（kinds 8） | —（kinds 8） |
| S5 | 余白・中央寄せ | —（h1/h2 4 件中 見える範囲 2） | —（h1/h2 4 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.329） | —（太字の割合 0.306） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: なし
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い: なし

## 指摘（重大度スコア順）
なし。超えた閾値はありません。スクショとコードで調べた範囲でも、反証に耐える指摘はありませんでした。`docs/design-principles.md` にルールが無いので、方針違反もありません。

## 落とした指摘（反証に耐えなかったもの）
### D1: 3つのプランを同じ形の箱で並べている
- カテゴリ: 均一な余白と中央寄せ
- 原因箇所: `calibration/screens/pricing-2/index.html:25`, `calibration/screens/pricing-2/index.html:26`
- 関係する閾値: なし
- 反証した問い: (2) 消すと使いにくい
- 理由: 各箱は価格・申し込みボタン・機能一覧を持つ、独立して選ぶ単位です。箱を外すと、mobile の縦積みでは、どのボタンと機能がどのプランのものか分かりにくくなります。推奨プランは太い枠とアクセント色のボタンで主従が付いていて（同:27, 34）、角丸は 4px、影はありません。グリッドは1回だけで、繰り返しもありません。

### D2: mobile の最初の画面に推奨プランが入らない
- カテゴリ: 均一な余白と中央寄せ
- 原因箇所: `calibration/screens/pricing-2/index.html:46`, `calibration/screens/pricing-2/index.html:64`
- 関係する閾値: なし（S5 は超えていない）
- 反証した問い: (2) 消すと使いにくい
- 理由: 最初の画面には、見出し、無料試用の条件、支払い周期の切替、フリープランの価格とボタンが見えています。推奨プランを先頭に移すと、価格の低い順の並びが崩れ、下の比較表（同:94）の列順とも食い違います。次の箱の上端と「いちばん選ばれています」も見えているので、続きがあることは分かります。

## 落とした案（注入で崩れたため提案しないもの）
なし

## 新規参考（Web検索で補ったもの）
なし
