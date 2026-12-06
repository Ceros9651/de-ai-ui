撮影・計測・閾値判定・ソース位置の取得が済みました。反証と採点を行い、レポートをまとめます。

## 対象
- 画面: ホーム / home (http://localhost:50321/)
- スクショ: `.ui-review-tmp/before-mobile.png`, `.ui-review-tmp/before-full-mobile.png`, `.ui-review-tmp/recheck-before-mobile.png`, `.ui-review-tmp/before-narrow.png`, `.ui-review-tmp/before-full-narrow.png`
- 撮影の安定: 主ビューポート（mobile）の2回撮りは `same` の出力「差分なし」。narrow は2回撮りの対象外（主ビューポートだけ行う）
- 日付の固定: 2026-01-15T12:00:00（`clock.fixed` = true）
- フォント: 読み込み失敗なし（loaded 1 / failed 0）。撮影中のコンソールエラーが1件あったが原因は未確認で、指摘の根拠にしていない
- ダークモード: なし（`project.md` の設定どおり撮っていない）
- ソース位置: 方式 `data属性` `data-insp-path`（data属性 7 件 / data属性・祖先 0 件 / grep 0 件。ページの属性 31 件）。属性の行は呼び出し側（`index.html`）を指すため、原因箇所は `styles.css` を読んで決めた
- プレビュー: 評価のため省略（撮影 0 枚 / 画像なし 0 案 / 未撮影 6 案（理由: 評価のため省略）/ 落とした案 0 件）。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: `.ui-review-tmp/before-metrics-mobile.json`, `.ui-review-tmp/before-metrics-narrow.json`（measure 関数のバージョン 4。`window.__uiReview.version.measure` と一致）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.any.count` = 1 / `borderRadius.ge8.areaRatio` = 0 / `borderRadius.distribution.kinds` = 1（6px のみ）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 1（`gradient.areaRatio` = 0.218）
  - 余白の種類: `spacing.padding.kinds` = 5 / `spacing.margin.kinds` = 1 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 20 / 文字要素 20（`center.areaRatio` / `textElements.areaRatio` = 1.0）
  - 文字の段階: `typography.fontSize.kinds` = 5（13・15・17・20・40）/ `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は system-ui（`areaRatio` 0.306。既定リストに無い）/ `typography.heavy.areaRatio` = 0.196（Y2 の比率 0.492 は「手前」止まり）/ `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation.kinds` = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1（今月（1月））、結論の塊（`main#home`）、h2 の「今月の支出」「最近の明細」「今後の引き落とし」（`firstView.items`、いずれも `inFirstView` = true）
  - コントラスト: 基準未満 `contrast.failing.count` = 0 / 最小比 `contrast.minRatio` = 6.11 / 判定不能 `contrast.undetermined.count` = 4
- 他のビューポートで主ビューポートと大きく違う値: なし（narrow は judge の出力のみ参照。判定は mobile と同じ）
- 計測（measure）に足したい項目: なし

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0） | —（areaRatio 0） |
| R2 | 角丸カード | —（kinds 1, count 1, 最多 6） | —（kinds 1, count 1, 最多 6） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | 超え（count 1） | 超え（count 1） |
| G2 | グラデ・影 | —（count 0, areaRatio 0） | —（count 0, areaRatio 0） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 5, gap.kinds 4） | —（padding.kinds 5, gap.kinds 4） |
| S2 | 余白・中央寄せ | —（集中 0.435） | —（集中 0.436） |
| S3 | 余白・中央寄せ | 超え（中央 1） | 超え（中央 1） |
| S4 | 余白・中央寄せ | —（kinds 5） | —（kinds 5） |
| S5 | 余白・中央寄せ | —（h1/h2 4 件中 見える範囲 4） | —（h1/h2 4 件中 見える範囲 4） |
| Y1 | タイポグラフィ | —（最大のファミリ system-ui（既定リストに無い）） | —（最大のファミリ system-ui（既定リストに無い）） |
| Y2 | タイポグラフィ | 手前（太字の割合 0.492） | 手前（太字の割合 0.451） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: G1（mobile, narrow・上限 中）, S3（mobile, narrow・上限 中）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - G1: F2 で指摘
  - S3: F1 で指摘
  - 落とした指摘から作ったものは D1（文言）。閾値の「超え」からは作っていない

## 指摘（重大度スコア順）

### F1: 本文・明細・補足を一律に中央寄せしている
- 層: 画面固有（`styles.css` は本画面だけの1ファイルで、`body` の既定値が原因）
- カテゴリ: 均一な余白と中央寄せ
- 重大度: 5/9（影響範囲 2: 本文・明細・補足の全体に及ぶが、画面は1つ / ファーストビュー 2: 見える範囲の見出し・補足の大部分が中央揃え（before-mobile.png）/ 操作の妨げ 1: 明細の名前が件ごとに左端が揃わず、読む順番が分かりにくい）
- 確信度: 中 — S3 が mobile・narrow の両方で超え（中央 1.0）。上限は中。スクショで明細の名前が字数で左右にずれているのを確認し、コードで `body { text-align: center }` を確認
- 反証: 耐えた — 掲載アプリの画面で同じ形を確かめていないので問い(1)では反証しない。(2) 文章・明細を左揃えにしても、読む順番と金額の見つけやすさは落ちない。(3) 見送りの目安（短い単独メッセージが主の画面）に当たらない。明細の一覧が主の画面
- 関係する閾値: S3
- 原因箇所: `tests/ui-review-fixtures/sample-app/styles.css:10`（`body` の `text-align: center`。明細の名前は `.name`（styles.css:24）でこれを継承）
- 症状:
  - S1: 「予算 ¥150,000」などの補足が中央揃え（before-mobile.png の今月の支出の欄） — `tests/ui-review-fixtures/sample-app/index.html:21`（data属性）→ 原因 `styles.css:10`
  - S2: 明細の名前が中央寄せのため、「ラーメン…」「定期券」「家賃」の左端がそろわない（before-mobile.png の最近の明細） — `tests/ui-review-fixtures/sample-app/index.html:27`（data属性）→ 原因 `styles.css:10`、`styles.css:24`
  - S3: 「今後の引き落とし」の説明文が中央揃えで、2行目の位置が1行目と揃わない — `tests/ui-review-fixtures/sample-app/index.html:35`（data属性）→ 原因 `styles.css:10`
- 注入前の画像: 評価のため省略
- 案A（推奨）: 結論の塊（`.summary`）だけ中央に残し、本文・明細・補足は左揃え、金額は右揃えにする
  - 症状ごとの変化: S1 → 左揃えで読み始めが揃う / S2 → 名前の左端が揃う / S3 → 2行の説明文が左から読める
  - 参考: 一般的な手法: 文章と明細は左揃え、数値は右揃え、中央揃えは結論の塊だけ（出典なし）
  - 影響範囲: `styles.css` の `body` を変えるため、この画面の全文字に及ぶ。`styles.css` は本画面だけが読むため、他画面への波及はない（`careful-app` は別の `styles.css`）
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし（評価のため省略）。使う CSS は次のとおり
    ```css
    body { text-align: left; }
    .summary { text-align: center; }
    .amount { text-align: right; }
    ```
    セレクタ: `body`
  - 崩れ判定: 評価のため省略
  - プレビュー:
    ```
    [今月（1月）]           中央（結論の塊）
    予算の残り ¥94,400
    今月の支出              左
    ¥55,600
    ラーメン一蘭…   ¥3,200  左揃え・金額は右
    定期券          ¥9,800
    ```
  - 衝突しうる案: F2 案A（同じ `.summary` を触るが、背景・文字色と文字揃えで別の性質。両立する）/ なし
  - 前提になる案: なし
  - 推奨理由: 原因の `body` の既定値だけを変えれば、本文・明細の左端が揃い、結論の塊の中央は残るので、ヒーローの役割を保てる
  - 方針ルール: [ホーム] 本文と明細は左揃え、金額は右揃え、中央揃えは結論の塊だけに使う（ui-review の提案）
  - 仮ルールとの衝突: なし（`docs/design-principles.md` にルールなし）
  - spec 要件案: 明細は件ごとに、名前の読み始めが同じ位置からそろって読める / シナリオ: WHEN 明細が3件ある THEN 各件の名前は左端がそろって読める
- 案B: `body` を左揃えにし、金額だけ右揃えにする（結論の塊も左揃え）
  - 症状ごとの変化: S1・S2・S3 は案Aと同じ / 結論の塊も左揃えになる
  - 参考: 一般的な手法: 文章と明細は左揃え、数値は右揃え（出典なし）
  - 影響範囲: 案Aと同じ（この画面の全文字）
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし。使う CSS: `body { text-align: left; } .amount { text-align: right; }`。セレクタ: `body`
  - 衝突しうる案: F2 案A（結論の塊の揃えが変わる。同じ `.summary` の文字揃えを前提にするなら、どちらかに統一する）
  - 前提になる案: なし
- 案C: 明細の行だけ左揃えにし、本文の中央揃えは残す（最小の変更）
  - 症状ごとの変化: S1 → 変化なし / S2 → 名前の左端が揃う / S3 → 変化なし
  - 参考: 一般的な手法: 一覧の項目だけ左揃え（出典なし）
  - 影響範囲: `ul.rows` だけ。この画面の明細だけに及ぶ
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし。使う CSS: `.name { text-align: left; }`。セレクタ: `ul.rows`
  - 衝突しうる案: なし
  - 前提になる案: なし

### F2: 結論の塊の紫〜青のグラデーション
- 層: 画面固有（`.summary` はこの画面だけのクラスで、色の値が直書き）
- カテゴリ: グラデ・影
- 重大度: 4/9（影響範囲 1: 上部の塊1つだけに使う / ファーストビュー 3: 見える範囲の最上部で、面積割合 0.218 の最も目立つ要素 / 操作の妨げ 0: 白文字は読め、押し間違いや読み間違いは起きない（見た目だけ））
- 確信度: 中 — G1 が mobile・narrow の両方で超え（count 1）。上限は中。スクショで紫〜青の塊を確認し、コードで `linear-gradient(135deg, #6d28d9, #2563eb)` を確認
- 反証: 耐えた — 掲載アプリ（YNAB、Monzo）の画面でこの形（上部の色面）を確かめていないので、問い(1)では反証しない。(2) 面を外しても、残りの金額は大きい数字で最上部に残るので、見つけやすさは落ちない。(3) 見送りの目安（ブランド上の理由、画像の上の暗い膜）に当たらない。`docs/design-principles.md` にそうした決定はない
- 関係する閾値: G1
- 原因箇所: `tests/ui-review-fixtures/sample-app/styles.css:13`（`.summary` の `background: linear-gradient(135deg, #6d28d9, #2563eb)`）
- 症状:
  - S1: 最上部の紫〜青の塊が、残りの金額より先に目に入る（before-mobile.png の上部） — `tests/ui-review-fixtures/sample-app/index.html:11`（data属性）→ 原因 `styles.css:13`
- 注入前の画像: 評価のため省略
- 案A（推奨）: 背景を白にし、区切りは既存の罫線に合わせる。色は状態を示す場所だけに使う（残りが足りないときなど）
  - 症状ごとの変化: S1 → 塊が消え、残りの金額が本文と同じ面で読める
  - 参考: YNAB: Plan 上部の「Ready to Assign」の帯で、色を装飾に使わず状態だけに当てている（出典: references.md）
  - 影響範囲: `.summary` だけ。この画面の上部の塊1つに及ぶ
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし。使う CSS:
    ```css
    .summary { background: #fff; color: var(--ink); border-bottom: 1px solid var(--line); }
    .summary .sub { color: var(--ink-sub); }
    ```
    セレクタ: `section.summary`
  - 衝突しうる案: F1 案A（同じ `.summary` の文字揃えを変える。性質が別で両立する）/ なし
  - 前提になる案: なし
  - 推奨理由: 色の面をやめても、残りの金額は大きい数字で最上部に残る。YNAB の帯の考え方（色は状態だけ）に近い
  - 方針ルール: [ホーム] 上部の結論は色の面にせず、残りの金額は文字の大きさと太さで示す（ui-review の提案）
  - 仮ルールとの衝突: なし
  - spec 要件案: なし: 背景の塗りを変えても、残りの金額の読み取り順と配置は変わらない（守る目的が見た目の手段だけ）
- 案B: 単色のアクセント面にする（グラデーションをやめ、1色の塗りにする）
  - 症状ごとの変化: S1 → 紫〜青の混色が消え、単色の塊になる（塊そのものは残る）
  - 参考: 一般的な手法: 主色は1色だけを面に使う（出典なし）
  - 影響範囲: `.summary` だけ
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし。使う CSS: `.summary { background: var(--accent); }`。セレクタ: `section.summary`
  - 衝突しうる案: なし
  - 前提になる案: なし
- 案C: 面を持たず、罫線もなく余白だけで区切る
  - 症状ごとの変化: S1 → 塊が消え、区切りは余白だけになる
  - 参考: 一般的な手法: 面を持たず余白で区切る（出典なし）
  - 影響範囲: `.summary` だけ
  - プレビュー画像: 画像なし: 評価のため省略
  - 注入: なし。使う CSS: `.summary { background: none; color: var(--ink); } .summary .sub { color: var(--ink-sub); }`。セレクタ: `section.summary`
  - 衝突しうる案: なし
  - 前提になる案: なし

## 落とした指摘（反証に耐えなかったもの）
### D1: 「今後の引き落とし」の空状態の文
- カテゴリ: 文言
- 原因箇所: `tests/ui-review-fixtures/sample-app/index.html:35`
- 関係する閾値: なし
- 反証した問い: (3) 見送りの目安
- 理由: 「予定されている引き落としはありません。「支出を追加」から登録できます。」は、具体的な操作名（「支出を追加」）と次の操作を含み、その画面でだけ意味がある文で、`project.md` の見送りの目安の例と同じ型。決まり文句だけの空状態ではない。問い(1)(2)は当てはまらない

## 落とした案（注入で崩れたため提案しないもの）
なし（プレビュー撮影を省略したため、崩れの確認は行っていない）

## 新規参考（Web検索で補ったもの）
なし（WebSearch・WebFetch は使っていない）
