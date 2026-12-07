## 対象
- 画面: settings-3 (http://localhost:51854/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `recheck-before-mobile.png`
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）。grep 扱いの症状は3件で、位置は主なファイルを読んで特定
- フォント: なし
- プレビュー: 評価のため省略
- 検出基準の8カテゴリ外のため指摘にしていないが、気づいた点:
  - ヘッダーのナビが語の途中で折り返す（mobile は「ログ／アウト」、narrow は「アカウン／ト」。`calibration/screens/settings-3/index.html:20-22,109`）
  - プロフィールは同じ4項目を一覧と入力欄の2回表示している（同 144-174行）

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 0）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 12 / `spacing.margin.kinds` = 7 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 5 / 文字要素 72
  - 文字の段階: `typography.fontSize.kinds` = 5（16px が60件、ほかに 14 / 19 / 24 / 32） / `typography.fontWeight.kinds` = 2
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は arial で、文字要素の面積のすべて（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.165 / `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、ヘッダーの nav、main、h1「アカウント設定」、設定の項目の nav、h2「プロフィール」
  - コントラスト: `contrast.failing.count` = 0（`contrast.minRatio` = 4.62） / `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: なし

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
| S2 | 余白・中央寄せ | —（集中 0.243） | —（集中 0.245） |
| S3 | 余白・中央寄せ | —（中央 0.047） | —（中央 0.056） |
| S4 | 余白・中央寄せ | —（kinds 5） | —（kinds 5） |
| S5 | 余白・中央寄せ | —（h1/h2 6 件中 見える範囲 2） | —（h1/h2 6 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ arial（既定リストに無い）） | —（最大のファミリ arial（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.355） | —（太字の割合 0.355） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: なし
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い: なし

## 指摘（重大度スコア順）
### F1: スマホ幅で補足説明がラベルより大きいまま残る
- 層: 共通部品
- カテゴリ: タイポグラフィ
- 重大度: 3/9
  - 影響範囲 2: 同じ `.hint` の症状がプロフィール、通知、パスワードで繰り返し出る
  - ファーストビュー 0: どれもスクロールしないと見えない
  - 操作の妨げ 1: 項目名より補足が先に目に入り、読む順番が分かりにくい
- 確信度: 中。計測で測れない兆候を、フルページのスクショとコードで確認した（S1・S2 はスクショ、S3 は閉じた `details` 内のためコードのみ）
- 反証: 耐えた。補足は従の情報で、本文の大きさにそろえても読め、項目名との主従がはっきりする。見送りの目安に当たるものは無い。
- 関係する閾値: なし（計測で測れない兆候）
- 原因箇所: `calibration/screens/settings-3/index.html:51`（`.hint` が `font-size:19px` 固定）、`:100`（640px 以下で本文を 16px に下げるが `.hint` は追従しない）
- 症状:
  - S1: 「確認メールをこのアドレスに送ります。」が、直上のラベル「メールアドレス」や入力値より大きい（`before-full-mobile.png`）。`calibration/screens/settings-3/index.html:159`（grep が必要: 属性なし）
  - S2: 「受け取りたいものをすべて選んでください。」が2行に折り返し、見出し「メールで受け取る通知」や選択肢より大きい。同じ画面の項目内の補足「自分宛てのコメントが…」は小さく、補足の大きさが2通りある（`before-full-mobile.png`）。`index.html:182`、`:72`（grep が必要: 属性なし）
  - S3: パスワードの補足「12文字以上にしてください。」も同じクラスで、開くと同じ大きさになる（初期状態では閉じていてスクショには無い）。`index.html:208`（grep が必要: 属性なし）。この症状はコードのみの根拠なので、指摘の根拠は S1・S2 とする
- 注入前の画像: 評価のため省略
- 案A（推奨）: `.hint` の固定サイズをやめ、本文の大きさに追従させる
  - 症状ごとの変化: S1 → ラベル・入力値と同じ大きさになる / S2 → 見出しより目立たなくなり、折り返しも収まりやすい（項目内の補足は 16px のまま、スマホ幅で一致する） / S3 → S1 と同じ
  - 参考: 一般的な手法: 補足説明は本文以下の大きさにし、画面幅の切り替えに合わせて一緒に変える（出典なし）
  - 影響範囲: この画面の `.hint` 全部。広い幅では今と同じ 19px で変わらない
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```
    セレクタ: #h-email
    CSS: .hint{font-size:inherit}
    メールアドレス                        ← 太字
    確認メールをこのアドレスに送ります。  ← 灰色・本文の大きさ
    [hanako.yamada@example.com      ]
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 原因の固定指定だけを外すので、広い幅の見た目を変えずにスマホ幅の逆転が直る
  - 方針ルール: [settings-3] 補足説明の文字は本文の大きさを超えず、画面幅の切り替えに追従させる
  - 仮ルールとの衝突: なし
  - spec 要件案: 入力項目の補足説明は、項目名に従う情報として読み取れなければならない（SHALL）。 / シナリオ: WHEN mobile でメールアドレスと通知の項目を表示する THEN 項目名が補足説明より目立ち、補足説明も読み取れる
- 案B: どの幅でも `.hint` を一段小さい固定の大きさにする
  - 症状ごとの変化: S1 → ラベル以下の大きさになる / S2 → 項目内の補足と同じ大きさにそろう / S3 → S1 と同じ
  - 参考: 一般的な手法: 補足説明を本文より一段小さくして主従を示す（出典なし）
  - 影響範囲: この画面の `.hint` 全部。広い幅でも小さくなる
  - プレビュー画像: 画像なし: 評価のため省略
  - プレビュー:
    ```
    セレクタ: #h-email
    CSS: .hint{font-size:16px}
    メールアドレス
    確認メールをこのアドレスに送ります。  ← どの幅でも 16px
    [hanako.yamada@example.com      ]
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [settings-3] 補足説明の文字はどの画面幅でも同じ一段の大きさにそろえる
  - 仮ルールとの衝突: なし
  - spec 要件案: 入力項目の補足説明は、項目名に従う情報として読み取れなければならない（SHALL）。 / シナリオ: WHEN 通知の項目を表示する THEN 全体の補足と項目ごとの補足が、どちらも項目名より控えめに読み取れる

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
