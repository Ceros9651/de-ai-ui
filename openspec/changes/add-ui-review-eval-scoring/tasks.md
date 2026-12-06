# Tasks

## 1. 正解リスト

- [ ] 1.1 `tests/ui-review-eval/lib/answer-key.mjs` に、`tests/ui-review-fixtures/*/answer-key.json` の探索と読み込み・検査（必須項目、ID の重複、カテゴリの語、`locations` の形、ファイルの存在と行数の範囲）を実装し、誤りのある見本と項目を示して失敗することを `tests/ui-review-eval/answer-key.test.mjs` で確かめる（`node --test "tests/ui-review-eval/*.test.mjs"` が通る）
- [ ] 1.2 AI 版 `tests/ui-review-fixtures/sample-app/answer-key.json` を書く（expected: 先頭の紫青グラデーション＝グラデ・影、body の一律の中央寄せ＝均一な余白と中央寄せ。`locations` は `styles.css` と `index.html` を読んで原因の行の塊で決める。`serve.args` は `["--source-attr"]`）。1.1 の検査が通ることを確かめる
- [ ] 1.3 丁寧版 `tests/ui-review-fixtures/careful-app/answer-key.json` を書く（traps: README の T1〜T13 を同じ ID・カテゴリで。expected は空）。README の表と ID・件数が一致すること、範囲の重なりの一覧を出して意図どおりか確かめるテストを足し、通ることを確かめる
- [ ] 1.4 `careful-app/README.md` に「機械で読める正は answer-key.json。罠を変えたら両方を直す」を、`.ui-review/project.md` に評価の起動情報の正は answer-key.json である旨と、テストのコマンドに `node --test "tests/ui-review-eval/*.test.mjs"` を足す。記述どおりのコマンドが通ることを確かめる

## 2. 集計（score.mjs）

- [ ] 2.1 `lib/parse-report.mjs`: レポートの F / D ブロックからカテゴリ・原因箇所・症状の位置を取り出し、パスを正規化する（`path:line` / `path:line:col` / `path:line-line`、`./`・絶対パス・`\`）。返却フォーマットどおりの見本レポート（`tests/ui-review-eval/testdata/`）と、節の無い壊れたレポートでパース失敗になることを単体テストで確かめる
- [ ] 2.2 `lib/match.mjs` と `lib/metrics.mjs`: 照合（F / D の当たり、1ブロックが複数項目に当たる、未分類）と指標（見本 × カテゴリの再現率・誤検出率、分母0は null、回の平均・最小・最大、項目ごとの回数、全回で当たった割合、失敗の回の除外）を実装し、spec のシナリオ（AI 版の再現、罠を D にだけ出した、罠を F に出した、未分類、3回中1回だけの罠）をそれぞれ単体テストにして通ることを確かめる
- [ ] 2.3 `score.mjs score <ラベル> [--fixture <名前>]`: `results/<ラベル>/` を読んで `summary.json` を書き、見本ごとのカテゴリ別の表・項目ごとの回数・未分類の一覧・失敗の回を出す。testdata の結果ディレクトリで出力と `summary.json` を確かめるテストを足し、通ることを確かめる
- [ ] 2.4 `score.mjs compare <A> <B>`: 見本ごと・カテゴリ別の前後と差の表を出し、モデル・回数・正解リストの内容（ハッシュ）が違えば表の前に警告を出す。testdata の2ラベルでテストし、通ることを確かめる
- [ ] 2.5 README（日英）に評価の節を足す（正解リストの書き方と置き場所、`score` / `compare` の使い方と指標の定義、未分類を見て `locations` を直す運用）。記述どおりに testdata で `score` / `compare` が動くことを確かめる

## 3. 実行（run.mjs）

- [ ] 3.1 `run.mjs` の骨組み: 引数（`--label`・`--runs`・`--model`・`--fixture`・`--max-budget-usd`・`--clean-tmp`）、既存ラベルでの停止、`.ui-review-tmp/` に中身があり `--clean-tmp` が無いときの停止、見本ごとの空きポートでの `serve.mjs` 起動と 200 待ち・終了、`meta.json` の記録（モデル・コミットと未コミット変更の有無・2ファイルの sha256・回数・日時・回ごとの成否）。`claude` の呼び出しを差し替えられるようにし、偽の呼び出しで「2回目の失敗を記録して3回目を続ける」「レポートが run-<n>.md、失敗が run-<n>.error.txt に残る」をテストで確かめる
- [ ] 3.2 `claude -p --plugin-dir plugins/de-ai-ui --agent de-ai-ui:ui-reviewer` で1回だけ起動できるかを、AI 版に対して途中で打ち切れる小さな確認（`--max-budget-usd` を低く、または最初の撮影まで）で試す。プラグインの Playwright MCP が使えて最終メッセージがレポートになるかを確かめ、だめなら Agent ツール経由の形に替える（design の Decision 5）。採った形とプロンプト（プレビュー撮影の省略、README・answer-key.json・評価結果を読まない指示、`--allowed-tools`）を run.mjs に入れる
- [ ] 3.3 README（日英）に `run.mjs` の使い方・必要なもの（Claude Code CLI と認証、Node.js）・費用の注意・順に回す理由を足す

## 4. plugin eval の合否ゲートと CI

- [ ] 4.1 `tests/ui-review-eval/plugin-eval/assemble.mjs`: プラグインを一時ディレクトリにコピーし、answer-key.json から見本ごとの `evals/<見本>/prompt.md` と `graders/`（regex で節の骨格、llm で expected が指摘にある・罠が F にない）を生成する。生成物の内容と、`plugins/de-ai-ui/` に何も書かないことを単体テストで確かめ、`claude plugin validate` を一時ディレクトリに対して通す
- [ ] 4.2 assemble.mjs に、見本のサーバー起動と `claude plugin eval <一時ディレクトリ> --trust-plugin --no-publish --ablation none --mocks off --allow-tools ... --runs <n> --max-cost-usd <額>` の呼び出しを足す（Windows では Bash 許可の実行が拒否されるため、ローカルでは実行せずコマンドの組み立てを単体テストで確かめる）
- [ ] 4.3 `.github/workflows/ui-review-eval.yml` を `workflow_dispatch` のみで作る（入力 label / runs / model / max_cost_usd / plugin_eval、ubuntu-latest、Claude Code CLI と Playwright の Chromium の導入、secret `ANTHROPIC_API_KEY`、results と plugin eval の結果を artifact に）。`on:` に push / pull_request が無いことを確かめ、actionlint があれば通す
- [ ] 4.4 【ユーザー】リポジトリの secret に `ANTHROPIC_API_KEY` を登録し、ワークフローを runs=1・低い max_cost_usd で手動起動して、artifact にレポートと summary.json が残ることと plugin eval のゲートが動くことを確かめる。動かなかったら結果を共有してもらい、plugin eval のゲートを外すかを決める
- [ ] 4.5 README（日英）に CI の手動実行の手順（secret、入力、費用の上限、artifact から基準値を commit する手順）を足す

## 5. 基準値の実測

- [ ] 5.1 3.2 の1回の実績から 2見本 × 3回の費用と時間の目安を出してユーザーに伝え、承認を得てから `node tests/ui-review-eval/run.mjs --label baseline --runs 3` を実行する（承認が無ければ実行しない）
- [ ] 5.2 `score.mjs score baseline` の未分類の一覧を見て、範囲の取りこぼしなら answer-key.json の `locations` を直して再集計する（レポートは取り直さない）。直した内容と最終の数値（カテゴリ別の再現率・誤検出率・ぶれ）を README の評価の節に書き、`results/baseline/` を commit 対象にする
- [ ] 5.3 `node --test "tests/ui-review-eval/*.test.mjs"` と `node --test "tests/ui-review-metrics/*.test.mjs"` と `openspec validate add-ui-review-eval-scoring --strict` がすべて通ることを確かめる
