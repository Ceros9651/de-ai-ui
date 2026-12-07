# Design

## Context

- PBI-21 の仕組み（spec `ui-review-eval`）: `tests/ui-review-fixtures/<見本>/answer-key.json` があるディレクトリが自動で対象に入る。`run.mjs --label <L> --runs <n> --model <m> --fixture <名前>…` で実行し、`score.mjs score <L>` で集計する。`run.mjs` は既存のラベルに書き足さない（ディレクトリがあれば止まる）。`score.mjs` はラベルのディレクトリにある見本だけを集計し、見本ごと・カテゴリ別の率と、項目ごとの当たった回数を `summary.json` に出す。群をまたいだ集計は無い。
- `run.mjs` の `buildPrompt` は、`screen`、URL、`主なファイル`（answer-key の `files`）を `ui-reviewer` に渡し、「読まない」一覧を指示する。今の一覧は fixtures の README・answer-key、`tests/ui-review-eval/`、過去の evaluation.md。
- PBI-26 の AI 画面 12 枚は `calibration/ai-screens/<claude|haiku>-<種類>/index.html` にあり、同じディレクトリの `prompt.md` に生成元が書いてある。`screens.json` の `file` から `collect.mjs` が読む。計測値は `data/<group>/<id>-<vp>.json` で、`id` で引くのでファイルの場所を変えても値は変わらない。
- 1 回の review（Sonnet）の実績は $0.23〜0.38、45〜75 秒（PBI-21 の baseline）。Haiku が作った画面は 500〜1,300 行で、実績の見本より大きい。

## Goals / Non-Goals

**Goals:**

- `ui-reviewer` に渡るパス・読めるファイルから、画面の群（AI・良い）が分からない。
- 画面を作るときも、正解リストを付けるときも、検出基準を見ない。
- 集計は PBI-21 の `score.mjs` に通した値を正とし、群ごとの表はそこから機械的に出す。

**Non-Goals:**

- `ui-reviewer`・`anti-patterns.md`・閾値の変更（結果から分かった点は起票だけ）。
- 照合・指標の定義の変更（PBI-21 のまま）。ただし、実行後に見つけた照合の不具合は直す（Decision 7）。
- 良い画面 6 枚の PBI-26 の計測への追加。v0・Bolt など Claude 以外の生成ツールの画面。

## Decisions

### 1. 画面の配置と名前

```
calibration/screens/<種類>-<番号>/index.html     18 枚（種類: lp, pricing, dashboard, settings, docs, list。番号 1〜3）
calibration/provenance/<種類>-<番号>.md         生成の記録（今の prompt.md の中身。良い画面は参考サイトも）
calibration/screens.json                         既存の id（claude-lp など）に file を新しいパスで持たせ、良い画面は group "good-replica" で足す
tests/ui-review-fixtures/<種類>-<番号>/
  answer-key.json   files: ["calibration/screens/<種類>-<番号>/index.html"]、serve.args: ["calibration/screens/<種類>-<番号>"]
  README.md         作り方・基準を見ていないこと・正解リストの付け方
```

- 種類ごとの 3 枚（Sonnet・Haiku・良い画面）への番号の割り当ては、実装のときに乱数で決め、対応は `screens.json` だけに書く（群が番号の順から推測されないように）。
- `answer-key.json` の `screen` も `pricing-2` のような中立な名前にする。
- `screens.json` に足す良い画面は `collect.mjs` の対象から外す（`group` が `good` でも `ai` でもないので `rates.mjs` の群に入らない。`collect.mjs` で `--group` を付けずに回したときに測られてしまうなら、その画面に `"skipCollect": true` を付けて読み飛ばす1行を足す）。
- 移動の後、`node calibration/rates.mjs` の出力が移動の前と同じことを確かめる。

代替案: fixtures に写しを置く（同じ HTML が2つになる）、今の配置のまま限界として書く（パスから群が分かり、再現率が高く・誤検出率が低く出る方に寄る）→ ユーザーと相談して採らない。

### 2. 読ませないものの追加

`buildPrompt` の「読まない」一覧に、`calibration/` 以下は「主なファイルとして渡したもの以外を読まない」を足す（`provenance/`、`screens.json`、`data/`、`README.md` が入る）。`run.test.mjs` に、一覧にこれが含まれることのテストを足す。

`ui-reviewer` が実際に読んだかは、`run-<n>.claude.json` に残る範囲で見る（残らなければ確かめられないことを結果に書く）。

### 3. 良い画面の作り方

- Agent ツールで、新しいサブエージェント（general-purpose、model: sonnet）を画面ごとに 1 つ起動する。
- お題は、同じ種類の AI 画面のプロンプトの文をそのまま使い、次を足す: 「<サイト名> の見た目の作り（配色、文字の組み方、余白、部品の形、情報の密度）にならってください。ロゴ・商標・文章はそのまま写さないでください」「このリポジトリの `plugins/`、`openspec/`、`calibration/`、`tests/`、`docs/`、README は読まないでください。Web で参考サイトを見るのはかまいません」「最後に、読んだファイルと見た URL を一覧で書いてください」。
- 種類と参考サイト: LP→Linear、料金→Basecamp、ダッシュボード→GitHub（リポジトリの画面）、設定→GOV.UK Design System、ドキュメント→Stripe Docs、一覧→Hacker News。
- 返った HTML は加工しない。外部の読み込みがあれば、作り直しを頼む（手では直さない）。報告された読んだファイルに禁止したものがあれば、その画面は作り直す。
- 生成の記録（お題の全文、モデル、日付、参考サイト、加工なし、読んだもの）を `provenance/` に書く。

代替案: OSS のデザインシステムの実物（切り出しと行範囲の手間が大きい）、ユーザーが手で作る（作業量が大きい）→ 採らない。

### 4. 正解リストの付け方

- 画面ごとに、新しいサブエージェント（general-purpose、model: sonnet）を 1 つ起動する。渡すのは、画面のファイルのパスと、カテゴリの語の一覧と各 1 行の一般的な説明（例:「角丸カード: 角を丸めた枠で内容を囲む見せ方」）だけ。群（AI か良い画面か）は伝えない。`plugins/`、`openspec/`、`calibration/`（その画面の index.html を除く）、`tests/` は読ませない。
- 頼む内容: (a) expected = 「見た人が、量産された・作り込まれていないと感じる箇所」、(b) traps = 「カテゴリの見た目の特徴に当てはまるが、この画面では目的があって妥当な箇所」。各項目に、カテゴリ、短い説明、理由、当たりとみなす行範囲（定義行と使っている行の両方）を付ける。迷うものは入れない。JSON で返させる。
- カテゴリの 1 行の説明は、実装の最初に書いてユーザーの承認を得る（検出基準の言い回し・数値を持ち込まない）。
- 返った JSON を `answer-key.json` の形に整え（ID は E1…・T1…）、`node --test "tests/ui-review-eval/*.test.mjs"` と `score.mjs` の読み込みの検査を通す。行範囲が画面のファイルの行数の中にあることも確かめる。
- 18 枚分を一覧にしてユーザーに見せ、承認を得る。直すときは、項目を消す・位置を直すだけにし、ユーザーが足したいものがあれば足す（足したものは README に「承認のときに足した」と書く）。

### 5. 実行（2 段階）

1. 費用の見積もり（1 回目: 18 回で $5〜10）を示して了解を得てから、`run.mjs --label independent-try --runs 1 --model claude-sonnet-5-5 --max-budget-usd 1.5 --fixture <18 枚>` を実行する。`score.mjs score independent-try` で、失敗の回・パースの失敗・未分類の量を確かめる。正解リストの行範囲の取りこぼしは、この時点で位置を広げて直す（項目は足さない。直したものは記録する）。
2. 実績の費用から残りを見積もって了解を得てから、`run.mjs --label independent-rest --runs 2` を同じ条件で実行する。
3. `results/independent-v1/<見本>/` に、try の `run-1.*` と、rest の `run-1.*`・`run-2.*` を `run-2.*`・`run-3.*` に名前を変えて集める。`meta.json` は2つの meta を合わせ、`runs: 3` と、元のラベルと各回の対応（`mergedFrom`）を書く。`independent-try` と `independent-rest` のディレクトリは消す。
4. `score.mjs score independent-v1` を実行する。

1 段目と 2 段目でコミットが変わる（正解リストを直す）が、`ui-reviewer.md`・`anti-patterns.md` のハッシュが同じことを確かめ、meta に両方のコミットを残す。

代替案: `run.mjs` に `--start-run` を足して書き足せるようにする → この PBI はコードを変えない方針なので採らない。

### 6. 群ごとの表と記録

- `tests/ui-review-eval/results/independent-v1/group-table.mjs`（Node 標準のみ。`summary.json` と `calibration/screens.json` を読むだけ）で、群（AI・良い画面）× カテゴリの表を出す。群の値は、群の中の全項目を合わせて数える（再現率 = 群の expected の当たった数の合計 ÷ expected の数の合計を回ごとに出し、平均・最小・最大）。ぶれは群の中の項目を合わせて「1 回以上当たったうち 3 回とも当たった割合」。良い画面ごとの F の数は各回のレポートの `### F` を数える。
- `tests/ui-review-eval/results/independent-v1/README.md` に、群ごとの表、見本ごとの表（`score.mjs` の出力）、良い画面ごとの F の数、未分類の一覧（正当かどうかの判断つき）、正解リストを直した記録、費用、限界、次に直す点を書く。次に直す点は PBI の形（タイトル・説明・受入条件）で書き、ユーザーが Jisaku-Jira に起票した番号を書き足す。
- `run.mjs` は `tests/ui-review-eval/` を `ui-reviewer` に読ませないので、結果をここに置いても評価に漏れない。

### 7. 照合の不具合の修正（実行後に追加。ユーザーと合意済み）

`lib/match.mjs` は、レポートの位置がファイル名だけ（`styles.css:10`）なら正解リストのファイルに解決していたが、途中からのパス（`lp-3/index.html:10`）は解決せず、当たりが未分類になっていた。末尾の一致（`/` 区切り）で、候補が 1 つに決まるときは解決するように直し、テストを足した。保存済みのレポートを再集計するだけで、review の再実行はしない。影響は `independent-v1` の lp-3 run-2 だけで（E1・T1・T2 が当たりになり、未分類が 3 件減る）、`baseline`・`baseline-haiku` の数値は変わらない。

## Risks / Trade-offs

- [良い画面も Claude が作ったもので、「良さ」が薄まる] → 参考サイトを明示し、群ごとの表で良い画面の F の数を見る。良い画面の F が AI 画面と変わらないなら、結果にそう書き、見本の作り方を次に直す点の候補にする。
- [正解リストを付けたのも Claude で、レビューアーと同じ見方に寄る] → 基準を読ませず、群も伝えず、ユーザーが承認する。限界として結果に書く。
- [サブエージェントが禁止したファイルを読む] → 読んだものを報告させ、禁止したものがあれば作り直す。報告に頼るので、限界として書く。
- [AI 画面が Claude 系だけ] → 限界として書き、v0・Bolt の画面は次に直す点の候補にする。
- [Haiku の画面が大きく、費用が見積もりを超える] → 1 回あたりの上限（`--max-budget-usd 1.5`）を付け、1 段目の実績で 2 段目を見積もり直す。上限で止まった回は失敗として数える。
- [1 段目の後で正解リストを直すと、1 回目の結果に合わせ込む] → 直すのは位置を広げるときだけにし、全件を記録する。項目は足さない。

## Migration Plan

- 画面の移動は `git mv` で行い、PBI-26 の `screens.json`・README のパスを同じコミットで直す。`rates.mjs` の出力が変わらないことで確かめる。
- 元に戻すときは、この change のコミットを戻す（計測値・発火率の表は変わらない）。
