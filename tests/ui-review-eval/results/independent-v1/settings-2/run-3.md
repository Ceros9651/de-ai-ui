## 対象
- 画面: settings-2 (http://localhost:50881/)
- スクショ: `.ui-review-tmp/` の `before-mobile.png`、`before-full-mobile.png`、`before-narrow.png`、`before-full-narrow.png`、`recheck-before-mobile.png`（2回撮りの確認用）
- 撮影の安定: 差分 4 画素（範囲 x=20, y=548, w=101, h=2）。「変更を保存」ボタンの下端あたりで、この範囲は根拠にしていない
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）
- フォント: なし
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: `before-metrics-mobile.json`、`before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 1、値は 4px）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 8 / `spacing.margin.kinds` = 6 / `spacing.gap.kinds` = 2
  - 中央揃え: `textAlignCenter.center.count` = 3 / 文字要素 28
  - 文字の段階: `typography.fontSize.kinds` = 6（12・13・14・15・16・22） / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans、`areaRatio` = 0.328（文字要素の全部。既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.221 / `typography.headingLetterSpacing` の値の種類 = 2（0、0.04）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: nav、h1「設定」、main、h2「アカウント設定」、h3「プロフィール」、h3「通知」
  - コントラスト: `contrast.failing.count` = 0（`contrast.minRatio` = 4.99） / `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: なし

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
### F1: 通知の補足説明がラベルの太字を引き継いでいる
- 層: 画面固有
- カテゴリ: タイポグラフィ
- 重大度: 3/9（影響範囲 1: 通知セクションの3行 / ファーストビュー 1: mobile の見える範囲の下部に出る / 操作の妨げ 1: 項目名と補足の読む順番が分かりにくい）
- 確信度: 高 — Y2 が mobile・narrow の両方で超え。スクショと、`contrast.worst` の `small` の `fontWeight` = "600"、コードで確認した
- 反証: 耐えた — 補足説明まで太字なのは指定の継承によるもので、細くしても項目名とチェックボックスは見つけやすいまま。フォームの入力ラベルと見出しの太字は段階を示しているので、症状から外した
- 関係する閾値: Y2
- 原因箇所: `calibration/screens/settings-2/index.html:52`（`label { font-weight: 600 }`）、`calibration/screens/settings-2/index.html:76`（`.row small` が太さを戻していない）
- 症状:
  - S1: 通知の3行で、補足説明（例:「期限が明日のタスクをまとめて送ります」）が項目名と同じ太さになり、違いが大きさと色だけになっている — `calibration/screens/settings-2/index.html:139`、`:143`、`:147`（grep。属性なし）
- 注入前の画像: なし（評価のため省略）
- 案A（推奨）: 補足説明だけを太さ 400 にし、項目名は 600 のままにする
  - 症状ごとの変化: S1 → 項目名が先に読め、補足は従の情報として見分けられる
  - 参考: 一般的な手法: 設定項目は項目名を強く、説明を通常の太さにする（出典なし）
  - 影響範囲: この画面の `.row small` だけ
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```
    .row small { font-weight: 400; }

    期限の前日にメールで知らせる        [✓]   ← 600
    期限が明日のタスクをまとめて送ります        ← 400・薄い色
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 原因の継承だけを直せて、項目の見つけやすさは変わらない
  - 方針ルール: [settings-2] 設定項目の補足説明は太さ 400 にし、項目名より弱くする
  - 仮ルールとの衝突: なし
  - spec 要件案: 通知の各項目は、項目名と補足説明を区別して読み取れなければならない（SHALL） / シナリオ: WHEN 利用者が通知の一覧を見る THEN 各項目で項目名が主、補足説明が従の情報として見分けられる
- 案B: 通知の行はラベル全体を 400 にし、項目名と補足は大きさと色で区別する
  - 症状ごとの変化: S1 → 行全体が軽くなり、項目名は大きさと濃さで先に読める
  - 参考: 一般的な手法: 繰り返す行は通常の太さにし、太字は見出しに残す（出典なし）
  - 影響範囲: この画面の通知の行だけ。入力欄のラベルは変わらない
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```
    .row label { font-weight: 400; font-size: 14px; }

    期限の前日にメールで知らせる        [✓]   ← 14px・濃い色
    期限が明日のタスクをまとめて送ります        ← 12px・薄い色
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [settings-2] 繰り返す設定行は太字にせず、大きさと色で項目名と補足を区別する
  - 仮ルールとの衝突: なし
  - spec 要件案: 通知の各項目は、項目名と補足説明を区別して読み取れなければならない（SHALL） / シナリオ: WHEN 利用者が通知の一覧を見る THEN 各項目で項目名と補足説明が見分けられる

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
### D1: チェックボックスがブラウザ既定の青のまま
- カテゴリ: ライブラリ既定値
- 原因箇所: `calibration/screens/settings-2/index.html:140`、`:144`、`:148`（`accent-color` の指定が無い）
- 関係する閾値: なし
- 反証した問い: (3) 見送りの目安
- 理由: 「既定のままなのが一部の部品だけで、目立つ場所（主ボタン、見出し、主色）は変えているとき」に当たる。スクショでは主ボタンと配色は独自の値で、既定の見た目はチェックボックスだけ。チェックの状態もはっきり読める

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
