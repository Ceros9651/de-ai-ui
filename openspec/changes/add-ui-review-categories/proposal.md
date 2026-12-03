# Proposal

## Why

`/ui-review` の検出カテゴリは、角丸カード・飾りアイコン・グラデと影・均一な余白と中央寄せの4つで、どれも見た目に関するもの。そのため、AI っぽさの大きな兆候のうち、汎用的な文言（「シームレスに」「簡単に〜できます」、空状態の決まり文句）、タイポグラフィの既定値（Inter のまま、全部 semibold、見出しの字間が一律）、UI ライブラリの既定テーマの放置（shadcn / MUI）、一律のフェードインやホバーアニメーションを拾えない（PBI-11）。ライブラリ既定値は、直す場所が画面やトークンではなくライブラリのテーマ設定になるので、指摘の層としても区別したい。

## What Changes

- `anti-patterns.md` に4カテゴリを足す。どれも「兆候」「閾値（計測の目安）」「置き換えの方向」を持つ。節番号は既存4つの後ろ（5〜8）。
  - **5. タイポグラフィ**: 閾値 Y1（文字の大半が既定のフォント Inter / Roboto / Geist / Poppins）、Y2（太さ 600 以上が文字面積の半分以上）、Y3（見出し h1〜h3 の字間が全部同じ負の値）。
  - **6. 文言**: 閾値なし（計測で測れない兆候）。日本語と英語の決まり文句の例を挙げ、リストと一致しただけでは指摘しないと明記する。
  - **7. アニメーション**: 閾値 A1（同じ登場アニメーションが3要素以上）、A2（hover で transform する要素が3つ以上）、A3（transition を持つ要素が5つ以上で、その半分以上が `transition: all`）。既存の「3. 紫青グラデ・影」にある「hover で浮き上がる」兆候はこちらへ移す。
  - **8. ライブラリ既定値**: 閾値なし。`package.json` の依存とテーマ設定（`createTheme`、shadcn の `components.json` と `globals.css` の CSS 変数など）を既定値と照合する目安を書く。
- 指摘の **層** に「テーマ」（UI ライブラリのテーマ設定）を足し、最上流に置く（テーマ → トークン → 共通部品 → 画面固有）。カテゴリと層は独立で、角丸など他カテゴリの指摘でも原因がテーマ設定なら層は「テーマ」。起票する tasks.md の並びにも反映する。
- `measure.js` を VERSION 2 にし、`typography.fontFamily`・`typography.letterSpacing`（見出し）と `motion.*` を出す。撮影の安定化で止めた animation / transition の元の値を読むため、計測中だけ停止用の CSS を無効にして戻す。hover の transform は CSSOM の `:hover` ルールから数え、読めないスタイルシートの数も出す。
- `metrics.mjs` の `THRESHOLDS` に Y1〜Y3・A1〜A3 を足し、表との一致テストと判定テストを足す。
- 根拠の例外: アニメーションの指摘は、スクショの代わりに計測値（`motion.*`）とコードを根拠にしてよい（撮影時は動きを止めているため）。プレビューは「画像なし」。
- 文言の案は、画面とコードにある事実（件数、機能名、次の操作）だけで書いた例文を出し、分からない事実は `<〇〇>` の穴にする。プレビューは「画像なし」。
- 閾値を持たないカテゴリ（文言・ライブラリ既定値）の確信度は「中」までとする。
- `ui-reviewer.md` の返却フォーマットのカテゴリ一覧・層の一覧、同点時のカテゴリの並び順（角丸カード → 飾りアイコン → グラデ・影 → 均一な余白と中央寄せ → タイポグラフィ → 文言 → アニメーション → ライブラリ既定値 → 方針違反 → コントラスト）を更新する。
- README（日英）・`SKILL.md` の説明のカテゴリを更新する。
- 評価用見本を更新する: AI 版（`sample-app`）に新カテゴリの兆候を入れ、丁寧版（`careful-app`）に新カテゴリの罠を足す。

## Capabilities

### New Capabilities

（なし）

### Modified Capabilities

- `ui-review-scoring`: 閾値を持つカテゴリにタイポグラフィ・アニメーションを足し、文言・ライブラリ既定値は閾値なし（確信度は中まで）とする。同点時のカテゴリの並び順を更新する。
- `ui-review-findings`: 層に「テーマ」を足し、tasks.md の並びをテーマ → トークン → 共通部品 → 画面固有にする。アニメーションの症状はスクショの代わりに計測値を根拠にしてよい。
- `ui-review-metrics`: 計測にフォント・字間・動きの指標を足し、撮影の安定化で止めた動きの元の値を計測中だけ読めるようにする。
- `ui-review-falsification`: AI 版で指摘として残るべき問題に新カテゴリを含める。

## Impact

- 変更: `.claude/skills/ui-review/anti-patterns.md`、`.claude/agents/ui-reviewer.md`、`.claude/skills/ui-review/SKILL.md`、`.claude/skills/ui-review/fixtures/measure.js`（VERSION 2）、`.claude/skills/ui-review/fixtures/metrics.mjs`、`tests/ui-review-metrics/*`、`tests/ui-review-fixtures/sample-app/*`、`tests/ui-review-fixtures/careful-app/*`、`README.md`、`README.en.md`、`.claude/skills/ui-review/project.md`（サンプルの説明）
- 計測のバージョンが上がるので、既存 change の `before-metrics.json`（VERSION 1）と新しい after を diff すると、`metrics.mjs diff` がバージョン違いを警告する（既存の仕組み）。新しい指標は Before 側に無いので差分表で「—」になる。
- 変わらないもの: 撮影の安定化（`stabilize.js`）、プレビュー注入、反証・採点の仕組み、既存の閾値 R / I / G / S の値。
