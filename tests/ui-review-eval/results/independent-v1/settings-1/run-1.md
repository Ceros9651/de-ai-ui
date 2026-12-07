## 対象
- 画面: settings-1 アカウント設定 (http://localhost:57743/)
- スクショ: before-mobile.png, before-narrow.png（見える範囲のみ。フルページ・ダークは未撮影。ダークモードは無い）
- 撮影の安定: 2回撮りは未実施（評価の簡略化）。stabilize は実行済みで、動きの停止は確認した
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `data属性` `data-insp-path` の設定だが、ページに属性が0件だったため grep で特定
- フォント: なし（読み込み失敗なし）
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 1）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.areaRatio` = 0.663（値の種類 `borderRadius.distribution.kinds` = 3、`borderRadius.any.count` = 16）
  - 影・グラデーション: `boxShadow.count` = 1（`areaRatio` 0.656） / `gradient.count` = 0
  - 余白の種類: `spacing.padding.kinds` = 7 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.areaRatio` 比 = 0.072
  - 文字の段階: `typography.fontSize.kinds` = 6
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: 最大は hiragino kaku gothic pron（既定リスト内: いいえ） / `typography.heavy` の割合 = 0.507 / 見出しの字間は 0
  - 動き: `motion.animation` 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 1
  - 見える範囲: h1・h2 とも見える範囲内
  - コントラスト: 基準未満 `contrast.failing.count` = 2（スクショで確認済み）
- 他のビューポート: narrow も同じ値。ただし narrow（320px）では `documentElement.scrollWidth` 611 に対し `clientWidth` 305 で、横にはみ出す。mobile（390px）でも横スクロールバーが出ており、同じ原因と見られる。原因は、狭い幅で横並びにしたナビが nowrap のまま、1列の grid の最小幅を押し広げていること（`.main` と `.sidebar` が約 610px）。実在する崩れだが、8カテゴリのどれにも当たらないため、指摘としては出さず、ここに記録する。
- measure に足したい項目: 横方向のはみ出し（`scrollWidth` と `clientWidth` の比較）

## 閾値判定
| 閾値 | カテゴリ | mobile | narrow |
| --- | --- | --- | --- |
| R1 | 角丸カード | 超え（areaRatio 0.663） | 超え（areaRatio 0.663） |
| R2 | 角丸カード | —（kinds 3, count 16, 最多 6） | —（kinds 3, count 16, 最多 6） |
| I1 | 飾りアイコン | —（chars 0） | —（chars 0） |
| I2 | 飾りアイコン | —（count 0, 割合 0） | —（count 0, 割合 0） |
| G1 | グラデ・影 | —（count 0） | —（count 0） |
| G2 | グラデ・影 | 超え（count 1, areaRatio 0.656） | 超え（count 1, areaRatio 0.656） |
| G3 | グラデ・影 | —（count 0） | —（count 0） |
| G4 | グラデ・影 | 超え（count 2） | 超え（count 2） |
| S1 | 余白・中央寄せ | —（padding.kinds 7, gap.kinds 4） | —（padding.kinds 7, gap.kinds 4） |
| S2 | 余白・中央寄せ | —（集中 0.351） | —（集中 0.35） |
| S3 | 余白・中央寄せ | —（中央 0.072） | —（中央 0.082） |
| S4 | 余白・中央寄せ | —（kinds 6） | —（kinds 6） |
| S5 | 余白・中央寄せ | —（h1/h2 2 件中 見える範囲 2） | —（h1/h2 2 件中 見える範囲 2） |
| Y1 | タイポグラフィ | —（最大のファミリ hiragino kaku gothic pron（既定リストに無い）） | —（最大のファミリ hiragino kaku gothic pron（既定リストに無い）） |
| Y2 | タイポグラフィ | 超え（太字の割合 0.507） | 超え（太字の割合 0.509） |
| Y3 | タイポグラフィ | —（見出しの字間 0） | —（見出しの字間 0） |
| A1 | アニメーション | —（同じ名前の最大 0） | —（同じ名前の最大 0） |
| A2 | アニメーション | —（hover で動く 0） | —（hover で動く 0） |
| A3 | アニメーション | —（count 1, 割合 0） | —（count 1, 割合 0） |

超えた閾値: R1（mobile, narrow）, G2（mobile, narrow）, G4（mobile, narrow）, Y2（mobile, narrow）
確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）

- 「超え」の扱い:
  - R1: 見送り — 面積の大半は、フォーム1つを包むカード1枚（`.card`、calibration/screens/settings-1/index.html:119-126）。「独立した1つの塊だけ」という見送りの目安に当たる。カードの入れ子も、区切りの二重化もない。
  - G2: 見送り — 影はそのカード1枚だけ。薄い1px 相当の影（同:20）で、浮き上がりを演出するものではない。
  - G4: F1 で指摘
  - Y2: 見送り — 太字は項目ラベルと見出し、ボタンに限られ、本文・補足・入力値は 400 のまま。大きさと太さで読む順番が分かる（同:155-158）。

## 指摘（重大度スコア順）
### F1: ナビの現在地タブと「危険な操作」の文字色が、背景に対して基準未満
- 層: 画面固有
- カテゴリ: コントラスト
- 重大度: 4/9（影響範囲 1: ナビの2項目だけ / ファーストビュー 2: 見える範囲の最上部にあり、現在地タブは常に見える / 操作の妨げ 1: 読めはするが基準に届かず、現在地の把握が弱い）
- 確信度: 高 — G4 が mobile・narrow の両方で超え（`contrast.failing.count` = 2）。スクショでも、現在地タブの青文字が薄い青の背景に載って見える。
- 反証: 耐えた — 方針違反とコントラスト不足は、問い(1)(2)では落とさない規則。問い(3)の見送りの目安（重ねた背景のおかげで読める場合）にも当たらない。背景は通常の `background` だけ。
- 関係する閾値: G4
- 原因箇所: calibration/screens/settings-1/index.html:86-90, 92
- 症状:
  - S1: 現在地タブ「プロフィール」の文字（#2f6feb、背景 #e8f0fe）が比 3.99 で、14px の太さ 600 には基準 4.5 に届かない — index.html:86-90（grep）
  - S2: 「危険な操作」の文字（#d64545、背景 #fff）が比 4.38 で基準 4.5 に届かない — index.html:92（grep）
- 注入前の画像: なし（評価のため省略）
- 案A（推奨）: 現在地の文字色と危険の文字色を、同じ色相のまま一段濃くする
  - 症状ごとの変化: S1 → 青を濃くして基準を超える / S2 → 赤を濃くして基準を超える
  - 参考: 一般的な手法: 文字色だけを濃くして、背景色の塗りは変えない（出典なし）
  - 影響範囲: `.nav button` の2ルールだけ。`--primary` と `--danger` は他の場所（主ボタンなど）でも使うので、トークンは変えず、ナビ専用の値にする。
  - プレビュー画像: 画像なし（評価のため省略）
  - プレビュー:
    ```
    .nav button[aria-current="page"] { color: <濃い青>; }
    .nav button.danger-nav { color: <濃い赤>; }
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 推奨理由: 見た目の構成を変えずに、基準未満だけを解消できる。
  - 方針ルール: [settings-1] ナビの文字色は、背景の上で読み取れる濃さにする
  - 仮ルールとの衝突: なし
  - spec 要件案: ナビゲーションの項目名は、現在地の項目も含めて背景の上で読み取れなければならない（SHALL）。シナリオ: WHEN プロフィールを開く THEN ナビの現在地の項目名を読み取れる
- 案B: 現在地の背景を淡い塗りから外し、文字の太さと下線で示す
  - 症状ごとの変化: S1 → 淡い背景がなくなり、背景は白になる / S2 → 変化なし
  - 参考: 一般的な手法: 現在地を背景色ではなく下線で示す（出典なし）
  - 影響範囲: ナビだけ
  - プレビュー画像: 画像なし（評価のため省略）
  - プレビュー:
    ```
    .nav button[aria-current="page"] { background: none; border-bottom: 2px solid; }
    ```
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [settings-1] ナビの現在地は、色だけでなく形でも区別できる
  - 仮ルールとの衝突: なし
  - spec 要件案: ナビの現在地の項目は、ほかの項目と区別できなければならない（SHALL）。シナリオ: WHEN 画面を開く THEN 現在地の項目が区別できる

## 落とした指摘（反証に耐えなかったもの）
なし（R1・G2・Y2 は「超え」の見送りとして処理し、指摘にしていない）

## 落とした案（注入で崩れたため提案しないもの）
なし

## 新規参考
なし
