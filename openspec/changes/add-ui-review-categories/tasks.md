# Tasks

## 1. 計測（measure.js VERSION 2）

- [ ] 1.1 `.claude/skills/ui-review/fixtures/measure.js` に `typography.fontFamily`（先頭ファミリ名を引用符なし・小文字で分布）、`typography.heavy`（太さ 600 以上の文字要素の件数・面積・割合）、`typography.headingLetterSpacing`（h1〜h3 の字間を em・小数3桁で分布、`normal` は 0）を足す（design Decision 1）。既存キーの数え方を変えていないことを diff で確認する
- [ ] 1.2 同じファイルに動きの第2段階を足す: 第1段階で見えた要素について、`#ui-review-stabilize` を一時的に `disabled` にしてキャッシュなしで animation / transition を読み、すぐ戻してアニメーションを終わらせ2フレーム待つ。`motion.animation`（名前ごとの分布）、`motion.transition`、`motion.transitionAll`、`motion.stabilizeStyle`、`motion.restored` を出す（Decision 2）。第2段階で不透明度・位置を読んでいないことをコードで確認する
- [ ] 1.3 同じファイルに CSSOM の `:hover` 走査を足す（`@media` / `@supports` / `@layer` の入れ子、`transform` / `translate` / `scale`、`:hover` を外したセレクタで見える要素を重複なく数える、不正なセレクタは飛ばす）。`motion.hoverTransform` と `motion.cssUnreadable` を出す（Decision 3）。`VERSION` を `"2"` にする
- [ ] 1.4 `sample-app` を起動し、Playwright MCP で stabilize.js → measure.js を実行して、新しいキーがすべて出ること、`motion.restored` が `true` であること、計測の前後で撮ったスクショに `metrics.mjs same` で差分が無いことを確認する。同じ計測を2回行い、`measuredAt` 以外が一致することも確認する

## 2. 判定（metrics.mjs とテスト）

- [ ] 2.1 `.claude/skills/ui-review/fixtures/metrics.mjs` の `THRESHOLDS` に Y1〜Y3（カテゴリ「タイポグラフィ」）・A1〜A3（「アニメーション」）を design Decision 1 の条件と「手前」で足す。Y1 の既定フォントのリストは定数として持つ。`INDICATORS` に新キー（`typography.heavy.areaRatio`、`typography.headingLetterSpacing.kinds`、`motion.transition.count`、`motion.transitionAll.count`、`motion.hoverTransform.count`、`motion.cssUnreadable` など）を足す
- [ ] 2.2 `tests/ui-review-metrics/judge.test.mjs` に Y1〜Y3・A1〜A3 の「超え」「手前」「—」「対象外（キーが無い VERSION 1 の計測値）」のテストを足し、`metrics.test.mjs` に VERSION 1 と 2 の diff で新キーが「—」になり警告が出るテストを足す。`node --test tests/ui-review-metrics/` がすべて通ることを確認する

## 3. 検出基準（anti-patterns.md）

- [ ] 3.1 `.claude/skills/ui-review/anti-patterns.md` に「5. タイポグラフィ」「7. アニメーション」を、兆候（CSS と Tailwind の両方）・閾値表（Y1〜Y3 / A1〜A3。`metrics.mjs` と同じ条件・手前、Y1 の既定フォントのリスト）・見送りの目安・計測で測れない兆候・置き換えの方向つきで足す（Decision 1・2・3・6）。アニメーションの節に、根拠はスクショの代わりに `motion.*` とコードでよいこと、プレビューは常に「画像なし」で未撮影に数えないこと、`motion.cssUnreadable` が1以上なら A2 が過小になりうること、`motion.restored` が `false` なら stabilize.js をやり直すことを書く。2.2 の表との一致テストが通ることを確認する
- [ ] 3.2 同じファイルに「6. 文言」「8. ライブラリ既定値」を、兆候・計測の目安（閾値表の代わり。Decision 5）・見送りの目安・置き換えの方向つきで足す。文言には日英の例と「例との一致だけでは指摘しない」、案の例文は画面とコードの事実だけで書き分からない所は `<〇〇>` にすること、プレビューは「画像なし」を書く。ライブラリ既定値には層「テーマ」との関係（Decision 4: 1カテゴリの症状だけならそのカテゴリで層を「テーマ」）を書く。両節に表との一致テストが反応しない（閾値表を置かない）ことを確認する
- [ ] 3.3 同じファイルの冒頭「次の4カテゴリ」、3（グラデ・影）の hover 浮き上がりの兆候と「計測で測れない兆候」（7 へ移し、参照を残す）、「方針違反」の「上の4カテゴリ」、確信度に「閾値を持たないカテゴリは中まで」、並び順のカテゴリ順（角丸カード → 飾りアイコン → グラデ・影 → 均一な余白と中央寄せ → タイポグラフィ → 文言 → アニメーション → ライブラリ既定値 → 方針違反 → コントラスト）を直す。`grep -n "4カテゴリ" anti-patterns.md` で古い記述が残っていないことを確認する

## 4. ui-reviewer.md と SKILL.md

- [ ] 4.1 `.claude/agents/ui-reviewer.md` の mode: review の「検出」の「4カテゴリ」を新しいカテゴリ一覧に直し、層を テーマ / トークン / 共通部品 / 画面固有（最上流の順も）にする。絶対ルールの「スクショとコードの両方」にアニメーションの例外（計測値＋コード）を足し、方針案作成に文言の例文のルールを足す。計測値の読み方に `motion.restored` / `motion.cssUnreadable` の扱いを足す。読み返して「トークン → 共通部品 → 画面固有」の古い並びが残っていないことを確認する
- [ ] 4.2 同じファイルの返却フォーマット: review の「層」と「カテゴリ」の選択肢を更新し、計測サマリに `typography.fontFamily`（最大のファミリと割合）・`typography.heavy`・`motion.*` の行を足す。4.1 で書かせる項目がフォーマットに出ていることを読み比べて確認する
- [ ] 4.3 `.claude/skills/ui-review/SKILL.md` の description のカテゴリ列挙と、tasks.md のひな形・並べ方（`【テーマ】` を最初に、テーマ → トークン → 共通部品 → 画面固有 → 確認）を直す。「【他画面にも影響】」の対象に UI ライブラリのテーマ設定を含める。`grep -n "トークン → 共通部品" SKILL.md` で古い並びが残っていないことを確認する

## 5. 見本アプリ

- [ ] 5.1 `tests/ui-review-fixtures/sample-app/` に design Decision 8 の兆候（Inter・本文も 600、見出しの字間 -0.025em、カードの `transition: all` と hover の `translateY`、ヒーローと空状態の決まり文句）を足す。1.4 と同じ手順で計測し judge を実行して、Y1・Y2・Y3・A1・A2・A3 がすべて「超え」になることを確認する。`project.md` のサンプルの説明に新カテゴリを足す
- [ ] 5.2 `tests/ui-review-fixtures/careful-app/` に罠 T11〜T13（Decision 8）を足し、README の罠の表に関係する閾値・カテゴリと指摘されるべきでない理由を足す。計測し judge を実行して、Y1〜Y3・A1〜A3 がどれも「超え」にならないことを確認する

## 6. README

- [ ] 6.1 `README.md` と `README.en.md` の「検出するもの」の表に4カテゴリを足し、導入の説明・ファイル一覧の「4カテゴリ」を直す。層「テーマ」の説明を流れの説明に1行足す。日英で内容が一致することを節ごとに読み比べて確認する

## 7. 確認

- [ ] 7.1 `openspec validate add-ui-review-categories --strict` と `node --test tests/ui-review-metrics/` が通ることを確認する
- [ ] 7.2 （ユーザーが実行）`/ui-review` で AI 版と丁寧版のホームを review し、AI 版でタイポグラフィ・文言・アニメーションが指摘として残ること、丁寧版で T11〜T13 が指摘にならない（または落とした指摘になる）ことを確かめる。UI ライブラリを使った手元のアプリがあれば、ライブラリ既定値の指摘が層「テーマ」で出ることも確かめる。実装担当はこのタスクにチェックを付けない
