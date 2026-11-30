# Proposal

## Why

`anti-patterns.md` の「計測の目安」は「`areaRatio` が大きい」「`kinds` が1〜2」「見える箱の数に近い」のように数値の境目が無く、同じ計測値でも ui-reviewer が指摘するかどうかが実行ごとにぶれる。また指摘の並び順は「影響が大きい順」の一文だけで採点基準が無く、どれから直すべきかの根拠も、指摘の確からしさも利用者に伝わらない（PBI-4）。PBI-3 で計測値そのものは固定スクリプトで再現できるようになったので、次は「その値をどう判定し、どう優先づけるか」を固定する。

## What Changes

- `anti-patterns.md` の4カテゴリそれぞれに、`measure.js` の出力キーで書いた数値の閾値表（ID・条件・「手前」の範囲）を置く。例: R1 `borderRadius.ge8.areaRatio >= 0.30`。`measure.js` は変えない（VERSION 1 のまま）。
- `metrics.mjs` に `judge` コマンドを足し、計測値と閾値を機械的に比べて、閾値ごと・ビューポートごとに「超え / 手前 / —」を Markdown の表で出す。閾値はスクリプトの定数に置き、`anti-patterns.md` の表と一致することをテストで確かめる。
- ui-reviewer に Bash を足し、review / verify で `judge` を実行させる（実行してよいのは `judge` だけ、と絶対ルールに書く）。閾値を超えた項目は必ず調べ、指摘にするか、理由付きの「見送り」としてレポートに残す。閾値を超えていなくても、スクショとコードで示せる兆候は従来どおり指摘してよい。
- 各指摘に確信度（高/中/低）を付ける。高 = 関係する閾値をすべてのライトのビューポートで超えていて、スクショとコードでも確認できた。中 = 計測で測れない兆候をスクショとコードで確認できた、または一部のビューポートでだけ超えている。低 = 「手前」にとどまる、ダークでだけ起きる、または判断が好みに寄る。
- 各指摘に重大度スコアを付ける。影響範囲・ファーストビュー・操作の妨げの3軸をそれぞれ0〜3点で採点し、合計（0〜9）とする。各軸に1行の根拠を添える。
- レポートの指摘は重大度スコアの高い順（同点は確信度の高い順、それも同じならカテゴリの順）に並べる。メイン側はこの順に AskUserQuestion で聞き、質問文の先頭に `【重大度 7/9・確信度 高】` を付ける。件数は絞らない。
- verify でも After の計測値に `judge` を実行し、差分表と一緒に結果報告に載せる。直したはずのカテゴリが閾値を超えたままでも自動で「要修正」にはせず、ui-reviewer が判断の根拠に使う（OK とするなら、超えたままでよい理由を書く）。
- `README.md` / `README.en.md` の `/ui-review` の説明と構成欄を合わせて更新する。

## Capabilities

### New Capabilities

- `ui-review-scoring`: `/ui-review` の指摘を数値の閾値で判定し、各指摘に重大度スコアと確信度を付けて、その順に相談する振る舞い。

### Modified Capabilities

（なし）— `ui-review-metrics` の要件（計測の手順・保存・差分表）は変えない。verify の結果報告に閾値判定の表が加わるが、これは `ui-review-scoring` の要件として書く。

## Impact

- 変更: `.claude/skills/ui-review/fixtures/metrics.mjs`（`judge` と閾値の定数を追加）、`.claude/skills/ui-review/anti-patterns.md`（閾値表、重大度と確信度の基準）、`.claude/agents/ui-reviewer.md`（tools に Bash、judge の実行、採点と並び順、返却フォーマット）、`.claude/skills/ui-review/SKILL.md`（相談の順番と表示、verify の judge）、`README.md` / `README.en.md`
- 追加: `tests/ui-review-metrics/judge.test.mjs`（judge の判定と、`anti-patterns.md` との一致のテスト）
- `measure.js` は変えないので、既に起票された change の `before-metrics.json` もそのまま `judge` にかけられる。
- ui-reviewer が Bash を持つようになる。実行できるコマンドの制限は指示で守らせるもので、権限の仕組みでは縛らない（design.md の Risks 参照）。
- PBI-3 の design.md で Non-Goal としていた「閾値による自動判定」を、この change で導入する。ただし判定は「必ず検討する対象」を決めるだけで、指摘にするかどうかは引き続き ui-reviewer がスクショとコードで判断する。
