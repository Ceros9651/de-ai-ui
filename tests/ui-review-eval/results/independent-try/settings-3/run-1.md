## 対象
- 画面: settings-3（アカウント設定 – タスクノート） (http://localhost:51072/)
- スクショ: before-mobile.png, before-full-mobile.png, before-narrow.png（ダークモードなし。主ビューポートの2回撮りと狭い幅のフルページは撮っていない）
- 撮影の安定: 未確認（主ビューポートの2回撮りは行わず、`same` も実行していない）
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `grep`（calibration の静的ページ。属性の確認はしていない）
- フォント: なし（`fonts.failed` = 0）
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 1）
- 主ビューポート（mobile）の抜粋。judge の出力から読み取れた値だけを書く（それ以外は未確認）:
  - 角丸: `borderRadius.ge8.areaRatio` = 0（角丸は使っていない。`kinds` 0）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 12 / `spacing.gap.kinds` = 4（`spacing.margin.kinds` は未確認）
  - 中央揃え: 中央の割合 0.049
  - 文字の段階: `typography.fontSize.kinds` = 5
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: 最大のファミリは arial（既定リスト内: いいえ）/ 太字の割合 0.355 / 見出しの字間 0
  - 動き: `motion.animation` の最大 count = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0
  - 見える範囲に入るもの: h1/h2 6 件中 2 件
  - コントラスト: `contrast.failing.count` = 0
- 他のビューポート（narrow）は、judge の値が mobile とほぼ同じ。
- 計測（measure）に足したい項目: なし

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0） | —（areaRatio 0） |
| R2 | 角丸カード | —（kinds 0, count 0, 最多 なし） | —（kinds 0, count 0, 最多 なし） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 12, gap.kinds 4） | —（padding.kinds 12, gap.kinds 4） |
| S2 | 余白・中央寄せ | —（集中 0.243） | —（集中 0.244） |
| S3 | 余白・中央寄せ | —（中央 0.049） | —（中央 0.057） |
| S4 | 余白・中央寄せ | —（kinds 5） | —（kinds 5） |
| S5 | 余白・中央寄せ | —（h1/h2 6 件中 見える範囲 2） | —（h1/h2 6 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ arial（既定リストに無い）） | —（最大のファミリ arial（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.355） | —（太字の割合 0.341） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: なし
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い: なし

## 指摘（重大度スコア順）
なし。

8カテゴリを確かめた結果は次のとおり。`docs/design-principles.md` と `.ui-review/references.md` は読んでいないので、方針違反は確認できていない。

- **角丸カード**: 角丸は使っておらず、情報は罫線と余白で区切っている。箱で囲んでいるのはエラーの要約と完了バナーだけで、独立して注意を引くべき塊に当たる。
- **飾りアイコン**: SVG も絵文字も使っていない。戻る矢印（CSS の `::before`）と警告の「!」だけで、どちらも機能している。
- **グラデ・影**: グラデーションとぼかしのある影は無い。`.btn` の `box-shadow:0 2px 0` は、ボタンの縁として使う、ぼかし半径 0 の影。色は緑・赤・青を、完了・警告・リンクに使い分けている。
- **均一な余白と中央寄せ**: 左揃えで、余白は 12 段階ある。h1 が最大の文字で、「プロフィール」などのセクション見出しが次にくる。
- **タイポグラフィ**: Arial と日本語フォントの指定。字間は既定のまま。太字は見出しとラベルが中心で、本文は 400。
- **文言**: 具体的な機能名と次の操作を含む文で、定型の言い回しは無い。
- **アニメーション**: `animation` も `transition` も無い。
- **ライブラリ既定値**: ライブラリは使っていない（素の HTML と CSS）。
- **コントラスト**: 基準未満の文字は無い（`contrast.failing.count` = 0）。

気になる点が1つある（AIっぽさではなく、レイアウトの問題。F 番号は付けない）。mobile（390px）のヘッダーで、`header nav a{margin-left:20px}`（calibration/screens/settings-3/index.html:22）の影響で、ナビが折り返して「ログアウト」が「ログ／アウト」に分断されている（before-mobile.png）。直すなら `white-space:nowrap` を付けるか、`.wrap` の `gap` で間隔を取る。

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
