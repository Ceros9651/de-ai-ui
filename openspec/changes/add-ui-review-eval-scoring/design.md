# Design

## Context

- 見本: AI 版 `tests/ui-review-fixtures/sample-app/`（PBI-29 で軽量化。意図した問題は先頭の紫青グラデーションと body の一律の中央寄せの2つだけ。`styles.css` 冒頭のコメントに明記）、丁寧版 `careful-app/`（罠 T1〜T13 が README の表にある）。どちらも `sample-app/serve.mjs <port> [dir] [--source-attr]` で配信する。AI 版だけ `--source-attr` で `data-insp-path` を付ける。
- `ui-reviewer` のレポート（`plugins/de-ai-ui/agents/ui-reviewer.md` の「返却フォーマット」）は Markdown。指摘は `### F<n>: …` の下に `- カテゴリ:`、`- 原因箇所: <path:line>, …`、`- 症状:` の `S<n>: … — <path:line>（由来）` を持つ。落とした指摘は `## 落とした指摘` の下の `### D<n>:` で、`- 原因箇所:` を持つ。
- 過去の評価（`openspec/changes/archive/2026-12-01-add-ui-review-falsification-pass/evaluation.md`）は、Agent ツールで直接呼び、プレビュー撮影を省略させ、丁寧版の README を読ませない条件で行っていた。この条件を引き継ぐ。
- `claude plugin eval` の制約（公式ドキュメント plugin-evals で確認）: grader は合否だけ（regex / tool_used / tool_order / file_exists / llm / baseline）で自前のスクリプトで採点できない。評価ディレクトリはプラグインの下の相対パスに限る。プラグインの MCP サーバーは既定で起動せず、`--mocks off` か `--allow-real-servers` と `--allow-tools` が要る。ネイティブ Windows では Bash を許可した実行は拒否される（WSL2 / Linux が要る）。CI では `--trust-plugin`、`--no-publish`、`ANTHROPIC_API_KEY` が要る。
- 配布物の範囲は spec `plugin-distribution` で、開発用ファイルを含めないと決まっている。

## Goals / Non-Goals

**Goals:**

- 集計は決定的（同じレポートから常に同じ数値）で、Node.js 標準だけで動き、`node --test` で確かめられる。
- 実行と集計を分け、保存済みのレポートの再集計、手で回したレポートの集計、照合ロジックを直した後の再集計ができる。

**Non-Goals:**

- 見本の追加（PBI-27）。AI 版のカテゴリの少なさはこの change では補わない。
- `ui-reviewer` のレポート形式・検出手順の変更。
- 指摘の文章の質（案の良し悪し、出典の正しさ）の評価。数えるのは「どの原因に当たったか」だけ。
- PR ごとの自動実行。

## Decisions

### 1. ファイル配置

```
tests/ui-review-fixtures/<見本>/answer-key.json   正解リスト（これがあるディレクトリが対象）
tests/ui-review-eval/
  run.mjs            実行（ui-reviewer を N 回当ててレポートを保存）
  score.mjs          集計（score <ラベル> / compare <A> <B>）
  lib/               照合・パース・集計の関数（テスト対象）
  plugin-eval/       claude plugin eval のケースのひな形と組み立てスクリプト
  results/<ラベル>/
    meta.json        モデル・コミット・ハッシュ・回数・日時・各回の成否
    <見本>/run-<n>.md  レポートの原文（失敗した回は run-<n>.error.txt）
    summary.json     集計結果（score が書く）
  *.test.mjs
.github/workflows/ui-review-eval.yml  workflow_dispatch のみ
```

既存のテストのコマンド `node --test "tests/ui-review-metrics/*.test.mjs"` とは別に、`node --test "tests/ui-review-eval/*.test.mjs"` を足す（project.md のテストのコマンドにも並べる）。

代替案: `plugins/de-ai-ui/evals/` に置く → 配布物に入るので採らない（Decision 6）。

### 2. 正解リストの形式（answer-key.json）

```json
{
  "schemaVersion": 1,
  "screen": "home-careful",
  "files": ["tests/ui-review-fixtures/careful-app/index.html", "tests/ui-review-fixtures/careful-app/styles.css"],
  "serve": { "args": ["tests/ui-review-fixtures/careful-app"] },
  "expected": [],
  "traps": [
    {
      "id": "T8",
      "category": "飾りアイコン",
      "title": "明細の行の、カテゴリを示す色付きの丸の単色アイコン",
      "locations": [
        { "file": "tests/ui-review-fixtures/careful-app/index.html", "lines": [60, 95] },
        { "file": "tests/ui-review-fixtures/careful-app/styles.css", "lines": [40, 52] }
      ]
    }
  ]
}
```

- `serve.args` は `serve.mjs` のポートの後ろに付ける引数（AI 版は `["--source-attr"]`）。ポートは `run.mjs` が空きを選ぶ。
- `category` は `ui-reviewer` のカテゴリの語（角丸カード / 飾りアイコン / グラデ・影 / 均一な余白と中央寄せ / タイポグラフィ / 文言 / アニメーション / ライブラリ既定値 / 方針違反 / コントラスト）に限り、読み込み時に検査する。カテゴリ別の率は**項目の**カテゴリで数える（レポート側のカテゴリの付け方の揺れに引きずられないため）。
- `locations` の行範囲は、実装のときに見本のファイルを読んで決める。トークンの定義行と使っている行の両方など、正しく指摘したときに原因箇所・該当コードとして書かれうる位置をすべて入れる。罠同士・expected 同士で範囲が重なってよいが、重なりは単体テストで警告として一覧に出し、意図したものか確かめる。
- 罠の ID・タイトルは README の表と合わせ、README には「機械で読める正は answer-key.json」と書く。README の表との件数・ID の一致は単体テストで確かめる。

代替案: YAML（依存が増える）、README の表の解析（書式に縛られ壊れやすい）→ 採らない。

### 3. 照合（決定的）

1. レポートを `^### F\d+:` と `^### D\d+:` の見出しで区切り、各ブロックから `- カテゴリ:` と、`- 原因箇所:` の行と `S<n>:` の行の位置を取り出す。位置は `path:line`、`path:line:col`、`path:line-line` を受け付け、パスはリポジトリ直下からの相対にそろえる（`./`、絶対パス、`\` を正規化）。
2. 位置が項目の `locations` のどれかの範囲に入れば、そのブロックはその項目に当たる。1つのブロックが複数の項目に当たってよい（根本原因でまとめた指摘が、2つの expected を同時に含むことがある）。
3. 項目ごとに、F に当たったか（検出・誤検出）、D にだけ当たったか（見送り。誤検出に数えない）を決める。
4. どの項目にも当たらない F は未分類。D はどれにも当たらなくても一覧に出さない（率に関係しないため）。
5. レポートに `## 指摘` の節が無い、または F も「落とした指摘」節も読めないときは、その回をパース失敗として扱い、回数に含めない（失敗として数える）。

代替案: LLM による対応付け（判定自体がぶれ、費用がかかる）→ 採らない。照合で取りこぼしたものは未分類の一覧に出るので、人が見て `locations` を広げる運用にする。

### 4. 指標

- 回ごとに、見本 × カテゴリで `recall = 当たった expected / expected`、`fpRate = F に当たった罠 / 罠`。分母が 0 のカテゴリは `null`（表では「—」）。見本全体の値も同じ式で出す。
- 複数回: 成功した回の平均・最小・最大。
- ぶれ: 項目ごとの当たった回数（`hits / 成功した回`）。見本ごとに「1回以上当たった項目のうち全回で当たった項目の割合」（1回以上当たった項目が無ければ `null`）。
- `summary.json` に回ごと・平均・ぶれ・未分類・失敗の回を全部入れ、標準出力には見本ごとのカテゴリ別の表と、項目ごとの回数、未分類の一覧を出す。

### 5. 実行（run.mjs）

- 引数: `--label <名前>`（必須）、`--runs <n>`（既定 3）、`--model <モデル>`（既定は CLI の既定。meta に実際の値を記録）、`--fixture <名前>`（繰り返し可。省略時は全部）、`--max-budget-usd <額>`（1回あたり。`claude -p --max-budget-usd` に渡す）。既存のラベルのディレクトリがあれば上書きせずに止める。
- 見本ごとに `serve.mjs` を空きポートで子プロセスとして起動し、200 が返るまで待ってから回し、終わったら止める。見本と回は**順に**回す（`ui-reviewer` は `.ui-review-tmp/` に決まった名前で書くので、並列にすると上書きし合う）。
- 各回は `claude -p --plugin-dir plugins/de-ai-ui --agent de-ai-ui:ui-reviewer --output-format json` で、入力（mode: review、画面名と URL、主なファイル）と評価の条件（プレビュー撮影の省略、`tests/ui-review-fixtures/*/README.md`・`answer-key.json`・`tests/ui-review-eval/` と過去の evaluation を読まない）をプロンプトで渡す。最終メッセージ（JSON の `result`）をそのまま `run-<n>.md` に保存する。ツールは `--allowed-tools` で `ui-reviewer.md` の tools と `Bash(node *metrics.mjs*)` に絞る。
  - `--agent` で直接起動できない、またはプラグインの MCP が読み込まれないと分かった場合は、メインのプロンプトで Agent ツールに `de-ai-ui:ui-reviewer` を呼ばせ、返ったレポートを手を加えず出力させる形に替える（実装の最初に1回だけ試して決める。採った形を README に書く）。
- `meta.json`: `label`、`model`、`commit`（`git rev-parse HEAD` と未コミットの変更の有無）、`ui-reviewer.md` と `anti-patterns.md` の sha256、`runs`、`startedAt` / `finishedAt`、見本ごと・回ごとの成否と所要時間と費用（JSON 出力に `total_cost_usd` があれば）。
- 終わったら `score.mjs score <ラベル>` を呼んで表を出す。

代替案: `claude plugin eval` を実行の主にする → レポート本文の取り出しが文書化されておらず、Windows で動かず、カテゴリ別の率を出せないので補助に回す（ユーザーと合意済み）。

### 6. plugin eval の合否ゲート（補助）

- ケースのひな形は `tests/ui-review-eval/plugin-eval/cases/<見本>/` に置く。組み立てスクリプト `plugin-eval/assemble.mjs` が、`plugins/de-ai-ui` を一時ディレクトリにコピーし、`evals/<見本>/prompt.md` と `graders/*.md` を書き出す。grader の内容（期待する指摘と罠の一覧）は answer-key.json から生成して、正解リストと食い違わないようにする。
- grader: (a) `regex` でレポートの骨格（`## 指摘`、`## 落とした指摘` の節）がある、(b) `llm` で expected のそれぞれが指摘にある / 罠のどれも指摘（F）になっていない。見本のサーバーは組み立てスクリプトが起動してから `claude plugin eval <一時ディレクトリ> --trust-plugin --no-publish --ablation none --mocks off --allow-tools "mcp__plugin_de-ai-ui_playwright__*" "Bash(node:*)" --runs <n> --max-cost-usd <額>` を呼ぶ（scaffold での常駐起動は文書に無いため使わない）。
- 数値の比較には使わない。目的は「plugin として読み込んだ状態で ui-reviewer が動き、大きく外れていない」ことの確認。

### 7. CI

- `.github/workflows/ui-review-eval.yml`: `workflow_dispatch` のみ。入力は `label`（既定 `ci-<run番号>`）、`runs`（既定 3）、`model`、`max_cost_usd`、`plugin_eval`（真偽）。`ubuntu-latest`、Node 20、Claude Code CLI の導入、`npx playwright install --with-deps chromium`、secret `ANTHROPIC_API_KEY`。
- `run.mjs` → `score.mjs` の後、`plugin_eval` が真なら Decision 6 を実行。`tests/ui-review-eval/results/<ラベル>/` と plugin eval の結果を artifact にする。結果をリポジトリに commit はしない（基準値として残したいものは、artifact から取り出して PR で commit する）。

### 8. 基準値

- 実装と単体テストの後、2見本 × 3回の費用の見積もり（1回の review の実績値から）を示し、了解を得てから `run.mjs --label baseline --runs 3` をローカルで実行する。未分類に出た指摘を見て、正当な見逃し（`locations` の範囲の取りこぼし）なら answer-key.json を直して再集計する（レポートは取り直さない）。直した内容と最終の数値を `tests/ui-review-eval/results/baseline/` と README に残す。

## Risks / Trade-offs

- [指摘の原因箇所が、正解リストの範囲の外の行を指す（同じ原因を別の行で示す）] → 未分類の一覧で人が気付けるようにし、基準値の実測で範囲を調整する。範囲を広げすぎると別の原因まで当たりにするので、範囲は原因の行の塊に限る。
- [レポート形式が将来変わると照合が壊れる] → パース失敗を回の失敗として明示し、黙って 0 にしない。パーサーの単体テストに、返却フォーマットどおりの見本レポートを使う。
- [AI 版の expected が2件だけで、カテゴリ別の再現率は2カテゴリしか出ない] → 既知の制約。PBI-27 で見本を足せば自動で広がる。
- [LLM の実行は費用がかかり、ぶれも大きい] → 回数と1回あたりの予算を引数にし、CI は手動起動だけにする。比較ではモデル・回数の違いを警告する。
- [`.ui-review-tmp/` を使い回すため、前の回のファイルが残る] → 各回の前に `run.mjs` が `.ui-review-tmp/` を空にする（利用者の作業中のファイルを消さないよう、実行前に中身があれば止めて知らせ、`--clean-tmp` を付けたときだけ消す）。
- [plugin eval の `--allow-tools` のパターンや `--mocks off` での Playwright MCP の起動は、文書の例からの推測] → 組み立てスクリプトを実装するときに Linux（CI）で1回確かめ、動いた形を README に書く。動かなければ plugin eval のゲートは CI から外し、その旨を書く（数値の集計は run.mjs だけで成り立つ）。

## Migration Plan

- 追加だけなので移行は不要。`.ui-review/project.md` の画面一覧の home / home-careful の行は、手で `/ui-review` を回す用途に残す（評価の起動情報の正は answer-key.json）。
