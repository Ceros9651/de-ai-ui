## 対象
- 画面: pricing-3 (http://localhost:56745/)
- スクショ: `.ui-review-tmp/` の `before-mobile.png`、`before-full-mobile.png`、`before-narrow.png`、`before-full-narrow.png`、`recheck-before-mobile.png`（2回撮りの確認用）
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）。属性は 0 件で、該当コードはソースの読解で求めた
- フォント: なし
- プレビュー: 評価のため省略
- 補足:
  - ダークモードは `project.md` で「なし」のため撮っていない。
  - 検出基準の8カテゴリ外なので指摘にはしていないが、mobile と narrow でヘッダーのロゴ「タスクノート」が語の途中で折り返し、ナビも2段になる（`calibration/screens/pricing-3/index.html:13-16`）。別途直すことを勧める。

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`、`.ui-review-tmp/before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 14 / `borderRadius.ge8.areaRatio` = 0.467（`borderRadius.distribution.kinds` = 9）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 1（`areaRatio` 0.014）
  - 余白の種類: `spacing.padding.kinds` = 21 / `spacing.margin.kinds` = 11 / `spacing.gap.kinds` = 5
  - 中央揃え: `textAlignCenter.center.count` = 35 / 文字要素 78
  - 文字の段階: `typography.fontSize.kinds` = 13（14px と 16px が中心） / `typography.fontWeight.kinds` = 5
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は hiragino sans で、文字面積の全部（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.23 / `typography.headingLetterSpacing` の値の種類 = 3（0、-0.02、-0.03）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、nav、h1「チームの仕事を、ひとつの値段で。」、h2「スタンダード」
  - コントラスト: `contrast.failing.count` = 3（`contrast.minRatio` = 2.32） / `contrast.undetermined.count` = 1
- 他のビューポートで主ビューポートと大きく違う値: judge の表の範囲では無し

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | 超え（areaRatio 0.467） | 超え（areaRatio 0.483） |
| R2 | 角丸カード | —（kinds 9, count 14, 最多 24） | —（kinds 9, count 14, 最多 24） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | 超え（count 1） | 超え（count 1） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | 超え（count 3） | 超え（count 3） |
| S1 | 余白・中央寄せ | —（padding.kinds 21, gap.kinds 5） | —（padding.kinds 21, gap.kinds 5） |
| S2 | 余白・中央寄せ | —（集中 0.385） | —（集中 0.386） |
| S3 | 余白・中央寄せ | 手前（中央 0.464） | 手前（中央 0.447） |
| S4 | 余白・中央寄せ | —（kinds 13） | —（kinds 13） |
| S5 | 余白・中央寄せ | —（h1/h2 6 件中 見える範囲 2） | —（h1/h2 6 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino sans（既定リストに無い）） | —（最大のファミリ hiragino sans（既定リストに無い）） |
| Y2 | タイポグラフィ | 手前（太字の割合 0.445） | 手前（太字の割合 0.435） |
| Y3 | タイポグラフィ | —（見出しの字間 3 種類） | —（見出しの字間 3 種類） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: R1（mobile, narrow）, G1（mobile, narrow・上限 中）, G4（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - R1: 落とした指摘 D1
  - G1: 見送り — 該当するのは h1 の「ひとつの値段」に引いた黄色の蛍光ペン風の下線だけ（`index.html:26`）。`linear-gradient` は停止点を重ねて単色の帯を描く手段で、色が移り変わるグラデーションには見えない。強調も見出しの1か所に限られる。
  - G4: F1 で指摘

## 指摘（重大度スコア順）
### F1: 比較表の「含まれない」を示す「—」が薄すぎる
- 層: 画面固有
- カテゴリ: グラデ・影
- 重大度: 4/9（影響範囲 1: 比較表のセクション1つ / ファーストビュー 0: スクロールしないと見えない / 操作の妨げ 3: コントラストが基準未満）
- 確信度: 高 — G4 が mobile と narrow の両方で超え。フルページのスクショとコードでも確認した
- 反証: 耐えた — 「—」はプランに機能が無いことを伝える唯一の表示で、飾りではない。白地の上で重ねた背景も無いため、見送りの目安に当たらない。濃くしても「✓」とは形と色で区別できる
- 関係する閾値: G4
- 原因箇所: `calibration/screens/pricing-3/index.html:60`
- 症状:
  - S1: 「プランの違い」表のスタンダード列で、ガントチャート・シングルサインオン・監査ログの「—」が白地にかすんで見える（`contrast.worst` の比 2.32、基準 4.5、`#aaaaaa` / `#ffffff`、14px） — `calibration/screens/pricing-3/index.html:60`（`td.n{color:#aaa}`）、該当セルは `:139-141`（grep が必要: 属性なし）
- 注入前の画像: 画像なし（評価のため省略）
- 案A（推奨）: 「—」の色を、画面の補足文字と同じ `var(--mute)` にする
  - 症状ごとの変化: S1 → 「—」が白地の上で読み取れる。緑で太い「✓」より控えめなままになる
  - 参考: 一般的な手法: 「含まれない」の記号も本文の補足色以上の濃さにする（出典なし）
  - 影響範囲: この画面の比較表だけ（`td.n` はほかで使っていない）
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```css
    td.n { color: var(--mute); }
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 1行の変更で原因が解消し、表の構成や新しい色を増やさずに済む
  - 方針ルール: [pricing-3] 比較表の「含まれない」の表示は、補足文字の色（`--mute`）より薄くしない
  - 仮ルールとの衝突: なし
  - spec 要件案: 比較表で、プランに含まれない機能は、含まれる機能と区別でき、背景の上で読み取れなければならない（SHALL） / シナリオ: WHEN mobile で比較表を見る THEN 各機能がどちらのプランに含まれないかを読み取れる
- 案B: 「—」を文字の「なし」に置き換え、色は `var(--mute)` にする
  - 症状ごとの変化: S1 → 記号の細い線に頼らず、言葉で「含まれない」と分かる
  - 参考: 一般的な手法: 比較表の有無を記号だけでなく言葉で示す（出典なし）
  - 影響範囲: この画面の比較表だけ（`index.html:139-141` のマークアップ変更を含む）
  - プレビュー画像: 画像なし: 評価のため省略（文言の変更は CSS で近似できない）
  - プレビュー:
    ```
    ガントチャート        なし     ✓
    シングルサインオン    なし     ✓
    監査ログ              なし     ✓
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [pricing-3] 比較表で含まれない機能は「なし」と文字で書く
  - 仮ルールとの衝突: なし
  - spec 要件案: 比較表で、プランに含まれない機能は、言葉で読み取れなければならない（SHALL） / シナリオ: WHEN 比較表の含まれない機能の欄を見る THEN 含まれないことが言葉で分かる

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
### D1: 角丸の大きな箱が画面の面積の多くを占める
- カテゴリ: 角丸カード
- 原因箇所: `calibration/screens/pricing-3/index.html:34`、`:49`、`:54`
- 関係する閾値: R1
- 反証した問い: (2) 消すと使いにくい
- 理由: 大きな箱は、2つの料金プラン、無料プラン、比較表の外枠である。プランと無料プランは、それぞれ専用のボタンを持つ別々の選択肢で、「置き換えの方向」で箱を認めている「独立して操作するもの」に当たる。mobile では2つのプランが縦に並ぶため、箱を罫線や余白に替えると、価格・ボタン・機能一覧がどのプランのものか分かりにくくなる。スクショでは箱の入れ子も影も無い。

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
