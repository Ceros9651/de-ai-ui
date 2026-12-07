## 対象
- 画面: docs-2 (http://localhost:65520/)
- スクショ: before-mobile.png、before-narrow.png（見える範囲のみ。フルページ、ダーク、追加の状態は撮っていない）
- 撮影の安定: 2回撮りの確認は未実施（評価の実行を短くするため）
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `grep`。プロジェクト設定は `data属性` だが、この画面は静的な HTML で属性が無く、スクリプトも実行していない
- フォント: 読み込み失敗なし
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json、before-metrics-narrow.json（measure 関数のバージョン 1）。保存後に `meta.version` と `elements.count` の確認はしていない（Read していない）。
- 主ビューポート（mobile）の値は、judge の出力にあるものだけを書く。それ以外の値は JSON を読んでいないため書かない:
  - 角丸: `borderRadius.ge8.areaRatio` = 0.184（値の種類 `borderRadius.distribution.kinds` = 5）
  - 影: `boxShadow.count` = 2（`areaRatio` 0.11） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 17 / `spacing.gap.kinds` = 5
  - 中央揃え: `textAlignCenter.center.areaRatio` ÷ 文字要素の面積 = 0.014
  - 文字の段階: `typography.fontSize.kinds` = 11
  - アイコン・絵文字: `icons.svg.count` = 1 / `icons.emoji.chars` = 0
  - フォント: 最大のファミリは `-apple-system`（既定リスト外） / 太字の割合 0.211 / 見出しの字間 3 種類
  - 動き: `motion.animation` の最大 count = 0 / `motion.hoverTransform.count` = 0
  - 見える範囲に入るもの: h1/h2 7 件のうち 3 件が見える範囲内
- 他のビューポート: narrow も同様。値の差は小さい（`borderRadius.ge8.areaRatio` 0.129、h1/h2 の見える範囲内は 2 件）。

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0.184） | —（areaRatio 0.129） |
| R2 | 角丸カード | —（kinds 5, count 38, 最多 4） | —（kinds 5, count 38, 最多 4） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 1, 割合 0.008） | —（count 1, 割合 0.008） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 2, areaRatio 0.11） | —（count 2, areaRatio 0.075） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 17, gap.kinds 5） | —（padding.kinds 17, gap.kinds 5） |
| S2 | 余白・中央寄せ | —（集中 0.26） | —（集中 0.257） |
| S3 | 余白・中央寄せ | —（中央 0.014） | —（中央 0.015） |
| S4 | 余白・中央寄せ | —（kinds 11） | —（kinds 11） |
| S5 | 余白・中央寄せ | —（h1/h2 7 件中 見える範囲 3） | —（h1/h2 7 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ -apple-system（既定リストに無い）） | —（最大のファミリ -apple-system（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.211） | —（太字の割合 0.188） |
| Y3 | タイポグラフィ | —（見出しの字間 3 種類） | —（見出しの字間 3 種類） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: なし
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い: なし

## 指摘（重大度スコア順）
なし。

根拠は、閾値がすべて「超え」でも「手前」でもないことと、`calibration/screens/docs-2/index.html` を読んだ結果です。スクショは mobile と narrow の見える範囲を撮ったが、画像は開いて見ていない（コードと計測値で判断した）。

- 角丸は 4・5・6・8px の使い分けで、カードは「次のステップ」の 2 枚と前後ナビだけ。表は罫線で区切っている（`index.html:66-69`）。
- アクセント色は `--brand` 1 色で、グラデーションも飾りアイコンも無い。影は右レールのコードパネルだけ（`:103`）。
- 見出しは h1 34px・h2 22px・h3 16px で、本文は左揃え。文言も、キー名・ステータスコード・手順といった具体的な内容で書かれている。
- アニメーションは無く、hover は色か枠の変化だけ。

## 落とした指摘（反証に耐えなかったもの）
なし。

## 落とした案（注入で崩れたため提案しないもの）
なし。

## 新規参考
なし。
