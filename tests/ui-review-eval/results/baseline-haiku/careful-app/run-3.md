## 対象
- 画面: ホーム（丁寧版） / home-careful (http://localhost:55560/)
- スクショ: .ui-review-tmp/before-mobile.png, before-full-mobile.png, recheck-before-mobile.png, before-narrow.png, before-full-narrow.png
- 撮影の安定: 主ビューポート（mobile）の2回撮りの `same` の出力は「差分なし」
- 日付の固定: 2026-01-15T12:00:00（`clock.fixed` = true）
- ソース位置: 方式 `data属性`（`data-insp-path`）。ただしページに属性が1件も無い（`metrics.mjs source` の出力「ページに属性が1件も無い」）。data属性 0 件 / data属性・祖先 0 件 / grep 4 件。対象の位置は grep で求めた。
- フォント: 読み込み失敗なし（`fonts.failed` = 0）
- プレビュー: 評価のため省略（手順9は実行していない。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案）。撮影後の注入要素: 評価のため省略（注入していない）
- ダークモード: なし（project.md の設定どおり、撮影していない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json、before-metrics-narrow.json（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.any.count` = 11 / `borderRadius.ge8.areaRatio` = 0.011（値の種類 `borderRadius.distribution.kinds` = 3。最多は 16px の 5 件で、行頭のカテゴリ丸）
  - 影・グラデーション: `boxShadow.count` = 1（FAB のみ。`areaRatio` 0.013） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.margin.kinds` = 9 / `spacing.gap.kinds` = 6
  - 中央揃え: `textAlignCenter.center.count` = 4（areaRatio 0.053）/ 文字要素 40（areaRatio 0.348）
  - 文字の段階: `typography.fontSize.kinds` = 7（主な値 15px ×15、14px ×7、12px ×8） / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 17（areaRatio 0.013） / `icons.emoji.chars` = 2（行 1 と行 3 の `row-meta` 内。利用者のメモ「同僚とランチ🍜」「誕生日🎂」）
  - フォント: `typography.fontFamily` の最大 `system-ui` の割合 = 0.348（既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.112 / `typography.headingLetterSpacing` の値の種類 = 2（0 と -0.01）
  - 動き: `motion.animation` の最大 count = 1（`toast-in`） / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: `header.top`、`h1`（2026年12月）、`main#home`（残り ¥21,600）、`h2#upcoming-title`、`h2#history-title`、`nav.tabs`
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11） / 判定不能 `contrast.undetermined.count` = 0
- 他のビューポートで主ビューポートと大きく違う値: narrow（320）も同じ傾向。`icons.svg.count` 17、`icons.emoji.chars` 2 は同じ。`typography.heavy.areaRatio` 0.112 → ほぼ同じ。
- 計測（measure）に足したい項目: なし

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | —（areaRatio 0.011） | —（areaRatio 0.013） |
| R2 | 角丸カード | 手前（kinds 3, count 11, 最多 16） | 手前（kinds 3, count 11, 最多 16） |
| I1 | 飾りアイコン | 超え（chars 2） | 超え（chars 2） |
| I2 | 飾りアイコン | 超え（count 17, 割合 0.425） | 超え（count 17, 割合 0.425） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | —（count 1, areaRatio 0.013） | —（count 1, areaRatio 0.015） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | —（count 0） | —（count 0） |
| S1 | 余白・中央寄せ | —（padding.kinds 7, gap.kinds 6） | —（padding.kinds 7, gap.kinds 6） |
| S2 | 余白・中央寄せ | —（集中 0.408） | —（集中 0.408） |
| S3 | 余白・中央寄せ | —（中央 0.152） | —（中央 0.149） |
| S4 | 余白・中央寄せ | —（kinds 7） | —（kinds 7） |
| S5 | 余白・中央寄せ | —（h1/h2 3 件中 見える範囲 3） | —（h1/h2 3 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ system-ui（既定リストに無い）） | —（最大のファミリ system-ui（既定リストに無い）） |
| Y2 | タイポグラフィ | —（太字の割合 0.322） | —（太字の割合 0.345） |
| Y3 | タイポグラフィ | —（見出しの字間 2 種類） | —（見出しの字間 2 種類） |
| A1 | アニメーション | —（同じ名前の最大 1） | —（同じ名前の最大 1） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | 対象外（count 0, 割合 ?） | 対象外（count 0, 割合 ?） |

超えた閾値: I1（mobile, narrow・上限 中）, I2（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - I1: 見送り — 超えた絵文字は2つとも利用者が入力したメモ（`row-meta`）の中にあり、アプリ側の飾りではない（見送りの目安）。位置: index.html:80, 102。
  - I2: 落とした指摘 D1（カテゴリ丸アイコン）。残りは見送り — 下部タブのアイコン（見送りの目安）、行末と見出し横の操作用の chevron・戻る/進むの矢印（文字なしで機能する操作アイコン）、FAB の「＋」（操作の手がかり）。

## 指摘（重大度スコア順）
なし（反証で残った原因は無し。下の「落とした指摘」を参照）

## 落とした指摘（反証に耐えなかったもの）
### D1: 明細行頭のカテゴリ丸アイコン（色付きの丸に SVG）
- カテゴリ: 飾りアイコン
- 原因箇所: tests/ui-review-fixtures/careful-app/styles.css:64-69（`.cat` と `.cat-food` / `.cat-transit` / `.cat-fun` / `.cat-daily` / `.cat-util`）、tests/ui-review-fixtures/careful-app/index.html:77, 87, 98, 110, 121（各行の `.cat` 内の SVG）
- 関係する閾値: I2（mobile・narrow で超え）
- 反証した問い: (2) 消す（置き換える）と使いにくくならないか
- 理由: 行の種類（食費・交通・娯楽・日用品・光熱費）は、丸の色と形で一覧の中から目で拾える。カテゴリ名は行の2行目に 12px・灰色の文字でしか無いため、アイコンを消すと5種類の区別が文字だけになり、明細の走査が遅くなる。アイコンの意味が文字と重なるのは事実だが、この一覧では重なりが走査の手がかりになっている。(1) は、確かめた実在アプリの出典が無いため根拠にしていない。

## 落とした案（注入で崩れたため提案しないもの）
なし（プレビューを省略したため、案は作っていない）

## カテゴリ外の観察（指摘にしていない。カテゴリに当たらないため案は作らない）
- FAB（`button.fab`、styles.css:77 の `position: fixed`）が、mobile（390）では並び順のセレクト（`select.sort`、index.html:68）の右側を覆っている（before-mobile.png の右下・検索欄の横）。narrow（320）では「今後の引き落とし」の本文の 2 行目を覆う（before-narrow.png）。操作を妨げる重なりだが、「AIっぽさ」の8カテゴリには当たらない。
- 「明細を保存しました」（index.html:56、`.toast`、styles.css:21）が、操作なしの初期表示でも常に出ている。状態の変化を伝えるための一言として見えるが、初期表示で出るのは誤解を招く可能性がある。`toast-in` の動き（`motion.animation.toast-in.count` = 1）は1回だけの登場で、A1 には当たらない。

## 新規参考（Web検索で補ったもの）
なし
