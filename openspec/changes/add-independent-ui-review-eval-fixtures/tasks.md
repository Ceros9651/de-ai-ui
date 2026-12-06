# Tasks

## 1. 画面を中立な名前に移す

- [x] 1.1 移す前の `node calibration/rates.mjs` の出力を一時ファイルに保存する（1.4 の比較用）
- [x] 1.2 種類ごとに 3 つの番号（1〜3）を乱数で Sonnet・Haiku・良い画面に割り当てる。AI 画面 12 枚を `git mv` で `calibration/screens/<種類>-<番号>/index.html` に、`prompt.md` を `calibration/provenance/<種類>-<番号>.md` に移す。`calibration/ai-screens/` が空になったことを確かめる
- [x] 1.3 `calibration/screens.json` の AI 画面の `file` を新しいパスに直し、良い画面 6 件を `group: "good-replica"` で（`file` と参考サイトつきで）足す。`collect.mjs` が `good-replica` を測らないことをコードで確かめ、測ってしまうなら `skipCollect` を読み飛ばす1行を足す。`node calibration/collect.mjs --group ai --id claude-lp` を 1 回だけ流し、ファイルが見つかることを確かめる（計測値の差分は戻す）
- [x] 1.4 `node calibration/rates.mjs` の出力が 1.1 と同じことを `diff` で確かめる
- [x] 1.5 `calibration/README.md` の画面の場所・生成の記録の場所・「PBI-27 でも使い回す」の記述を直し、記述どおりのパスにファイルがあることを確かめる

## 2. 読ませないものを足す

- [x] 2.1 `tests/ui-review-eval/lib/run.mjs` の `buildPrompt` の「読まない」一覧に、`calibration/` 以下は主なファイルとして渡したもの以外を読まない、を足す。`run.test.mjs` にそれを確かめるテストを足し、`node --test "tests/ui-review-eval/*.test.mjs"` が通ることを確かめる

## 3. 良い画面を作る

- [x] 3.1 種類ごとに、新しいサブエージェント（general-purpose、model: sonnet）に design の Decision 3 のお題で良い画面を作らせ、`calibration/screens/<種類>-<番号>/index.html` に置く（6 枚）。外部の読み込みが無いこと（`http` の参照が無いこと）と、報告された読んだファイルに禁止したものが無いことを確かめる。あれば作り直す
- [x] 3.2 6 枚の生成の記録（お題の全文、モデル、日付、参考サイト、加工なし、読んだもの・見た URL）を `calibration/provenance/<種類>-<番号>.md` に書き、18 件そろったことを確かめる
- [x] 3.3 18 枚をブラウザで開いて（Playwright で 1 幅だけ撮る）、白画面や崩れで画面として成り立たないものが無いことを確かめ、スクリーンショットをユーザーに見せる

## 4. 正解リストを付ける

- [x] 4.1 カテゴリの語ごとの 1 行の一般的な説明を書き（検出基準の言い回し・数値を持ち込まない）、ユーザーの承認を得る
- [x] 4.2 画面ごとに、新しいサブエージェント（general-purpose、model: sonnet）に、群を伝えず、検出基準を読ませずに、design の Decision 4 の頼み方で expected と traps を付けさせる（18 枚）。報告された読んだファイルに禁止したものがあれば付け直す
- [x] 4.3 返った内容を `tests/ui-review-fixtures/<種類>-<番号>/answer-key.json` の形に整える（`screen`・`files`・`serve.args` は Decision 1 のとおり）。`node --test "tests/ui-review-eval/*.test.mjs"` が通ること、行範囲が画面の行数の中にあることを確かめる
- [x] 4.4 各見本の `README.md` に、使ったツール・モデル、お題、参考サイト（良い画面のみ）、作った日、検出基準を見ずに作ったこと、正解リストの付け方を書く。README から群が分かってよい（`ui-reviewer` には読ませない）
- [x] 4.5 18 枚の正解リストを一覧（見本ごとの expected・traps の数とタイトル）にしてユーザーに見せ、承認を得る。直した内容を README に書く

## 5. 1 回目を当てる

- [x] 5.1 費用の見積もり（18 回、$5〜10）をユーザーに示して了解を得てから、`node tests/ui-review-eval/run.mjs --label independent-try --runs 1 --model claude-sonnet-5-5 --max-budget-usd 1.5` を新しい 18 見本に絞って実行する。全見本にレポートか失敗の記録があることを確かめる
- [x] 5.2 `node tests/ui-review-eval/score.mjs score independent-try` で、失敗・パースの失敗・未分類を確かめる。同じ原因を指していて行範囲から外れたものだけ、正解リストの位置を広げて直し（項目は足さない）、直した項目と理由を記録する。再集計して数値が変わったことを確かめる
- [x] 5.3 `run-<n>.claude.json` から、`ui-reviewer` が `calibration/provenance/`・`screens.json`・fixtures の README・answer-key を読んでいないかを確かめられる範囲で確かめ、結果を記録する

## 6. 残りの 2 回を当てて 1 つにまとめる

- [ ] 6.1 1 回目の実績の費用から残り 36 回の費用を見積もり、ユーザーに示して了解を得てから、同じ条件で `--label independent-rest --runs 2` を実行する
- [ ] 6.2 Decision 5 の手順で `tests/ui-review-eval/results/independent-v1/` にまとめ（rest の run-1・2 を run-2・3 に）、合わせた `meta.json`（`runs: 3`、`mergedFrom`、両方のコミット）を書く。2 つの meta の `ui-reviewer.md`・`anti-patterns.md` のハッシュが同じことを確かめる。`independent-try`・`independent-rest` を消す
- [ ] 6.3 `node tests/ui-review-eval/score.mjs score independent-v1` で、18 見本 × 3 回が集計され、`summary.json` ができることを確かめる

## 7. 群ごとの表と記録

- [ ] 7.1 `tests/ui-review-eval/results/independent-v1/group-table.mjs` を書き、群 × カテゴリの再現率・誤検出率（平均・最小・最大）、ぶれ、良い画面ごとの F の数を出す。1 見本で手計算した値と一致することを確かめる
- [ ] 7.2 `tests/ui-review-eval/results/independent-v1/README.md` に、群ごとの表、見本ごとの表、良い画面の F の数、未分類の一覧（正当かどうかの判断つき）、正解リストを直した記録、モデルと費用、限界（Claude 系だけ、良い画面も Claude 製、正解リストも Claude 製、読んだかの確認の範囲）を書く。過去の評価（AI 版・丁寧版の baseline）との違いも短く書く
- [ ] 7.3 結果から次に直す点（閾値・反証の基準・見本の作り方など）を 1 件以上、PBI の形（タイトル・説明・受入条件）で README に書き、ユーザーに見せる
- [ ] 7.4 【ユーザー】次に直す点を Jisaku-Jira に起票し、番号を伝える。受け取った番号を README に書き足す

## 8. 仕上げ

- [ ] 8.1 `node --test "tests/ui-review-eval/*.test.mjs"` と `node --test "tests/ui-review-metrics/*.test.mjs"`、`openspec validate add-independent-ui-review-eval-fixtures --strict` が通ること、PBI-27 の受入条件 4 つをそれぞれ満たすファイルがあることを確かめる
