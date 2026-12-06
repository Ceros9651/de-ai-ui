## 対象
- 画面: home (http://localhost:50321/)（この入力の URL。project.md の 5173 は使っていない）
- スクショ: before-mobile.png, before-full-mobile.png, recheck-before-mobile.png, before-narrow.png, before-full-narrow.png（`.ui-review-tmp/` 内）
- 撮影の安定: 主ビューポート（mobile）の2回撮り `same` の出力は「差分なし」
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `data属性` `data-insp-path`（data属性 6 件 / data属性・祖先 0 件 / grep 0 件。ページの属性 31 件）。1回目の `source` は `--base` に説明文を渡して失敗したため、指定なしで再実行した
- フォント: なし（読み込み 1 件、失敗 0）
- プレビュー: 評価のため省略

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（値の種類 `borderRadius.distribution.kinds` = 1。ボタンの 6px だけ）
  - 影・グラデーション: `boxShadow.count` = 0 / `gradient.count` = 1（`areaRatio` 0.218）
  - 余白の種類: `spacing.padding.kinds` = 5 / `spacing.margin.kinds` = 1 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 20 / 文字要素 20（面積の比 1.0）
  - 文字の段階: `typography.fontSize.kinds` = 5（13 / 15 / 17 / 20 / 40）/ `typography.fontWeight.kinds` = 3（400 / 600 / 700）
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は system-ui（`areaRatio` 0.306。既定リスト内: いいえ） / `typography.heavy.areaRatio` = 0.196 / `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation` の最大 count = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0 / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1 `#month-label`、h2 の 3 件（「今月の支出」「最近の明細」「今後の引き落とし」）
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11） / 判定不能 `contrast.undetermined.count` = 4（結論帯の白い文字）
- 他のビューポートで主ビューポートと大きく違う値: なし（narrow は judge の結果で確認。Y2 の手前が 0.451 で mobile の 0.492 とほぼ同じ）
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
  - 落とした指摘: なし

## 指摘（重大度スコア順）
### F1: 本文全体に一律の中央寄せがかかり、一覧の左端と見出しの読み取りを崩している
- 層: トークン（`body` の基底スタイル。この画面の本文すべてに継承される共通の基底のため、画面固有ではなく上流の層に置く）
- カテゴリ: 均一な余白と中央寄せ
- 重大度: 5/9（影響範囲 2: 画面の全セクションの本文に出る。同じ styles.css を読むのはこの1画面だけ（project.md の画面一覧は1ページ） / ファーストビュー 2: 見出しと明細の大部分が中央にある / 操作の妨げ 1: 明細の名前と補足の左端がずれ、行の読み取りが分かりにくい）
- 確信度: 中 — 関係する閾値は S3（mobile・narrow の両方で超え、上限は中）。スクショ（before-mobile.png）で明細の行がジグザグに見え、コードで styles.css:10 の `text-align: center` を確認した
- 反証: 耐えた — 一覧や見出しを中央寄せにしている実在アプリの出典は確かめていない（問い(1)は当たらない）。左揃えにしても、金額を右に置けば行の読み取りは保たれる（問い(2)は当たらない）。ホームは支出の一覧が主で、単独メッセージ主の画面ではないため見送りの目安にも当たらない（問い(3)は当たらない）。
- 関係する閾値: S3
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:10
- 症状:
  - S1: 「最近の明細」の各行で、名前（1行目）と補足（2行目）が中央にそろい、左端がずれて見える（before-mobile.png の「定期券」「家賃」の位置） — 該当コード: tests/ui-review-fixtures/sample-app/index.html:27（data属性）→ 原因は styles.css:10（`body` の `text-align: center` を継承。`.name`（styles.css:24）に揃えの指定なし）
  - S2: 見出し「今月（1月）」「今月の支出」「最近の明細」と、「予算の残り」「月末まであと 16 日」の説明が中央に並ぶ（before-mobile.png の上半分） — 該当コード: tests/ui-review-fixtures/sample-app/index.html:12（data属性）→ 原因は styles.css:10（継承）
  - S3: 「今後の引き落とし」の説明文が中央で折り返し、2行目が中央に短く残る（before-mobile.png の下半分） — 該当コード: tests/ui-review-fixtures/sample-app/index.html:35（data属性）→ 原因は styles.css:10（継承）
- 注入前の画像: 評価のため省略
- 案A（推奨）: 本文と一覧を左揃えにし、金額だけを右揃えにする
  - 症状ごとの変化: S1 → 名前と補足が同じ左端から始まり、金額は行の右端に来る / S2 → 見出しと説明が左端にそろう / S3 → 説明文が左端から折り返す
  - 参考: 一般的な手法: 文章と一覧は左揃え、数値は右揃えにして桁を読みやすくする（出典なし）
  - 影響範囲: home のみ（styles.css は home の index.html だけが読み込む。project.md の画面一覧で1ページ）
  - プレビュー画像: 評価のため省略
  - 案の CSS（注入はしていない）:
    ```css
    body { text-align: left; }
    .amount { text-align: right; }
    ```
    セレクタ: `body`、`.amount`
  - 崩れ判定: 評価のため省略
  - プレビュー:
    ```
    今月（1月）
    予算の残り
    ¥94,400
    月末まであと 16 日
    今月の支出
    ¥55,600
    最近の明細
    ラーメン一蘭 渋谷スクランブル…   ¥3,200
      1/14・食費
    定期券                          ¥9,800
      1/12・交通
    ```
  - 衝突しうる案: F2 案A（同じ `.summary` を触るが、揃えと背景という別の性質なので両立する）
  - 前提になる案: なし
  - 推奨理由: 名前は左、金額は右に置くと、行の中で項目と値を左右で追える。案B・Cは見出しや説明の中央が残るため、S2・S3 が残る
  - 方針ルール: [home] 本文・見出し・一覧は左揃えにし、金額だけ右揃えにする
  - 仮ルールとの衝突: なし
  - spec 要件案: 「最近の明細の各行は、名前と補足が同じ左端から始まり、金額が行の右側に示されることで、行ごとに読み分けられなければならない（SHALL）」 / シナリオ: WHEN 利用者がホームを mobile のビューポートで「最近の明細」を見る THEN 各行の名前と補足は同じ左端から始まり、金額は同じ行の右側に示される
- 案B: 一覧の行だけ左揃えにし、見出しと説明の中央は残す
  - 案の CSS（注入はしていない）:
    ```css
    ul.rows li { text-align: left; }
    ```
    セレクタ: `ul.rows`
  - 症状ごとの変化: S1 → 解消 / S2 → 変わらず / S3 → 変わらず
  - 参考: 一般的な手法（出典なし）: 一覧の行だけを左揃えにして、行の左端をそろえる
  - 影響範囲: home のみ
  - プレビュー画像: 評価のため省略
  - 崩れ判定: 評価のため省略
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [home] 最近の明細の行は左揃えにし、見出しと説明は中央のまま
  - 仮ルールとの衝突: なし
  - spec 要件案: 案Aと同じ
- 案C: 結論帯の中だけ中央にし、ほかは左揃えにする
  - 案の CSS（注入はしていない）:
    ```css
    body { text-align: left; }
    .summary { text-align: center; }
    .amount { text-align: right; }
    ```
    セレクタ: `body`、`section.summary`、`.amount`
  - 症状ごとの変化: S1 → 解消 / S2 → 結論帯の中だけ中央、そのほかの見出しは左 / S3 → 左
  - 参考: 一般的な手法（出典なし）: 中央揃えは短い単独の結論に限る
  - 影響範囲: home のみ
  - プレビュー画像: 評価のため省略
  - 崩れ判定: 評価のため省略
  - 衝突しうる案: F2 案A（同じ `.summary` を触るが、別の性質なので両立する）
  - 前提になる案: なし
  - 方針ルール: [home] 結論の帯の中だけ中央揃えにし、ほかは左揃えにする
  - 仮ルールとの衝突: なし
  - spec 要件案: 案Aと同じ

### F2: 結論の帯に紫〜青のグラデーションが敷かれ、色が何も意味していない
- 層: 画面固有（`.summary` に直接書いた `linear-gradient`。トークンになっていない値）
- カテゴリ: グラデ・影・意味のない色
- 重大度: 4/9（影響範囲 1: 部品1つ（`.summary`） / ファーストビュー 3: 見える範囲で最も面積の大きい色の面（上部約 184px） / 操作の妨げ 0: 見た目だけ）
- 確信度: 中 — 関係する閾値は G1（mobile・narrow の両方で超え、上限は中）。スクショ（before-mobile.png の上部）とコード（styles.css:13）で確認した
- 反証: 耐えた — references.md の YNAB は、色を状態（余り・割り当て超過）にだけ当てて装飾にしない。グラデーションの帯を良い例として確かめた出典は無い（問い(1)は当たらない）。帯を外しても、結論の数字は文字の大きさで最初に読めるため、見つけにくくはならない（問い(2)は当たらない）。`docs/design-principles.md` にグラデーションをブランド上の理由で認めたルールは無い（問い(3)は当たらない）。
- 関係する閾値: G1
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:13
- 症状:
  - S1: 上部の結論帯が紫→青の斜めグラデーションで、色の違いが残り・予算の意味を示していない（before-mobile.png の上部） — 該当コード: tests/ui-review-fixtures/sample-app/index.html:11（data属性）→ 原因は styles.css:13（`.summary` の `background: linear-gradient(...)`）
- 注入前の画像: 評価のため省略
- 案A（推奨）: 帯の背景をやめて白地にし、既存の区切りと同じ罫線で結論を区切る
  - 案の CSS（注入はしていない）:
    ```css
    section.summary { background: #fff; color: var(--ink); border-bottom: 1px solid var(--line); }
    .summary .sub { color: var(--ink-sub); }
    ```
    セレクタ: `section.summary`
  - 症状ごとの変化: S1 → 色の面が消え、結論は罫線で他のまとまりと区切られる
  - 参考: 一般的な手法: 階層は色の面ではなく、罫線と文字の大きさで示す（出典なし）
  - 影響範囲: home のみ（`.summary` はこの画面だけが使う）
  - プレビュー画像: 評価のため省略
  - 崩れ判定: 評価のため省略
  - プレビュー:
    ```
    今月（1月）
    予算の残り
    ¥94,400          ← 文字を大きくして示す
    月末まであと 16 日
    ─────────────────────（罫線）
    今月の支出
    ```
  - 衝突しうる案: F1 案A（同じ `.summary` を触るが、背景と揃えという別の性質なので両立する）
  - 前提になる案: なし
  - 推奨理由: 色の面を外すと、アクセント色はボタンだけに残り、使う場所が絞られる。案Bは色の意味が付かない帯を残すため推奨しない
  - 方針ルール: [home] 結論の帯は色の面で区切らず、罫線と文字の大きさで区切る
  - 仮ルールとの衝突: なし
  - spec 要件案: 「予算の残りは、ホームを開いたときに最初に読み取れ、今月の支出とは区別できなければならない（SHALL）」 / シナリオ: WHEN 利用者がホームを mobile のビューポートで開く THEN 予算の残りが最初の数字として読まれ、今月の支出とは別のまとまりで示される
- 案B: 帯の色を、アクセント1色（ボタンと同じ色）の単色にする
  - 案の CSS（注入はしていない）:
    ```css
    section.summary { background: var(--accent); }
    ```
    セレクタ: `section.summary`
  - 症状ごとの変化: S1 → グラデーションは解消するが、色の面は残る
  - 参考: YNAB（出典: references.md の「Ready to Assign」の帯）: 最上部の帯を置き、色は装飾に使わず状態だけに当てる。ただし、この画面には状態の色分けが無いため、色の意味は付かない
  - 影響範囲: home のみ。ボタンと同じ色が帯にも出るため、アクセントの使う場所が増える
  - プレビュー画像: 評価のため省略
  - 崩れ判定: 評価のため省略
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [home] 結論の帯はアクセント色の単色にする
  - 仮ルールとの衝突: なし
  - spec 要件案: 案Aと同じ
- 案C: 帯の色を、無彩色の濃い色（本文の色）の単色にする
  - 案の CSS（注入はしていない）:
    ```css
    section.summary { background: var(--ink); }
    ```
    セレクタ: `section.summary`
  - 症状ごとの変化: S1 → グラデーションは解消し、無彩色の塊になる
  - 参考: 一般的な手法（出典なし）: 色を無彩色の段階に絞り、アクセントは使う場所を限る
  - 影響範囲: home のみ
  - プレビュー画像: 評価のため省略
  - 崩れ判定: 評価のため省略
  - 衝突しうる案: なし
  - 前提になる案: なし
  - 方針ルール: [home] 結論の帯は無彩色の単色にする
  - 仮ルールとの衝突: なし
  - spec 要件案: 案Aと同じ

## 落とした指摘（反証に耐えなかったもの）
なし

## 落とした案（注入で崩れたため提案しないもの）
なし（プレビューを省略したため、注入の確認は行っていない）

## 新規参考（Web検索で補ったもの）
なし
