## 対象
- 画面: home-careful (http://localhost:55282/)。project.md の `http://localhost:5174/` は接続拒否（ERR_CONNECTION_REFUSED）だったため、指定の 55282 で撮影した
- スクショ: `.ui-review-tmp/before-mobile.png`, `before-full-mobile.png`, `recheck-before-mobile.png`, `before-narrow.png`, `before-full-narrow.png`
- 撮影の安定: 主ビューポート（mobile）の2回撮り `same` の出力は「差分なし」
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `data属性`（属性名 `data-insp-path`）。ページの属性は 0 件のため、`locateSource` の4症状はすべて `grep` で求めた（`.ui-review-tmp/source-locations.json`）
- フォント: なし（読み込み失敗 0）
- プレビュー: 評価のため省略（手順9は未実施）。撮影後の注入要素: なし（CSS の注入はしていない）
- カテゴリ外の気付き（指摘にしない）: 固定のボタン（`.fab`、styles.css:77）が mobile の初期表示で「並び順」の select と最初の明細の金額にかぶる（before-mobile.png）。AI っぽさのカテゴリには当たらないため、指摘にはしていない

## 計測サマリ
- 計測ファイル: `before-metrics-mobile.json`, `before-metrics-narrow.json`（measure 版 4。`motion.restored` は両方 `true`、`motion.cssUnreadable` は 0）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.distribution.kinds` = 3。R1 の areaRatio = 0.011。R2 の最多の値の count = 16
  - アイコン: `icons.svg.count` = 17（割合 0.425）/ `icons.emoji.chars` = 2（メモ欄の 🍜 と 🎂）
  - 影・グラデーション・ガラス: `gradient.count` = 0 / `boxShadow` の数えるもの = 1（areaRatio 0.013、下部の固定ボタン）/ `backdropFilter.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.gap.kinds` = 6
  - 中央揃え: 文字要素の面積に対する中央揃えの割合 = 0.152（narrow は 0.149）
  - 文字の段階: `typography.fontSize.kinds` = 7
  - フォント: 最大のファミリは `system-ui`（既定の欧文フォントのリストに無い）/ 太字の割合 = 0.322（narrow は 0.345）/ 見出しの字間の値の種類 = 2
  - 動き: `motion.animation` の最大 count = 1（`toast-in`）/ `motion.hoverTransform.count` = 0 / `motion.transition.count` は判定に必要な値が無い（対象外）
  - 見える範囲に入るもの: h1 と h2 の 3 件のうち 3 件（narrow は 2 件）
  - コントラスト: 基準未満 `contrast.failing.count` = 0
- 他のビューポートで主と違う値: narrow で S5 の見える範囲の h1/h2 が 2 件（mobile は 3 件）。ほかは同じ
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
  - I1: 見送り — 超えた 2 文字（🍜 は index.html:80、🎂 は index.html:102）は、どちらも明細の「メモ」という利用者の入力データの中にある。見送りの目安に当たる
  - I2: 見送り（一部）— 17 個のうち、下部タブ 4 個（index.html:141–153）、前後の月ボタン・追加ボタン 3 個（index.html:12, 16, 135）、行の chevron 5 個（index.html:83, 94, 105, 116, 127）は、操作アイコン・タブの目安に当たり見送った。残りの 5 個（カテゴリ丸）は「I2: 落とした指摘 D1」
  - I2: 落とした指摘 D1（カテゴリ丸の 5 個。下の D1）

## 指摘（重大度スコア順）
なし。閾値の超えはすべて見送りか落とした指摘で扱い、残した指摘はない。

## 落とした指摘（反証に耐えなかったもの）
### D1: カテゴリ丸の色付き背景（5 色）
- カテゴリ: 飾りアイコン
- 原因箇所: styles.css:64–69（`.cat` と `.cat-food` などの背景・文字色）, index.html:77, 88, 99, 110, 121（各行の `.cat` 内の SVG）
- 関係する閾値: I2（カテゴリ丸の 5 個の分）
- 反証した問い: (2) 消す（置き換える）と使いにくくならないか
- 理由: 行の種類（食費・交通・娯楽・日用品・光熱費）は行の中の文字（`row-meta`）にもあるため、丸を消しても種類は読める。一方で、色の丸は文字を読まずに行の種類を目で拾える唯一の非文字の手がかりで、5 件の明細を並べたときの読み分けを支えている。色と線を消すと、種類を見分けるのに毎回文字を読む必要が出る。
- 問い (1) は反証の根拠にしていない（references.md の YNAB・Monzo の参考点はステータス色と予算の残りで、カテゴリの丸の例は確かめられなかった）。問い (3) は当たらない（カテゴリ丸は操作アイコンでもタブでもない）。

## 落とした案
なし（指摘を残していないため、案は作成していない）

## 新規参考
なし（WebSearch・WebFetch は使っていない）
