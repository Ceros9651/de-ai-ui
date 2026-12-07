## 対象
- 画面: settings-3 (http://localhost:51854/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `before-narrow.png`, `before-full-narrow.png`, `recheck-before-mobile.png`
- 撮影の安定: 差分なし
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）
- フォント: なし
- プレビュー: 評価のため省略
- カテゴリ外の気づき（指摘には数えない）:
  - ヘッダーのリンクが語の途中で折り返す（mobile は「ログ／アウト」、narrow は「アカウン／ト」。`calibration/screens/settings-3/index.html:22`, `:109`）。
  - ログイン履歴の表の「場所」列が1文字ずつ縦に割れる（`:95-96`, `:222-226`）。
  - プロフィールの4項目が、一覧と入力フォームで続けて2回出る（`:144-174`）。

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（`borderRadius.distribution.kinds` = 0）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 0（`areaRatio` 0）
  - 余白の種類: `spacing.padding.kinds` = 12 / `spacing.margin.kinds` = 7 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 5 / 文字要素 72
  - 文字の段階: `typography.fontSize.kinds` = 5（16px が60件、19px が4件、24px が6件、32px と 14px が各1件） / `typography.fontWeight.kinds` = 2
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は arial で、文字要素の面積のすべて（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.165 / `typography.headingLetterSpacing` の値は1種類（0）
  - 動き: `motion.animation` なし / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: header、ヘッダーの nav、main、h1「アカウント設定」、設定の項目の nav、h2「プロフィール」
  - コントラスト: `contrast.failing.count` = 0（`contrast.minRatio` = 4.62） / `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: 閾値判定の値はほぼ同じ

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
### F1: スマホ幅で補足文が本文や項目名より大きいまま
- 層: 共通部品
- カテゴリ: タイポグラフィ
- 重大度: 3/9（影響範囲 2: 同じ補足文の形が複数のフォームに繰り返し出る / ファーストビュー 0: 該当の補足文はスクロールしないと見えない / 操作の妨げ 1: 項目名より補足が先に目に入り、読む順番が分かりにくい）
- 確信度: 中 — 計測で測れない兆候。mobile と narrow のフルページ画像とコードで確認した。
- 反証: 耐えた — 補足文を本文の大きさに合わせても、読めなくなる要素や押せる所への影響はなく、見送りの目安にも当たらない。「パスワードを変更する」（`:90`、同じく 19px 固定）は操作の入口で、大きいことが見つけやすさに役立つ可能性があるため、症状から外した。
- 関係する閾値: なし（計測で測れない兆候）
- 原因箇所: `calibration/screens/settings-3/index.html:51`（`.hint{font-size:19px}` の固定値）, `calibration/screens/settings-3/index.html:100`（640px 以下で body を 16px にするが `.hint` は変えない）
- 症状:
  - S1: 「確認メールをこのアドレスに送ります。」が、すぐ上の項目名「メールアドレス」や入力値より大きい — `calibration/screens/settings-3/index.html:159`（grep。`grep が必要`: 属性なし）
  - S2: 「受け取りたいものをすべて選んでください。」が、グループ名「メールで受け取る通知」や選択肢より大きく、2行に折り返す。一方、同じ通知欄の選択肢の補足は 16px（`:72`）で、補足の大きさが揃っていない — `calibration/screens/settings-3/index.html:182`（grep。`grep が必要`: 属性なし）
- 注入前の画像: 評価のため省略（`.ui-review-tmp/before-full-mobile.png` を参照）
- 案A（推奨）: `.hint` の固定値をやめ、本文の大きさに追従させる
  - 症状ごとの変化: S1 → 狭い幅では項目名と同じ大きさになり、灰色と細さで補足と分かる / S2 → 選択肢と同じ大きさになり、折り返しが減る
  - 参考: 一般的な手法: 補足文は本文以下の大きさにし、画面幅の切り替えに本文と一緒に追従させる（出典なし）
  - 影響範囲: この画面の `.hint`（`:159`, `:182`, `:208`）。`.checks .hint`（`:186`）は別の指定があるので変わらない。641px 以上では本文が 19px なので見た目は変わらない。
  - プレビュー画像: 画像なし: 評価のため省略
  - 適用する CSS（未注入。セレクタは `#h-email`）:
    ```css
    .hint{font-size:inherit}
    .checks .hint{font-size:16px}
    ```
  - プレビュー:
    ```
    メールアドレス                       ← 太字 16px
    確認メールをこのアドレスに送ります。 ← 灰色 16px
    [hanako.yamada@example.com      ]
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 原因の固定値を取り除くだけで、広い幅の見た目を保てる。
  - 方針ルール: [settings-3] 補足文は固定の大きさにせず、本文の大きさに追従させる
  - 仮ルールとの衝突: なし
  - spec 要件案: 入力欄の補足文は、対応する項目名より先に目立たないように表示しなければならない（SHALL） / シナリオ: WHEN mobile で補足文のある入力欄を表示する THEN 項目名が先に読み取れ、その後に補足文が読める
- 案B: すべての幅で、補足文を選択肢の補足と同じ一段小さい大きさに揃える
  - 症状ごとの変化: S1 → 項目名と同じか小さくなる / S2 → グループ名より目立たなくなり、選択肢の補足と揃う
  - 参考: 一般的な手法: 補足文の大きさを1つに決めて揃える（出典なし）
  - 影響範囲: この画面の `.hint` 全部。641px 以上でも補足文が本文より小さくなる。
  - プレビュー画像: 画像なし: 評価のため省略
  - 適用する CSS（未注入。セレクタは `#h-email`）:
    ```css
    .hint{font-size:16px}
    ```
  - プレビュー:
    ```
    メールで受け取る通知                     ← 太字
    受け取りたいものをすべて選んでください。 ← 灰色 16px（全幅共通）
    ```
  - 衝突しうる案: F1 案A: 同じ `.hint` の大きさを別の値にする
  - 前提になる案: なし
  - 方針ルール: [settings-3] 補足文の大きさは1種類に揃え、本文より大きくしない
  - 仮ルールとの衝突: なし
  - spec 要件案: 入力欄の補足文は、画面内で同じ扱いの補足として読み取れなければならない（SHALL） / シナリオ: WHEN 通知の欄を表示する THEN グループの補足と選択肢の補足が、どちらも項目名と区別できる補足として読める

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
