# review: home-careful（評価実行）

## 対象
- 画面: ホーム（丁寧版） / home-careful (http://localhost:55282/)。依頼で指定された URL を使った（`project.md` の 5174 ではない）
- スクショ: `.ui-review-tmp/` の `before-mobile.png`, `before-full-mobile.png`, `recheck-before-mobile.png`, `before-narrow.png`, `before-full-narrow.png`
- 撮影の安定: 主ビューポート（mobile）の2回撮りは `same` の出力「差分なし」。reducedMotion は reduce で固定、`motion.restored` = true
- 日付の固定: 2026-01-15T12:00:00（`clock.fixed` = true）
- ソース位置: 方式 `data属性`（`data-insp-path`）。ただしページに属性が 0 件のため、locate の結果は全件 grep で求めた（この丁寧版はプラグインの属性を付けずに配信される）
- フォント: 失敗なし（`fonts.loaded` 0、`failed` 0）
- プレビュー: 評価のため省略（未撮影 0、画像なし 0、落とした案 0）。注入は行っていない
- ダークモード: なし（`project.md` の設定どおり、撮影していない）
- 注意: grep の対象に `careful-app/` を指定したところ、禁止されている `tests/ui-review-fixtures/careful-app/README.md` の1行が出力に含まれた。判断には使っていない。以後の根拠は、スクショ・コード・計測値・YNAB のヘルプ本文だけ
- カテゴリ外の観察（指摘にしない）: 固定の「支出を追加」ボタン（`.fab`、styles.css:77）が、mobile の初期表示で並び順の select（`.sort`、styles.css:60）に重なり、select の右側を隠している。narrow では「今後の引き落とし」の空状態の文に重なる。配置の問題で、8 カテゴリには当たらない

## 計測サマリ
- 計測ファイル: `before-metrics-mobile.json`、`before-metrics-narrow.json`（measure 版 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 5 / `borderRadius.ge8.areaRatio` = 0.011（値の種類 `borderRadius.distribution.kinds` = 3。最多の 16px は count 5 で、明細の分類マーク 5 個）
  - 影・グラデーション: `boxShadow.count` = 1（`areaRatio` 0.013、支出を追加ボタン） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.margin.kinds` = 9 / `spacing.gap.kinds` = 6
  - 中央揃え: `textAlignCenter.center.count` = 4 / 文字要素 40（面積比 0.152。中央の割合 0.053 ÷ 文字 0.348）
  - 文字の段階: `typography.fontSize.kinds` = 7 / `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 17（`areaRatio` 0.013） / `icons.emoji.chars` = 2（🍜・🎂、明細のメモ行）
  - フォント: `typography.fontFamily` の最大は system-ui（既定リストに無い） / `typography.heavy.areaRatio` = 0.112 / `typography.headingLetterSpacing` の値の種類 = 2（0 と -0.01、count 合計 3）
  - 動き: `motion.animation` の最大 count = 1（toast-in） / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1「2026年12月」、h2「今後の引き落とし」（top 472）、h2「最近の明細」（top 678）、下部タブ
  - コントラスト: `contrast.failing.count` = 0 / `contrast.minRatio` = 6.11（基準 4.5） / `contrast.undetermined.count` = 0
- narrow: 値は mobile とほぼ同じ。見える範囲の h1/h2 は 3 件中 2 件（「最近の明細」は見える範囲の外）
- 計測（measure）に足したい項目: なし

## 閾値判定
```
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
| S2 | 余白・中央寄せ | —（集中 0.408） | —（集中 0.409） |
| S3 | 余白・中央寄せ | —（中央 0.152） | —（中央 0.15） |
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
```

- 「超え」の扱い:
  - I1: 見送り — 絵文字 2 件（🍜・🎂）は、明細のメモ行（index.html:80, 102）で利用者の入力したメモ本文の中だけにある（見送りの目安）
  - I2: F1 で指摘 — 分類マーク 5 件（index.html:77, 88, 99, 110, 121）。残り 12 件は見送り: ヘッダーの前後移動 2 件（index.html:11, 15。文字なしで機能する操作）、下部タブ 4 件（index.html:140–152）、行の矢印 5 件（index.html:83 など。行が押せることを示す操作の手がかりで、装飾ではない）、支出を追加ボタン内の「＋」1 件（ラベル付きの操作の一部）
  - 落とした指摘: なし

## 指摘（重大度スコア順）
### F1: 明細の分類マークが、色付きの丸とカテゴリ名の二重表示になっている
- 層: 画面固有
- カテゴリ: 飾りアイコン
- 重大度: 2/9（影響範囲 1: 明細セクション1つの中の5行に反復。ファーストビュー 1: 先頭行は見える範囲の下端にあり、一部だけ見える。操作の妨げ 0: 見た目の問題で、カテゴリ名は文字でも読める）
- 確信度: 低 — 関係する閾値は I2（mobile・narrow で超え。上限なし）だが、この指摘が関わるのは分類マーク 5 件だけ。スクショで5色の丸が見え、コードでも同じ構造が5回書かれていることを確認した。判断が「カテゴリを色と形で探す」と「文字で読む」の好みに寄るため低にした
- 反証: 部分的
  - 問い(1): YNAB のヘルプ本文（https://support.ynab.com/en_us/colors-and-icons-in-your-plan-HJQv_XHko.md）では、カテゴリ行の色は Available の状態（赤・黄・緑・灰）を示すためだけに使われ、色付きの丸は出てこない。反証にはならない
  - 問い(2): 一部当たる。分類マークを消すと、カテゴリは `.row-meta` の 12px の灰色の文字だけになり、行を流し見で探しにくくなる。案Bは推奨しない
  - 問い(3): 当たらない（行頭の分類は、見送りの目安の操作アイコンにも下部タブにも当たらない）
- 関係する閾値: I2
- 原因箇所: styles.css:64–69（`.cat` と `.cat-food`〜`.cat-util`）、index.html:77, 88, 99, 110, 121（`span.cat`）
- 症状:
  - S1: 明細の5行それぞれに、32px の色付きの丸（食費 橙、交通 青、娯楽 紫、日用品 緑、光熱費 黄）でアイコンが入り、色が5種類ある — index.html:77, 88, 99, 110, 121（grep。属性なし）、styles.css:64–69（grep）
  - S2: 同じカテゴリ名が、店名の下の2行目にも書かれている（「12/01・食費」「11/30・交通」など）。アイコンと文字が同じ情報を繰り返している — index.html:80, 91, 102, 113, 124（`span.row-meta`。grep）、styles.css:72（grep）
- 注入前の画像: 省略（評価のため）
- 案A（推奨）: 丸の背景を外し、アイコンを無彩色の線画だけにする。形は残し、色でカテゴリを分けるのをやめる
  - 症状ごとの変化: S1 → 丸の色が消え、形だけで区別される / S2 → 変化なし（文字は残る）
  - 参考: YNAB: カテゴリ行の色は状態（Available の赤・黄・緑・灰）にだけ使い、行の飾りには使わない（出典: references.md の YNAB の「参考にする点」。本文でも色が状態を示す用途であることを確認。ただし本文は行の飾りについては触れていない）
  - 変更の要点: `.cat` の背景を外し、色を本文の補助色（`--ink-sub`）にする。アイコンは `currentColor` の線画のまま
  - プレビュー（画像なし: 評価のため省略）:
    ```
    [ ◇ ]  ラーメン一蘭 渋谷…        ¥1,280 >
           12/01・食費・メモ: 同僚とランチ🍜
    （丸の背景なし。線画だけ無彩色）
    ```
  - 影響範囲: 画面固有。`.cat` は丁寧版の styles.css だけにあり、`sample-app` では使われていない（Grep で確認）
  - 衝突しうる案・前提になる案: なし
  - 推奨理由: 分類の形（探す手がかり）を残したまま、色で意味を増やすのをやめる。色を状態に限る参考の方針に合う
  - 方針ルール: [home-careful] 明細の分類マークは色付きの背景を使わず、無彩色の線画にする
  - 仮ルールとの衝突: なし（`docs/design-principles.md` にルールは無い）
  - spec 要件案: 明細の各行は、カテゴリを金額や店名と区別して読み取れなければならない（SHALL） / シナリオ: WHEN 明細一覧を表示する THEN 各行のカテゴリが店名・金額と区別して読み取れる
- 案B: 分類マークを消し（`.row .cat { display: none; }`）、カテゴリ名の文字だけで示す
  - 症状ごとの変化: S1 → 消える / S2 → 文字だけが残る（12px の灰色のまま）
  - 参考: 一般的な手法: ラベルのある場所ではアイコンを外し、文字の太さ・大きさ・位置で区別する（出典なし）
  - 画像なし: 評価のため省略
  - 影響範囲: 画面固有
  - 衝突しうる案・前提になる案: なし
  - 方針ルール: [home-careful] 明細の分類は、行の中の文字で示す（案B を採用する場合のみ）
  - 仮ルールとの衝突: なし
  - spec 要件案: 上の案A と同じ
  - 推奨しない理由: 行の探しやすさが下がる（反証 問い(2) の部分的な当たり）
- 案C: 丸の背景を無彩色（`--bg-sub`）にそろえ、アイコンを `--ink-sub` の線画にする（`.row .cat { background: var(--bg-sub); color: var(--ink-sub); }`）
  - 症状ごとの変化: S1 → 色は消えるが、灰色の丸が残る / S2 → 変化なし
  - 参考: YNAB（案A と同じ出典）
  - 画像なし: 評価のため省略
  - 影響範囲: 画面固有
  - 衝突しうる案・前提になる案: なし
  - 方針ルール: [home-careful] 明細の分類マークは無彩色の丸の中に線画を置く（案C を採用する場合のみ）
  - 仮ルールとの衝突: なし
  - spec 要件案: 案A と同じ

## 落とした指摘（反証に耐えなかったもの）
なし

## 落とした案（注入で崩れたため提案しないもの）
なし（プレビューを省略したため、注入は行っていない）

## 新規参考（Web検索で補ったもの）
なし（YNAB の URL は references.md の掲載分を確認しただけ）
