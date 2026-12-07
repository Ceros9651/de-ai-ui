## 対象
- 画面: settings-2 (http://localhost:57781/)
- スクショ: before-mobile.png / before-full-mobile.png / before-narrow.png（recheck-before-mobile.png は2回撮りの確認用）
- 撮影の安定: 差分なし（mobile の2回撮り、`same` の出力）
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `grep`（この画面は属性を使わず、`calibration/screens/settings-2/index.html` を直接読んだ）
- フォント: 読み込み失敗なし
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 1）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 1、4px のみ、count 8）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 8 / `spacing.gap.kinds` = 2
  - 中央揃え: judge の S3 の値 0.074
  - 文字の段階: `typography.fontSize.kinds` = 6 / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: 最大は hiragino sans（`typography.fontFamily`、割合 0.338、既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.228 / `typography.headingLetterSpacing` の値の種類 = 2
  - 動き: `motion.animation` 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0
  - 見える範囲に入るもの: h1/h2 の2件とも見える範囲
  - コントラスト: `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 4.99、主ボタン） / `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: なし（narrow もほぼ同じ）

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0） | —（areaRatio 0） |
| R2 | 角丸カード | —（kinds 1, count 8, 最多 4） | —（kinds 1, count 8, 最多 4） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | 手前（padding.kinds 8, gap.kinds 2） | 手前（padding.kinds 8, gap.kinds 2） |
| S2 | 余白・中央寄せ | —（集中 0.351） | —（集中 0.349） |
| S3 | 余白・中央寄せ | —（中央 0.074） | —（中央 0.09） |
| S4 | 余白・中央寄せ | —（kinds 6） | —（kinds 6） |
| S5 | 余白・中央寄せ | —（h1/h2 2 件中 見える範囲 2） | —（h1/h2 2 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | 超え（太字の割合 0.675） | 超え（太字の割合 0.665） |
| Y3 | タイポグラフィ | —（見出しの字間 2 種類） | —（見出しの字間 2 種類） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: Y2（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - Y2: 見送り。理由は次のとおり。
    - 太字は 700 の見出し（h2「アカウント設定」、h3 の各セクション見出し）と、600 のフォームラベルだけ（`index.html:44, 49, 52`）。
    - 補足文（`.hint` と `.row small`）と入力値は 400 で、スクショでも「見出し > ラベル > 補足」の3段が読める。
    - `typography.fontWeight.kinds` = 3 で、`heavy.areaRatio` 自体は 0.228。比が 0.675 になるのは、分母の中央揃えの文字面積が小さい画面のため。
    - 見送りの目安「太字が見出しと結論の数字だけで、本文が細く段階が見える」に近い。ラベルの 600 は入力欄の識別のために必要な強調で、全要素が太字というわけではない。

## 指摘（重大度スコア順）
なし。検出基準の8カテゴリと方針違反のいずれにも、スクショとコードの両方で示せる兆候は見つからなかった。

確認した点は次のとおり。
- 区切り: セクションは上罫線（`index.html:45-48`）、通知の行は下罫線（`:66-75`）で区切っている。カードの入れ子や影は無い。
- 角丸: 4px のみ（`:58, :81`）。
- 色と見た目: アクセント色は主ボタンと focus 表示だけで、危険操作だけ `--danger`（`:87-88`）。アイコン・絵文字・グラデーション・アニメーションは無い。
- 余白と配置: 左揃えで、余白は段階がある（セクション 20/24px、項目 14px、見出しと補足 4px）。
- 文言: 各説明文が機能の中身を具体的に書いている（例: 「期限が明日のタスクをまとめて送ります」「削除すると、作成したタスクとプロジェクトはすべて失われ」）。
- コントラスト: 基準未満の文字は 0 件。
- 狭い幅: 320px でも、スクショでナビは折り返して収まり、はみ出しは見えない。

## 落とした指摘（反証に耐えなかったもの）
なし（反証にかけた指摘が無い。Y2 は指摘にせず見送りとした）

## 落とした案（注入で崩れたため提案しないもの）
なし

## 新規参考（Web検索で補ったもの）
なし
