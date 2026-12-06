# Proposal

## Why

`ui-reviewer` を改良しても、精度が上がったかを数値で判定できない。評価用見本は AI 版（`tests/ui-review-fixtures/sample-app/`）と丁寧版（`careful-app/`）があるが、評価は毎回手で `ui-reviewer` を呼び、結果を `evaluation.md` に手で書いている。正解は丁寧版の README の表（罠 T1〜T13）にしか無く、AI 版には機械で読める正解が無い。1回ずつの実行のぶれも測れていない（PBI-21）。

## What Changes

- 各見本のディレクトリに、機械で読める正解リスト `answer-key.json` を置く。期待する指摘（`expected`）と、指摘に出たら誤検出とする罠（`traps`）を、カテゴリと「当たりとみなす `file:行範囲`」付きで書く。見本の起動情報（画面名・主なファイル・`serve.mjs` に渡す引数）も持たせる。
  - AI 版: 意図して入れた2つ（先頭の紫青グラデーション、body の一律の中央寄せ）を `expected` に、`traps` は空。
  - 丁寧版: README の罠 T1〜T13 を `traps` に、`expected` は空。README の表は人向けに残し、ID で対応させる。
- `tests/ui-review-fixtures/*/answer-key.json` があるディレクトリを、自動で評価の対象にする（PBI-27 の見本は置くだけで対象に入る）。`.ui-review/project.md` の画面一覧への追記は要らない。
- 実行コマンド `run.mjs`: 対象の見本ごとに空きポートでサーバーを起動し、`claude -p` で `ui-reviewer`（mode: review）を N 回当て、レポートを `tests/ui-review-eval/results/<ラベル>/<見本>/run-<n>.md` に保存する。評価ではプレビュー撮影を省略させ、見本の README・正解リスト・過去の結果を読ませない。モデルを引数で固定でき、ラベルの `meta.json` にモデル・コミット・`ui-reviewer.md` と `anti-patterns.md` のハッシュ・回数・日時を記録する。
- 集計コマンド `score.mjs`: 保存したレポートだけを読み（LLM を使わない）、指摘 F の原因箇所・症状の該当コードの `file:line` を正解リストの範囲と照合して、見本ごと・カテゴリ別の再現率と誤検出率を出す。
  - 再現率 = 指摘に出た `expected` の数 ÷ `expected` の数。誤検出率 = 指摘 F に出た罠の数 ÷ 罠の数（落とした指摘 D に出た罠は数えない）。複数回なら回ごとの値の平均（と最小・最大）。
  - ぶれ: 1回以上出た項目のうち全回で出た項目の割合と、項目ごとの検出回数（例 2/3）。
  - どれにも当たらない指摘は「未分類」として一覧に出す（率には入れない）。
  - 結果を `summary.json` と表で出す。
- 比較コマンド `score.mjs compare <ラベルA> <ラベルB>`: カテゴリ別の差分表を出す。モデル・回数が違うときは警告を出す。
- 補助の合否ゲートとして `claude plugin eval` のケースを `tests/ui-review-eval/plugin-eval/` に置き、プラグインを一時ディレクトリにコピーして `evals/` を足してから実行するスクリプトを用意する（配布物には含めない）。GitHub Actions に手動実行（`workflow_dispatch`）のワークフローを置き、`run.mjs` → `score.mjs` と plugin eval を回して結果を artifact に残す。
- この change の中で、2見本 × 3回の実測を基準値（ラベル `baseline`）として保存する（費用の見積もりを示して了解を取ってから実行）。

## Capabilities

### New Capabilities

- `ui-review-eval`: 評価用見本の正解リスト、見本への `ui-reviewer` の繰り返し実行、レポートと正解リストの照合によるカテゴリ別の再現率・誤検出率・ぶれの集計、ラベル間の比較、CI での手動実行。

### Modified Capabilities

（なし。`ui-reviewer` のレポート形式・検出の手順、配布物の範囲は変えない）

## Impact

- 追加: `tests/ui-review-fixtures/sample-app/answer-key.json`、`tests/ui-review-fixtures/careful-app/answer-key.json`、`tests/ui-review-eval/`（`run.mjs`、`score.mjs`、`plugin-eval/`、`results/baseline/`、テスト）、`.github/workflows/ui-review-eval.yml`
- 変更: `tests/ui-review-fixtures/careful-app/README.md`（正解リストの場所の案内）、`README.md` / `README.en.md`（評価の回し方）、`.ui-review/project.md`（見本の起動情報の正は `answer-key.json` である旨）
- 変わらないもの: `plugins/de-ai-ui/` の配布物（`evals/` を置かない）、`ui-reviewer.md` と `anti-patterns.md`、レポートの返却フォーマット
- 依存: 実行には Claude Code の CLI と認証（CI では `ANTHROPIC_API_KEY` の secret、Linux ランナー）が要る。集計・比較は Node.js 標準だけで動く。
- 費用: `run.mjs` と CI の実行は1回ごとに LLM の費用がかかる。PR ごとの自動実行はしない。
