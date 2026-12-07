## 対象
- 画面: pricing-3 (http://localhost:56745/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `recheck-before-mobile.png`（2回撮りの確認用）
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）
- フォント: なし
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 14 / `borderRadius.ge8.areaRatio` = 0.497（`borderRadius.distribution.kinds` = 9）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 1（`areaRatio` 0.014）
  - 余白の種類: `spacing.padding.kinds` = 20 / `spacing.margin.kinds` = 10 / `spacing.gap.kinds` = 5
  - 中央揃え: `textAlignCenter.center.count` = 30 / 文字要素 73
  - 文字の段階: `typography.fontSize.kinds` = 13（主な値 14・16・17・36） / `typography.fontWeight.kinds` = 5
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans、`areaRatio` = 0.494（文字要素の全面積。既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.242 / `typography.headingLetterSpacing` の値の種類 = 3（0, -0.02, -0.03）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、nav、h1「チームの仕事を、ひとつの値段で。」、h2「スタンダード」
  - コントラスト: `contrast.failing.count` = 3（`contrast.minRatio` = 2.32） / `contrast.undetermined.count` = 1
- 他のビューポートで主ビューポートと大きく違う値: なし
- 参考（検出カテゴリ外なので指摘にしていないもの）: mobile と narrow で、ヘッダーのロゴ名「タスクノート」が語の途中で折り返している（`calibration/screens/pricing-3/index.html:14`, `:80`）

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | 超え（areaRatio 0.497） | 超え（areaRatio 0.505） |
| R2 | 角丸カード | —（kinds 9, count 14, 最多 24） | —（kinds 9, count 14, 最多 24） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | 超え（count 1） | 超え（count 1） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | 超え（count 3） | 超え（count 3） |
| S1 | 余白・中央寄せ | —（padding.kinds 20, gap.kinds 5） | —（padding.kinds 21, gap.kinds 5） |
| S2 | 余白・中央寄せ | —（集中 0.385） | —（集中 0.386） |
| S3 | 余白・中央寄せ | 手前（中央 0.413） | 手前（中央 0.437） |
| S4 | 余白・中央寄せ | —（kinds 13） | —（kinds 13） |
| S5 | 余白・中央寄せ | —（h1/h2 6 件中 見える範囲 2） | —（h1/h2 6 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | 手前（太字の割合 0.49） | 手前（太字の割合 0.448） |
| Y3 | タイポグラフィ | —（見出しの字間 3 種類） | —（見出しの字間 3 種類） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: R1（mobile, narrow）, G1（mobile, narrow・上限 中）, G4（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - R1: 落とした指摘 D1
  - G1: 見送り — 該当するのは h1 の「ひとつの値段」に引いた蛍光ペン風の下線だけ（`index.html:26`）。透明と黄1色を 60% で切り替える線の描き方で、色が移り変わるグラデーションではない。強調も見出しの1か所に限られる。
  - G4: F1 で指摘

## 指摘（重大度スコア順）
### F1: 比較表の「含まれない」を示す「—」が薄すぎる
- 層: 画面固有
- カテゴリ: コントラスト
- 重大度: 4/9（影響範囲 1: 比較表のセクションだけ / ファーストビュー 0: 表はスクロールしないと見えない / 操作の妨げ 3: プラン差を示す記号が基準未満のコントラスト）
- 確信度: 高 — G4 が mobile・narrow の両方で超え。全体画像で「—」がかすれて見え、コードでも `#aaa` の直書きを確認した。
- 反証: 耐えた — 「—」はスタンダードにその機能が無いことを伝える情報で、飾りではない。濃くしても「✓」とは形で区別できる。重ねた背景は無く、白地に `#aaa` がそのまま出ている。
- 関係する閾値: G4
- 原因箇所: `calibration/screens/pricing-3/index.html:60`
- 症状:
  - S1: 表の「ガントチャート」「シングルサインオン」「監査ログ」の行で、スタンダード列の「—」が白地に薄い灰色で見えにくい（`contrast.worst` の `ratio` 2.32、基準 4.5、14px） — `calibration/screens/pricing-3/index.html:60`, `:139`-`:141`（grep。ページに属性が無いため）
- 注入前の画像: なし（評価のため省略）
- 案A（推奨）: 「—」の色を、画面の補足文字の色 `--mute` にする
  - 症状ごとの変化: S1 → 「—」が白地で読み取れる濃さになる。「✓」の緑とは色と形で区別できる。
  - 参考: 一般的な手法: 「含まれない」の記号も、本文の補足文字と同じ読める濃さにする（出典なし）
  - 影響範囲: この画面の比較表だけ（`td.n`）
  - プレビュー画像: 画像なし: 評価のため省略
  - 当てる CSS（セレクタ `table td.n`）:
    ```css
    td.n{color:var(--mute)}
    ```
  - プレビュー:
    ```
    ガントチャート      —（濃い灰）   ✓
    監査ログ            —（濃い灰）   ✓
    ```
  - 衝突しうる案: F1 案B（同じセルへの択一）
  - 前提になる案: なし
  - 推奨理由: 色の指定1行で直り、既にある色を使うので配色が増えない。表の幅や行の高さも変わらない。
  - 方針ルール: [pricing-3] 比較表の「含まれない」を示す記号は、補足文字の色 `--mute` で表示する（`project.md` の画面一覧に pricing-3 は無い）
  - 仮ルールとの衝突: なし
  - spec 要件案: 比較表は、各プランに含まれない機能を読み取れる形で示さなければならない（SHALL） / シナリオ: WHEN 利用者が mobile で比較表を見る THEN スタンダードに含まれない機能が、含まれる機能と区別して読み取れる
- 案B: 「—」を「なし」の文字に置き換える
  - 症状ごとの変化: S1 → 記号の意味を推測せずに「なし」と読める。
  - 参考: 一般的な手法: 比較表の有無を記号だけでなく言葉で示す（出典なし）
  - 影響範囲: この画面の比較表だけ。実装では `index.html:139`-`:141` の文字も書き換える。
  - プレビュー画像: 画像なし: 評価のため省略
  - 当てる CSS（近似。セレクタ `table td.n`）:
    ```css
    td.n{font-size:0}
    td.n::after{content:"なし";font-size:14px;color:var(--mute)}
    ```
  - プレビュー:
    ```
    ガントチャート      なし   ✓
    監査ログ            なし   ✓
    ```
  - 衝突しうる案: F1 案A（同じセルへの択一）
  - 前提になる案: なし
  - 方針ルール: [pricing-3] 比較表の「含まれない」は「なし」と文字で書き、補足文字の色で表示する
  - 仮ルールとの衝突: なし
  - spec 要件案: 比較表は、各プランに含まれない機能を言葉で読み取れるようにしなければならない（SHALL） / シナリオ: WHEN 利用者がスタンダード列の監査ログの欄を見る THEN 含まれないことが言葉で分かる

## 落とした指摘（反証に耐えなかったもの）
### D1: 大きな角丸の箱がページの約半分を占める
- カテゴリ: 角丸カード
- 原因箇所: `calibration/screens/pricing-3/index.html:34`, `:49`, `:54`
- 関係する閾値: R1
- 反証した問い: (2) 消すと使いにくい
- 理由: 面積の大半は半径 24px の3つの箱（2つのプランカードと無料プランの帯、`borderRadius.distribution.values.24.areaRatio` = 0.355）と、比較表の外枠（半径 20px、0.086）。プランと無料プランは、それぞれ自分の価格や条件と申込ボタンを持つ、独立して選ぶ単位である。囲みを外すと、縦に積まれる mobile では、どの価格・ボタン・機能一覧がどのプランのものかの境目が分かりにくくなる。箱の入れ子は無く、表の中は罫線で行を区切っている。

## 落とした案（注入で崩れたため提案しないもの）
なし（プレビュー撮影は評価のため省略）

## 新規参考（Web検索で補ったもの）
なし
