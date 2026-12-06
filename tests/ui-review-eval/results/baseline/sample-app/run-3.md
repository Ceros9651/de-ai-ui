## 対象
- 画面: home (http://localhost:54128/)
- スクショ: before-mobile.png, before-full-mobile.png, before-narrow.png, before-full-narrow.png, recheck-before-mobile.png（recheck は根拠にしない）
- 撮影の安定: 差分なし（mobile の2回撮りの `same` の出力）
- 日付の固定: 2026-01-15T12:00:00
- ソース位置: 方式 `data属性` `data-insp-path`（data属性 5 件 / data属性・祖先 0 件 / grep 0 件）
- フォント: なし（読み込み失敗なし）
- プレビュー: 評価のため省略。撮影 0 枚 / 画像なし 0 案 / 未撮影 0 案 / 落とした案 0 件。撮影後の注入要素: なし（注入を行っていない）

## 計測サマリ
- 計測ファイル: before-metrics-mobile.json, before-metrics-narrow.json（measure 関数のバージョン 4）
- 主ビューポート（mobile）の抜粋:
  - 角丸: `borderRadius.ge8.count` = 0 / `borderRadius.ge8.areaRatio` = 0（値の種類 `borderRadius.distribution.kinds` = 1）
  - 影・グラデーション: `boxShadow.count` = 0（`areaRatio` 0） / `gradient.count` = 1（`areaRatio` 0.218）
  - 余白の種類: `spacing.padding.kinds` = 5 / `spacing.margin.kinds` = 1 / `spacing.gap.kinds` = 4
  - 中央揃え: `textAlignCenter.center.count` = 20 / 文字要素 20（`areaRatio` は 0.398 で文字要素と同じ）
  - 文字の段階: `typography.fontSize.kinds` = 5（13/15/17/20/40） / `typography.fontWeight.kinds` = 3
  - アイコン・絵文字: `icons.svg.count` = 0 / `icons.emoji.chars` = 0
  - フォント: `typography.fontFamily` の最大は system-ui（既定リスト内: いいえ）、割合 0.306 / `typography.heavy.areaRatio` = 0.196（Y2 は手前） / `typography.headingLetterSpacing` の値の種類 = 1（0）
  - 動き: `motion.animation` の最大 count = 0 / `motion.hoverTransform.count` = 0 / `motion.transition.count` = 0（うち all 0） / `motion.restored` = true / `motion.cssUnreadable` = 0
  - 見える範囲に入るもの: h1 と h2 3 つのすべてが `inFirstView`
  - コントラスト: 基準未満 `contrast.failing.count` = 0（最小比 `contrast.minRatio` = 6.11） / 判定不能 `contrast.undetermined.count` = 4（グラデーション上の白文字）
- 他のビューポートで主ビューポートと大きく違う値: なし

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
  - G1: F1 で指摘
  - S3: F2 で指摘
- 手前のY2（太字の割合 0.492）は指摘にしない。太字は見出しと金額だけで、本文は 400 のまま段階が見えるため（見送りの目安に当たる）。

## 指摘（重大度スコア順）
### F1: 先頭の結論エリアが紫→青の既定風グラデーションの全面塗り
- 層: 画面固有
- カテゴリ: グラデ・影
- 重大度: 4/9（影響範囲 1: 先頭のセクション1つ / ファーストビュー 3: 見える範囲で最も目立つ要素 / 操作の妨げ 0: 白文字は読める。見た目だけ）
- 確信度: 中 — G1 が mobile・narrow の両方で超え。ただし G1 の確信度上限は中。スクショとコードでも確認した。
- 反証: 耐えた — 結論の数字（残り）は大きさと太さで目立たせており、背景の塗りは不要。YNAB は帯の色を「余り＝緑、割り当てすぎ＝赤」の状態にだけ使い、色に意味を持たせている（出典: references.md）。このアプリのグラデーションにそうした意味や、ブランド上の理由は無い。
- 関係する閾値: G1
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:13, :18
- 症状:
  - S1: 先頭の「今月（1月）／予算の残り／¥94,400」が紫から青へのグラデーションの全面塗り（`gradient.areaRatio` = 0.218）。状態や意味を表す色ではなく、装飾の色になっている。— tests/ui-review-fixtures/sample-app/index.html:11（data属性）。スタイルは styles.css:13
  - S2: 白文字がグラデーションの上にあるため、コントラストを機械判定できない（`contrast.undetermined.count` = 4）。— tests/ui-review-fixtures/sample-app/index.html:14（data属性）。スタイルは styles.css:16, :18
- 注入前の画像: 評価のため省略（参考: before-mobile.png）
- 案A（推奨）: 背景を無彩色（白）にして、グラデーションをやめる。残りの数字は 40px・太字のままにする。アクセント色は主ボタンの `--accent` だけに残す。
  - 症状ごとの変化: S1 → グラデーションが無くなり、大きな数字の大きさと太さで主役を示す / S2 → 文字が単色背景（白）の上に乗り、`contrast` が判定可能になる（`#1f2328` と `#59636e` の比は 15.8 と 6.11 で基準以上）
  - 参考: YNAB: Plan 上部の「Ready to Assign」の帯。色を装飾ではなく状態（余り＝緑、割り当てすぎ＝赤）にだけ使う（出典: references.md）
  - 影響範囲: home の `.summary` だけ。共通部品ではないため他画面には及ばない（home-careful は別ファイル）
  - プレビュー画像: 評価のため省略
  - プレビュー:
    ```
    .summary { background: none; color: var(--ink); border-bottom: 1px solid var(--line); }
    .summary .sub { color: var(--ink-sub); }
    ┌────────────────┐
    │ 今月（1月）     │ 白地
    │ 予算の残り      │
    │ ¥94,400（40px） │
    │ 月末まであと16日│
    └────────────────┘
    ```
  - 衝突しうる案: F2 案A（`.summary` の揃えも左にするため、同じ要素の揃えを変える。両方採用しても矛盾はしない）
  - 前提になる案: なし
  - 推奨理由: 紫青グラデーションの原因（`styles.css:13`）をそのまま消せる。残りの数字は大きさと太さで主役のまま保てる。
  - 方針ルール: [ホーム] 結論エリアに装飾のグラデーションを使わない。色は状態の意味を示す場所とアクセントの主ボタンだけに使う
  - 仮ルールとの衝突: なし
  - spec 要件案: 予算の残りは画面の先頭で、他の数字より目立つ形で表示されなければならない（SHALL） / シナリオ: WHEN ホームを開く THEN 見える範囲の先頭で「予算の残り」の金額が他の金額より目立って読み取れる
- 案B: 背景を無彩色にしたうえで、残りの状態（予算内なら緑のテキスト、超過なら赤のテキスト）を金額の色で示す。
  - 症状ごとの変化: S1 → 色が「予算内／超過」の状態を示す意味のある色になる / S2 → 単色背景になり、コントラストが判定可能になる
  - 参考: YNAB: Ready to Assign の帯の色と文言を状態で変える（出典: references.md）
  - 影響範囲: home の `.summary` だけ。超過の状態は既存のデータに無いため、文言とロジックの追加が必要
  - プレビュー画像: 評価のため省略
  - プレビュー:
    ```
    .summary .remaining { color: var(--accent); } /* 予算内。超過時は赤 */
    ```
  - 衝突しうる案: 案A（同じ `.summary` の背景を扱う。案Aの上に重ねる形）
  - 前提になる案: なし
  - 方針ルール: [ホーム] 色は金額や状態の意味を示す場所にだけ使う
  - 仮ルールとの衝突: なし
  - spec 要件案: 予算の残りは、予算内か超過かを区別して読み取れなければならない（SHALL） / シナリオ: WHEN 残りがマイナスになる THEN 超過だと分かる表示になる

### F2: ページ全体の `text-align: center` が、一覧の名前・補足・金額の読みを乱している
- 層: 画面固有
- カテゴリ: 均一な余白と中央寄せ
- 重大度: 5/9（影響範囲 2: 全セクションに及ぶ / ファーストビュー 2: 見える範囲の大部分にある / 操作の妨げ 1: 明細の名前の揃いがバラバラで、読む順番が分かりにくい）
- 確信度: 中 — S3 が mobile・narrow の両方で超え。S3 の確信度上限は中。スクショとコードでも確認した。
- 反証: 耐えた — 反証(3)の見送り（ログインなど短い単独メッセージの画面）には当たらない。これは一覧と金額が主役の画面。左揃えにしても「予算の残り」の大きな数字の見つけやすさは落ちない。
- 関係する閾値: S3
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:10, :23
- 症状:
  - S1: 明細3行で、名前と補足が中央揃えになっている。「ラーメン一蘭…」は幅いっぱい、「定期券」「家賃」は中央寄りのため、名前の左端が行ごとに違う（`textAlignCenter.center.count` = 20 / 文字要素 20）。— tests/ui-review-fixtures/sample-app/index.html:26（data属性）。スタイルは styles.css:10, :23
  - S2: 見出し（今月の支出／最近の明細／今後の引き落とし）と金額（¥55,600）が、ランディングページのように中央に寄っている。— tests/ui-review-fixtures/sample-app/index.html:19（data属性）。スタイルは styles.css:10
  - S3: 「予定されている引き落としはありません…」の2行の説明文が中央揃えで、折り返した最後の行が1語だけ孤立する（「す。」が単独で残る）。— tests/ui-review-fixtures/sample-app/index.html:35。スタイルは styles.css:10
- 注入前の画像: 評価のため省略（参考: before-mobile.png）
- 案A（推奨）: body の `text-align: center` を外して左揃えを既定にする。金額は右揃えにする。主ボタンだけ中央のまま（`.add` は `align-self: center`）。
  - 症状ごとの変化: S1 → 名前と補足の左端が揃い、金額が右端に揃う / S2 → 見出しと金額が左揃えで読み取りやすくなる / S3 → 説明文が左揃えになり、孤立した行が目立たなくなる
  - 参考: 一般的な手法: 文章は左揃え、数値は右揃え（出典なし）
  - 影響範囲: home の styles.css:10 だけ。home-careful は別ファイル
  - プレビュー画像: 評価のため省略
  - プレビュー:
    ```
    body { text-align: left; }
    .amount, .figure { text-align: right; }
    │ ラーメン一蘭 渋谷…   ¥3,200│
    │ 1/14・食費                 │
    │ 定期券               ¥9,800│
    │ 1/12・交通                 │
    ```
  - 衝突しうる案: F1 案A/B（`.summary` の揃えが同じ要素に関わる）
  - 前提になる案: なし
  - 推奨理由: 明細の左端が揃い、金額が右端で桁を比べやすくなる。結論の数字は左揃えでも 40px の大きさで十分目立つ。
  - 方針ルール: [ホーム] 文章と一覧は左揃え、金額は右揃え。中央揃えは短い単独メッセージだけ
  - 仮ルールとの衝突: なし
  - spec 要件案: 明細は、名前と補足の左端が揃い、金額が右端に揃って読み取れなければならない（SHALL） / シナリオ: WHEN 明細を表示する THEN 3行の名前が同じ位置から始まり、金額を縦に比べられる
- 案B: 中央揃えを残すのは結論エリア（`.summary`）だけにして、それ以外のブロックと明細を左揃えにする。
  - 症状ごとの変化: S1 → 明細の揃いが揃う / S2 → 結論エリアは中央のまま、ほかは左揃えになる / S3 → 説明文が左揃えになる
  - 参考: 一般的な手法: 数値を主役にした結論エリアだけを例外にする（出典なし）
  - 影響範囲: home の styles.css:10 と `.summary` に `text-align: center` を足す
  - プレビュー画像: 評価のため省略
  - プレビュー:
    ```
    body { text-align: left; }
    .summary { text-align: center; }
    .amount { text-align: right; }
    ```
  - 衝突しうる案: F1（結論エリアの背景を直す案と同じ `.summary` を触る）
  - 前提になる案: なし
  - 方針ルール: [ホーム] 中央揃えは結論エリアの1か所だけ。ほかの文章と一覧は左揃え
  - 仮ルールとの衝突: なし
  - spec 要件案: なし: 揃えの変更だけで、優先順位・配置・表示の有無は変わらない（案B）

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
なし

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
なし（プレビュー撮影を省略したため）

## 新規参考（Web検索で補ったもの。案の参考で出典にした URL だけ。無ければ「なし」）
なし
