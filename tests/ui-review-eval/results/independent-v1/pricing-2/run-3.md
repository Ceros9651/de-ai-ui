## 対象
- 画面: pricing-2（料金プラン | Taskline） (http://localhost:50831/)
- スクショ（`.ui-review-tmp/` 内）: `before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `before-yearly-mobile.png`, `before-full-yearly-mobile.png`（年払いに切り替えた状態）, `recheck-before-mobile.png`（2回撮りの確認用）
- ダークモード: なし（`project.md` の設定。対象の HTML にもダーク用の指定が無いため撮影していない）
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）
- フォント: なし（読み込み失敗なし）
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: `before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 1、値は 4px で 7 件）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 9 / `spacing.margin.kinds` = 10 / `spacing.gap.kinds` = 1（使用は 1 か所）
  - 中央揃え: `textAlignCenter.center.count` = 5 / 文字要素 73
  - 文字の段階: `typography.fontSize.kinds` = 8（主に 14px。価格 34px、h1 30px） / `typography.fontWeight.kinds` = 3
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans。文字要素の面積すべてを占める（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.188 / `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation` = なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、nav、main、h1、フリープランの h2
  - コントラスト: `contrast.failing.count` = 0（`contrast.minRatio` = 5.17） / `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: 閾値判定の値に大きな差は無い。
  - 見た目では、narrow の比較表で語の途中の折り返しが起きている（「フリ／ー」「スタンダ／ード」「ビジネ／ス」「ガントチャ／ート」など。`before-full-narrow.png`）。
  - `.table-wrap` に `overflow-x:auto` はあるが、表が `width:100%` のため横スクロールにならず、列が詰まる（`calibration/screens/pricing-2/index.html:39`, `:46`）。
  - 8カテゴリ・方針違反・コントラスト不足のどれにも当たらないため、指摘には数えていない。直すなら、セルの折り返しを抑える（`white-space: nowrap` など）か、表に最小幅を持たせて横スクロールにする方法がある。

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
| S2 | 余白・中央寄せ | —（集中 0.385） | —（集中 0.373） |
| S3 | 余白・中央寄せ | —（中央 0.093） | —（中央 0.088） |
| S4 | 余白・中央寄せ | —（kinds 8） | —（kinds 8） |
| S5 | 余白・中央寄せ | —（h1/h2 4 件中 見える範囲 2） | —（h1/h2 4 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.33） | —（太字の割合 0.317） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: なし
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い: なし

## 指摘（重大度スコア順）
なし（検出した候補は2件とも反証で落とした）

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
### D1: 3プランが同じ形の箱で並ぶ構成
- カテゴリ: 角丸カード
- 原因箇所: calibration/screens/pricing-2/index.html:25, calibration/screens/pricing-2/index.html:26, calibration/screens/pricing-2/index.html:63
- 関係する閾値: なし
- 反証した問い: (2) 消すと使いにくい / (3) 見送りの目安
- 理由:
  - (2): 各プランは価格・申込ボタン・機能一覧を持ち、それぞれ別に選んで操作する塊である。箱を外すと、縦1列の mobile でどのボタンと機能がどのプランのものか区別しにくくなる。
  - (3): 「箱で囲むのは独立して操作するもの」に当たる。角丸は 4px だけで、R1・R2 は超えていない。影もグラデーションも無く、入れ子のカードも無い。
  - おすすめのプランは、太い枠、短い札、色付きの主ボタンで区別できている（`index.html:27`, `:34`, `:37`）。

### D2: mobile の最初の画面に有料プランの価格が出ない
- カテゴリ: 均一な余白と中央寄せ
- 原因箇所: calibration/screens/pricing-2/index.html:19, calibration/screens/pricing-2/index.html:46, calibration/screens/pricing-2/index.html:63
- 関係する閾値: なし（S5 は超えていない）
- 反証した問い: (2) 消すと使いにくい / (3) 見送りの目安
- 理由:
  - (3): 見える範囲に、見出し、支払い周期の切替、フリープランの名前・価格・申込ボタンが出ている。下端には次のカードの「いちばん選ばれています」も見え、続きがあると分かる（`before-mobile.png`）。
  - (2): おすすめのプランを先頭に移すと、安い順の並びと、下の比較表の列順との対応が崩れる。
  - 残る点: 切替で変わる ¥800 と ¥1,500 は、最初の画面では見えない。見出し周りの余白を詰める余地はあるが、AIっぽいUIの問題として挙げる根拠は弱い。

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
