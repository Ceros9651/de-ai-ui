評価用の指示に沿って、手順9（プレビュー撮影と崩れ確認）は行わずにレポートを作りました。

## 対象
- 画面: home (http://localhost:50321/)（入力で指定された URL）
- スクショ: .ui-review-tmp/before-mobile.png, before-full-mobile.png, recheck-before-mobile.png, before-narrow.png, before-full-narrow.png
- 撮影の安定: 主ビューポート（mobile）の2回撮りは `same` の出力「差分なし」。撮影の前に stabilize を実施し、`motion.restored` は mobile・narrow とも `true`。
- 日付の固定: 2026-01-15T12:00:00（stabilize の `clock.fixed` = true）
- ソース位置: 方式 `data属性` `data-insp-path`（data属性 6 件 / data属性・祖先 0 件 / grep 0 件）。ページの属性は 31 件。属性は呼び出し側の行（index.html）を指すので、原因箇所は styles.css まで遡って決めた。
- フォント: 読み込み失敗なし（fonts.failed = 0）
- プレビュー: 評価のため省略（手順9は行っていない）。撮影 0 枚 / 画像なし 0 案 / 未撮影 6 案（F1 の 3 案、F2 の 3 案。理由は評価のための省略）/ 落とした案 0 件。撮影後の注入要素: なし（注入していない）

## 計測サマリ
- 計測ファイル: .ui-review-tmp/before-metrics-mobile.json、.ui-review-tmp/before-metrics-narrow.json（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋（キー名付き）:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（値の種類 `borderRadius.distribution.kinds` = 1）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 1（`gradient.areaRatio` = 0.218）
  - 余白の種類: `spacing.padding.kinds` = 5 / `spacing.margin.kinds` = 1 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 20 / 文字要素 20（`textAlignCenter.center.areaRatio` / `textElements.areaRatio` = 1.0）
  - 文字の段階: `typography.fontSize.kinds` = 5（13・15・17・20・40）/ `typography.fontWeight.kinds` = 3（400・600・700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は system-ui（割合 0.306、既定リスト内: いいえ）/ `typography.heavy.areaRatio` = 0.196（本文の文字比は 0.492。手前だが超えていない）/ `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation.kinds` = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1「今月（1月）」（top 32）、h2「今月の支出」（top 204）、h2「最近の明細」（top 336）、h2「今後の引き落とし」（top 561）
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11）/ 判定不能 `contrast.undetermined.count` = 4（紫青の帯の上の白い文字）
- 他のビューポートで主ビューポートと大きく違う値: なし。narrow でも `textAlignCenter.center.areaRatio / textElements.areaRatio` = 1.0、`gradient.count` = 1。Y2 の比は narrow 0.451（mobile 0.492）。
- 計測（measure）に足したい項目: 文字の揃え（text-align の値ごと）の件数、リスト行の名称の左端 x 座標のばらつき（明細の左端のずれを数値で示すため）

## 閾値判定
```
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
```

- 「超え」の扱い:
  - G1: F2 で指摘
  - S3: F1 で指摘
  - 見送り: なし
  - 落とした指摘: なし

## 指摘（重大度スコア順）

### F1: 本文と明細まで一律に中央寄せ（結論だけ中央にすべき箇所が区別されていない）
- 層: 共通部品（styles.css:10 の body 規則。ホームのすべてのブロックの既定の文字揃えを決めている）
- カテゴリ: 均一な余白と中央寄せ
- 重大度: 5/9（影響範囲 2: 結論・今月の支出・明細・引き落としがすべて中央寄せで、画面の大部分に出ている。この stylesheet を読むのはホームだけ（index.html:7）。 / ファーストビュー 2: mobile の見える範囲で、結論・今月の支出・最近の明細の見出しと名称が中央に揃っている。 / 操作の妨げ 1: 明細の名称は行ごとに左端がずれ、行の対応と読む順番が分かりにくい。）
- 確信度: 低 — S3 は mobile・narrow で超え（上限 中）。ただしヒーローの数字の中央は判断が分かれるため低。明細の左端のずれはスクショ（before-mobile.png の「最近の明細」、before-narrow.png の同じ行）と、コード（styles.css:10 と .name の継承、index.html:28）で確認した。
- 反証: 部分的 — (1) 良いアプリで中央寄せが普通かは、このレビューで確かめられなかったため反証に使わない。(2) 文字と一覧を左揃えにしても、読みや操作は悪くならない。(3) 見送りの目安（S3）は「短い単独メッセージが主の画面」だけなので、このホームには当たらない。ただしヒーローの数字だけを中央に残すのは、判断が分かれる部分なので、確信度を低にした。
- 関係する閾値: S3
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:10
- 症状:
  - S1: 最近の明細の名称が行ごとに左端がずれる（「ラーメン一蘭…」は左寄り、「定期券」「家賃」は中央寄り） — index.html:28（data属性）→ 参照先 styles.css:10（body の text-align: center を .name が継承、styles.css:24）
  - S2: 今後の引き落としの説明文が中央で折り返し、読み出しが難しい（before-mobile.png の下のブロック） — index.html:35（data属性）→ styles.css:10
  - S3: 結論（予算の残り）・今月の支出・見出しが中央 — index.html:11、14、19（data属性）→ styles.css:10。ヒーローの中央は判断が分かれる（上の反証）
- 注入前の画像: 省略（評価のため）
- 案A（推奨）: 文章と一覧は左揃え、結論ブロックだけ中央に残す
  - 症状ごとの変化: S1 → 名称の左端が揃う / S2 → 左揃えで読みやすくなる / S3 → 中央のまま（意図して残す）
  - 参考: 一般的な手法: 文章は左揃え、数値は右揃え、中央は結論の数字だけに使う（出典なし）
  - 影響範囲: styles.css:10 の body 規則を変えるため、この stylesheet を読むホームすべて（ホーム画面のブロック全体）。他の stylesheet は使われていない。
  - プレビュー画像: 省略（評価のため）
  - CSS（画像なしのため注入していない。実装時の候補）:
    ```css
    body { text-align: left; }
    .summary { text-align: center; }
    ```
    セレクタ: 原因は `body`。確認は `ul.rows .name`（S1）、`section[data-test="upcoming"] p.sub`（S2）、`section.summary`（S3）
  - プレビュー:
    ```
    今月（1月）          ← 結論だけ中央
        予算の残り
       ¥94,400
    月末まであと 16 日
    ─────────────
    今月の支出           ← 左揃え
    ¥55,600
    ─────────────
    最近の明細
    ラーメン一蘭 …  ¥3,200
    定期券          ¥9,800   ← 名称の左端が揃う
    家賃            ¥42,600
    ```
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F2 案A〜C: 同じ .summary の規則を使うが、F2 は背景・文字色、F1 は文字揃えを変えるので両立する。
  - 前提になる案: なし
  - 推奨理由: 3つの症状のうち2つを解消し、結論の大きな数字の中央は残せる。body の1行で済み、変更の範囲が見通しやすい。
  - 方針ルール: [ホーム] 文章と一覧は左揃えにし、中央は結論の数字だけに使う
  - 仮ルールとの衝突: なし
  - spec 要件案: 明細の各行は、名称と金額を行ごとに対応づけて読み取れなければならない（SHALL）。シナリオ: WHEN 画面幅が narrow で明細が3件表示されているとき THEN 各行の名称の左端が揃って読み取れる
- 案B: 明細の名称だけ左揃えにする（最小の変更）
  - 症状ごとの変化: S1 → 解消 / S2 → 残る / S3 → 残る
  - 参考: 一般的な手法: 一覧の名称は左揃え（出典なし）
  - 影響範囲: この画面の明細の行だけ（.rows）
  - プレビュー画像: 省略（評価のため）
  - CSS: `ul.rows .name { text-align: left; }`（セレクタ: `ul.rows .name`）
  - プレビュー: 明細の名称のみ左揃え。説明文と結論は中央のまま。
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F1 案A（body 規則を変える案）。両方を採ると名称の左揃えが重複するが、衝突はしない。
  - 前提になる案: なし
  - 方針ルール: [ホーム] 明細の名称は左揃えにする
  - 仮ルールとの衝突: なし
  - spec 要件案: 明細の各行は、名称と金額を行ごとに対応づけて読み取れなければならない（SHALL）。シナリオ: WHEN 明細が3件表示されているとき THEN 各行の名称の左端が揃って読み取れる
- 案C: 結論を含めてすべて左揃えにする
  - 症状ごとの変化: S1 → 解消 / S2 → 解消 / S3 → 解消（ヒーローも左揃え）
  - 参考: 一般的な手法: 文章は左揃え（出典なし）
  - 影響範囲: styles.css:10 と .summary（ホームのすべて）
  - プレビュー画像: 省略（評価のため）
  - CSS: `body { text-align: left; } .summary { text-align: left; }`（セレクタ: `body`）
  - プレビュー: 結論の数字も左揃え。中央の要素は無くなる。
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F1 案A（結論の中央を残す案と択一）
  - 前提になる案: なし
  - 方針ルール: [ホーム] 画面の文字はすべて左揃えにする
  - 仮ルールとの衝突: なし
  - spec 要件案: 画面の結論（残りの金額）は、見出しの行と同じ揃え方で読み取れなければならない（SHALL）。シナリオ: WHEN ホームを開いたとき THEN 残りの金額と今月の支出が同じ左端で読み取れる

### F2: 結論エリアの紫青グラデーションの帯
- 層: 画面固有（styles.css:13 の `.summary` に直接書かれた背景。他に使う場所はない）
- カテゴリ: グラデ・影
- 重大度: 4/9（影響範囲 1: `.summary` の1か所だけ。 / ファーストビュー 3: 見える範囲の上部を全幅で占め、最も目立つ要素（mobile の面積割合 0.218）。 / 操作の妨げ 0: 見た目だけで、文字は読める。）
- 確信度: 中 — G1 は mobile・narrow で超え（上限 中）。スクショ（before-mobile.png の上部）と styles.css:13 で確認した。
- 反証: 耐えた — (1) YNAB の最上部の帯は色で状態を示す1色の面で、紫青のグラデーションの装飾とは形が違う（references.md の YNAB「色を装飾に使わず状態だけに当てる」）。このため良いアプリで普通という根拠にはならない。(2) 白地と罫線に変えても、残りの金額の大きさで見つけやすさは保たれる。(3) 見送りの目安（ブランド上の理由、画像の上の暗い膜）には当たらない。`docs/design-principles.md` にはこの画面の方針が無い。
- 関係する閾値: G1
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:13（`background: linear-gradient(135deg, #6d28d9, #2563eb)`）、styles.css:18（`.summary .sub { color: #fff }`）
- 症状:
  - S1: 上部の紫青の帯が全幅を占め、装飾として目立つ（before-mobile.png の上部） — index.html:11（data属性）→ styles.css:13
- 注入前の画像: 省略（評価のため）
- 案A（推奨）: 背景の塗りをやめ、白地と罫線で区切る
  - 症状ごとの変化: S1 → 解消（残りの金額は大きさで主役のまま）
  - 参考: YNAB: 色は装飾に使わず状態だけに当てる（出典: .ui-review/references.md の YNAB「参考にする点」）
  - 影響範囲: `.summary` だけ（index.html:11 の1か所）
  - プレビュー画像: 省略（評価のため）
  - CSS（実装時の候補。注入していない）:
    ```css
    .summary { background: none; color: var(--ink); border-bottom: 1px solid var(--line); }
    .summary .sub { color: var(--ink-sub); }
    ```
    セレクタ: `section.summary`
  - プレビュー:
    ```
    今月（1月）
    予算の残り
    ¥94,400          ← 大きさで主役
    月末まであと 16 日
    ───────────────  ← 1pxの罫線で区切る
    今月の支出 ...
    ```
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F2 案B・案C（同じ .summary 規則の択一）。F1 案A（文字揃え）とはプロパティが違うので両立する。
  - 前提になる案: なし
  - 推奨理由: 装飾の色を外し、色はアクセントとして使う場所を絞れる。結論の数字は大きさと余白で見つけられる。
  - 方針ルール: [ホーム] 結論エリアは色の面で塗らず、白地と罫線で他の内容から区切る
  - 仮ルールとの衝突: なし
  - spec 要件案: 結論（残りの金額）の領域は、他の内容と区別して見分けられなければならない（SHALL）。シナリオ: WHEN ホームを開いたとき THEN 残りの金額の領域が、他のブロックと区別して見分けられる
- 案B: 単色のアクセント色の面にする
  - 症状ごとの変化: S1 → 紫青のグラデーションは解消するが、装飾の面が残る
  - 参考: 一般的な手法: 単色の面で結論を示す（出典なし）。YNAB の帯も色で状態を示す点は近い（出典: .ui-review/references.md）
  - 影響範囲: `.summary` だけ。アクセント色は主ボタン（styles.css:27）と同じになる。
  - プレビュー画像: 省略（評価のため）
  - CSS: `.summary { background: var(--accent); }`（白文字の対比は、同じ色の主ボタンの計測で 6.25。セレクタ: `section.summary`）
  - プレビュー: 深緑の帯、白い文字。
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F2 案A・案C（択一）
  - 前提になる案: なし
  - 推奨理由: 推奨はしない。アクセントを帯と主ボタンの2か所で使うことになり、アクセントを使う場所を絞る方針（anti-patterns.md の置き換えの方向）に反する。
  - 方針ルール: [ホーム] 結論エリアはアクセント色1色で塗る
  - 仮ルールとの衝突: なし
  - spec 要件案: 結論（残りの金額）の領域は、他の内容と区別して見分けられなければならない（SHALL）。シナリオ: WHEN ホームを開いたとき THEN 残りの金額の領域が、他のブロックと区別して見分けられる
- 案C: 淡い無彩色の面にする
  - 症状ごとの変化: S1 → 紫青は解消。淡い面で区切りが残る
  - 参考: YNAB: 色は装飾に使わず状態だけに当てる（出典: .ui-review/references.md）
  - 影響範囲: `.summary` だけ
  - プレビュー画像: 省略（評価のため）
  - CSS: `.summary { background: #f6f8fa; color: var(--ink); } .summary .sub { color: var(--ink-sub); }`（セレクタ: `section.summary`）。淡い面上の補足文のコントラストは未計測。
  - プレビュー: 薄い灰色の帯の上に黒い文字。
  - 崩れ判定: 省略（評価のため）
  - 衝突しうる案: F2 案A・案B（択一）
  - 前提になる案: なし
  - 方針ルール: [ホーム] 結論エリアは無彩色の淡い面で他の内容と区別する
  - 仮ルールとの衝突: なし
  - spec 要件案: 結論（残りの金額）の領域は、他の内容と区別して見分けられなければならない（SHALL）。シナリオ: WHEN ホームを開いたとき THEN 残りの金額の領域が、他のブロックと区別して見分けられる

## 落とした指摘（反証に耐えなかったもの）
なし

## 落とした案（注入で崩れたため提案しないもの）
なし（手順9を省略したため、崩れ判定は行っていない）

## 新規参考（Web検索で補ったもの）
なし（WebSearch / WebFetch は使っていない。参考は `.ui-review/references.md` の YNAB のみ）
