## 対象
- 画面: settings-2 (http://localhost:50881/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `recheck-before-mobile.png`
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）
- フォント: なし
- プレビュー: 評価のため省略
- ダークモード: なし（撮影対象外）

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 1、4px が8件）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 8 / `spacing.margin.kinds` = 6 / `spacing.gap.kinds` = 2
  - 中央揃え: `textAlignCenter.center.count` = 3 / 文字要素 28
  - 文字の段階: `typography.fontSize.kinds` = 6（12, 13, 14, 15, 16, 22） / `typography.fontWeight.kinds` = 3（400, 600, 700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans で、文字要素の面積に対する割合 = 1.0（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.221 / `typography.headingLetterSpacing` の値の種類 = 2（0, 0.04）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: nav、h1「設定」、main、h2「アカウント設定」、h3「プロフィール」、h3「通知」
  - コントラスト: `contrast.failing.count` = 0（`contrast.minRatio` = 4.99） / `contrast.undetermined.count` = 0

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
| S3 | 余白・中央寄せ | —（中央 0.076） | —（中央 0.09） |
| S4 | 余白・中央寄せ | —（kinds 6） | —（kinds 6） |
| S5 | 余白・中央寄せ | —（h1/h2 2 件中 見える範囲 2） | —（h1/h2 2 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | 超え（太字の割合 0.674） | 超え（太字の割合 0.665） |
| Y3 | タイポグラフィ | —（見出しの字間 2 種類） | —（見出しの字間 2 種類） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: Y2（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - Y2: F1 で指摘

## 指摘（重大度スコア順）
### F1: 通知の説明文がラベルの太字を引き継ぎ、項目名と同じ太さになっている
- 層: 画面固有
- カテゴリ: タイポグラフィ
- 重大度: 3/9（影響範囲 1: 通知セクションの3行 / ファーストビュー 1: mobile では通知の行が画面下部に見える / 操作の妨げ 1: 項目名と説明の読む順番が大きさと色だけに頼っている）
- 確信度: 高 — Y2 が mobile・narrow の両方で超え。説明の `small` は `contrast.worst` で `fontWeight` 600。スクショとコードでも確認した
- 反証: 耐えた — 補足説明まで太字なのは指定の意図ではなく継承の結果で、細くしても項目名とチェック欄は見つけやすいまま。入力欄のラベルと見出しの太字は読む区切りとして妥当なので、指摘の症状に含めない
- 関係する閾値: Y2
- 原因箇所: `calibration/screens/settings-2/index.html:52`（`label` 全体に `font-weight: 600`）, `calibration/screens/settings-2/index.html:76`（`.row small` が太さを指定していない）
- 症状:
  - S1: 通知の3行で、説明文（「期限が明日のタスクをまとめて送ります」など）が項目名と同じ太字になり、行全体が太い塊に見える — `calibration/screens/settings-2/index.html:139`, `:143`, `:147`（grep。`grep が必要` の理由: 属性なし）
- 注入前の画像: なし（評価のため省略）
- 案A（推奨）: 説明文だけを通常の太さにする
  - 症状ごとの変化: S1 → 項目名は太字、説明は細字の灰色になり、2段の主従が付く
  - 参考: 一般的な手法: 設定項目は名前を強く、補足を弱く組む（出典なし）
  - 影響範囲: この画面の `.row small` だけ（通知の3行）
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```css
    /* セレクタ: section#notify .row small */
    .row small { font-weight: 400; }
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 1か所の指定で原因の継承を断てる。項目名の見つけやすさは変わらない
  - 方針ルール: [settings-2] 設定項目の補足説明は、項目名より弱い太さにする
  - 仮ルールとの衝突: なし
  - spec 要件案: 通知の各項目は、項目名と補足説明の主従が読み取れなければならない（SHALL） / シナリオ: WHEN 利用者が通知の設定を見る THEN 各項目で項目名が主、説明が補足だと区別できる
- 案B: 通知の行は項目名も通常の太さにし、大きさと色で主従を付ける
  - 症状ごとの変化: S1 → 行全体の太字が無くなり、項目名は大きく濃い文字、説明は小さい灰色になる
  - 参考: 一般的な手法: 一覧形式の設定は太字を使わず、大きさと色で2段にする（出典なし）
  - 影響範囲: この画面の通知の3行。入力欄のラベル（`label` の共通指定）は変えない
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```css
    /* セレクタ: section#notify .row label */
    .row label { font-weight: 400; font-size: 14px; }
    .row small { font-size: 12px; }
    ```
  - 崩れ判定: 評価のため省略
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [settings-2] 設定の一覧行は、太字ではなく大きさと色で項目名と説明を分ける
  - 仮ルールとの衝突: なし
  - spec 要件案: 通知の各項目は、項目名と補足説明の主従が読み取れなければならない（SHALL） / シナリオ: WHEN 利用者が通知の設定を見る THEN 各項目で項目名が主、説明が補足だと区別できる

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
