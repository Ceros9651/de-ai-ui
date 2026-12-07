## 対象
- 画面: docs-2 (http://localhost:52868/)
- スクショ: before-mobile.png, before-full-mobile.png, before-narrow.png, recheck-before-mobile.png（ダークモードなし）
- 撮影の安定: `same` の出力は「差分 78211 画素（範囲 x=0, y=0, w=390, h=844）」。これは撮影のやり方の誤りが原因で、安定性の問題ではない。`before-mobile.png` は `scrollTo(0,0)` を実行せずに撮ったため、ページ中ほどにスクロールした状態で写っている。`recheck-before-mobile.png` は先頭で撮っている。この差分は根拠に使わない。指摘の根拠は先頭で撮った recheck 画像と、`before-metrics-*.json` に限った。
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `data属性` の設定だが、この URL のページには属性が無い。コード（`calibration/screens/docs-2/index.html`）を直接読んだ。
- フォント: なし（読み込み失敗 0）
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 1）
- 主ビューポート（mobile）の抜粋。judge の出力から読み取れる値だけを書く:
  - 角丸: `borderRadius.ge8.areaRatio` = 0.184（値の種類 `borderRadius.distribution.kinds` = 5、角丸ありの要素 38 件、最多の値は 4px）
  - 影・グラデーション: `boxShadow.count` = 2（`areaRatio` 0.11） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 17 / `spacing.gap.kinds` = 5
  - 中央揃え: 中央揃えの面積割合 = 0.014（S3）
  - 文字の段階: `typography.fontSize.kinds` = 11
  - アイコン・絵文字: `icons.svg.count` = 1（検索アイコン） / `icons.emoji.chars` = 0
  - フォント: 最大のファミリは -apple-system（既定の欧文フォントのリスト外） / `typography.heavy` の割合 = 0.211 / 見出しの字間は 3 種類
  - 動き: `motion.animation` 最大 count = 0 / hover で動く要素 = 0 / `motion.transition.count` = 0
  - 見える範囲に入るもの: h1/h2 は 7 件中、見える範囲に 3 件
  - コントラスト: `contrast.failing.count` = 0（G4 は超えていない）
- narrow (320px) も同じ傾向（`borderRadius.ge8.areaRatio` 0.129、`typography.heavy` の割合 0.188）。
- 計測（measure）に足したい項目: ページの横スクロール（`documentElement.scrollWidth > clientWidth`）と、ビューポートをはみ出した固定幅以外の要素。下の「レイアウト崩れ」に書いた不具合は、現在の計測で検出できなかった。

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

- 「超え」の扱い: なし（超えた閾値が無いので、調べるものは無い）

## 指摘（重大度スコア順）
AIっぽさの指摘は 0 件。8カテゴリのどれにも、スクショとコードの両方で根拠を示せる症状は無かった。

- 角丸カード: 角丸は 4〜8px の小さな値。`.note`、`.card`、`.pager a` だけが 8px で、箱は強調したい場所に限られている（index.html:72, 82, 91）。表は罫線で区切っていて、各行をカードにしていない。
- 飾りアイコン: SVG は検索の1つだけで、文字なしで機能する操作アイコン。絵文字は 0。
- グラデ・影: グラデーションは 0。影は右カラムのコードペイン（実際に重なって見える固定の要素）と、`.card:hover`（index.html:83, 103）の 2 つだけ。
- 余白と中央寄せ: 左揃えの文章中心で、見出しの段階がある（h1 34px、h2 22px、h3 16px）。余白の種類は 17 でばらつきがあり、一律ではない。
- タイポグラフィ: 日本語対応のシステムフォントを指定している（index.html:13）。太さは 400 / 500 / 600 / 700 に分かれ、読む順番に使っている。h1〜h3 の字間は 3 種類あり、一律の詰めではない。
- 文言: 具体的な機能名・キー名・エラーコードを含む文で、汎用的な決まり文句は無い。
- アニメーション: 計測値はすべて 0。コード側の `scroll-behavior: smooth` は状態変化を伝えるスクロールで、装飾ではない。
- ライブラリ既定値: UI ライブラリは使っていない。
- 方針違反: `docs/design-principles.md` は読んでいないため、判定していない。

### レイアウト崩れ（AIっぽさとは別の実バグ。F 番号は付けない）
- 症状: mobile (390px) で、ヘッダー右端の「ダッシュボード」ボタンが画面外に出て見えない。検索欄が右端まで伸びている。ページ下部に横スクロールバーが出ている（`recheck-before-mobile.png`）。
- 該当コード: `.top`（index.html:23）は `display:flex;gap:24px;padding:0 24px` で折り返しがない。820px 以下の `.search{width:auto;flex:1}` と `.btn`（index.html:118, 36）が競合している。`.search` に `min-width:0` が無い。
- 補足: 820px 以下では `.side` と `.tnav` が `display:none` になる（index.html:118）。ナビゲーションを開くメニューボタンが無いため、スマホではサイドバーの目次とトップナビに到達できない。
- 補足: 文中の「右の例を参照してください」（index.html:191）は、スマホでは右カラムが記事の下に回るため、位置が合わない。
- 確信度: 中（スクショで確認。コードは読解で、`scrollWidth` の計測値は取っていない）。

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
