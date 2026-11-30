# Tasks

## 1. judge コマンド（metrics.mjs）

- [x] 1.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に `THRESHOLDS` を design.md の Decision 1・2 の表どおりに実装する（`id` / `category` / `condition` / `near` の文字列と、ビューポート1つを受けて `{ result: "超え"|"手前"|"—"|"対象外", value }` を返す `evaluate`）。「かつ」「または」の合成、手前の範囲、対象外の条件も Decision 1 に合わせる
- [x] 1.2 `judge(metrics)` 関数と CLI の `judge <before|after> <dir>` / `judge <metrics.json>` を実装する（Decision 3）。`tests/ui-review-metrics/sample.html` の計測値か固定の JSON で実行し、行が閾値・列がビューポートの表と「超えた閾値: …」の行が出ること、`<dir>` 形式でファイルが書かれないこと、バージョン違いで警告が出ることを確認する
- [x] 1.3 `tests/ui-review-metrics/judge.test.mjs` を `node:test` で書く。各閾値の 超え / 手前 / — / 対象外 の境界（例: R1 の 0.30・0.24、R2 の kinds 2・3、I2 の count 9・10、S5 で h1/h2 が無い場合）、「かつ」「または」の合成、同じ入力で出力が一致することを確かめる
- [x] 1.4 同じテストファイルに、`.claude/skills/ui-review/anti-patterns.md` の閾値表の行を読み、ID の集合と各行の条件・手前の文字列が `THRESHOLDS` と一致することを確かめるテストを足す。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する（anti-patterns.md の更新 2.1 の後に通る）

## 2. anti-patterns.md

- [x] 2.1 4カテゴリそれぞれの「計測の目安」を、Decision 1 の閾値表（`| ID | 条件 | 手前 |`）と、表の下の補足（何を見送り候補とするか。例: G3 はメニュー・モーダルなら見送り）に書き直す。「大きい」「1〜2」などの曖昧な言い方が残っていないことを grep で確認する。measure.js で測れない兆候（入れ子、二重の区切り、意味の重複したアイコン など）は「計測で測れない兆候」として残す
- [x] 2.2 冒頭の説明に、閾値の判定は `metrics.mjs judge` で行うこと、閾値を超えた項目は必ず指摘か見送り（理由付き）にすること、超えていなくてもスクショとコードで示せる兆候は指摘してよいことを書く
- [x] 2.3 末尾に「重大度と確信度」の節を作り、Decision 5 の採点表、確信度の基準（spec の高・中・低）、並び順（重大度 → 確信度 → カテゴリの順）を書く

## 3. ui-reviewer.md

- [x] 3.1 frontmatter の tools に `Bash` を足し、絶対ルールに「Bash で実行してよいのは `node .claude/skills/ui-review/fixtures/metrics.mjs judge ...` だけ」を足す（Decision 4）
- [x] 3.2 mode: review の手順に、計測の後で `judge before .ui-review-tmp` を実行すること、検出では「超え」の閾値をすべて扱うこと、優先順位付けを採点表と並び順に従って行うことを書く。「計測値の読み方」の「計測値だけで指摘を出さない」は残す
- [x] 3.3 review の返却フォーマットに「閾値判定」の節を足し、指摘の見出しを「指摘（重大度スコア順）」にして、各指摘に重大度・確信度・関係する閾値の3行を足す（Decision 6）
- [x] 3.4 mode: verify に `judge after .ui-review-tmp` を実行すること、直したカテゴリの閾値が「超え」のままなら、タスク判定で「要修正」にするか OK とする理由を書くことを足す。verify の返却フォーマットのタスク別判定の例にも反映する

## 4. SKILL.md

- [x] 4.1 レビューフローの手順2に、レポートの順（重大度スコア順）のまま聞くこと、`question` の先頭に `【重大度 <n>/9・確信度 <高|中|低>】` を付けることを足す。件数を絞らないことは今のまま
- [x] 4.2 検証フローの手順4に、merge の後で `node .claude/skills/ui-review/fixtures/metrics.mjs judge .ui-review-tmp/after-metrics.json` を実行して出力を控えること、手順6の結果報告で差分表の下に「閾値判定（After）」として載せることを足す。judge を実行できない場合は理由を伝える

## 5. README

- [x] 5.1 `README.md` と `README.en.md` の `/ui-review` の説明に、指摘に重大度スコアと確信度が付き、重大度の高い順に聞かれること、閾値で判定していることを足す。構成欄の `metrics.mjs` の説明に judge を足す。日英で内容が一致することを節ごとに読み比べて確認する

## 6. 確認

- [x] 6.1 `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 6.2 `openspec validate add-ui-review-severity-scoring --strict` が通ることを確認する
- [ ] 6.3 （ユーザーが実行）導入先のアプリで `/ui-review <画面名>` を実行し、レポートに閾値判定の節と、各指摘の重大度・確信度があり、相談が重大度の高い順に `【重大度 n/9・確信度 x】` 付きで出ることを確認する。同じ画面をもう一度 review し、閾値判定の表が一致することも確認する。実装担当はこのタスクにチェックを付けない
