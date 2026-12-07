# Tasks

## 1. 変更前の記録

- [x] 1.1 変更前の静的な値を `evaluation.md` に記録する: 3ファイルのバイト数と合計（147,001B）、経路（review・起票・`--verify`）ごとに読む指示の合計（design 6 の数え方）。`wc -c` の出力と表の値が一致することで確かめる
- [x] 1.2 【ユーザー】指示ファイルを変える前に、新しいセッションで軽量版の home に対し `/ui-review home` → 起票（推奨案を採用）→ `/opsx:apply ui-refine-home` で実装 → `/ui-review --verify ui-refine-home` を通しで1回実行する（固定日時・参考アプリ未登録・初期化は飛ばす）。CLI 表示の費用と、`ui-reviewer` の各呼び出しのトークン数・ツール呼び出し回数・時間を控える
- [x] 1.3 1.2 の成果物（起票された change ディレクトリ一式: `review.md`・`verify-<n>.md`・`screenshots/` の画像と計測 JSON・tasks.md、実装の `git diff`）をリポジトリの外の作業用フォルダへ退避し、1.2 で生じたリポジトリの変更を元に戻す。退避先にレポートと計測 JSON があり、`git status` が実行前と同じことで確かめる
- [x] 1.4 1.2 の消費と結果（指摘の件数と原因、超えた閾値、タスクの構成、`--verify` の判定）を `evaluation.md` に記録する

## 2. 重複の洗い出し

- [x] 2.1 SKILL.md と ui-reviewer.md で同じ内容を書いている箇所を洗い出し、「内容・SKILL 側の節・ui-reviewer 側の節・正にする側」の表を作業メモ（コミットしない）にする。design 3 の分け方（分析＝ui-reviewer、やり取り・起票＝SKILL）で正にする側が決まっていることで確かめる

## 3. ui-reviewer.md を mode 別に分ける

- [x] 3.1 `plugins/de-ai-ui/skills/ui-review/reviewer/` に `review.md`・`verify.md`・`capture.md`・`seed-references.md` を作り、各 mode の手順とその mode の返却フォーマットを移す。anti-patterns.md の「必読」は review・verify のファイルに置く。移した節が ui-reviewer.md に残っていないことを grep で確かめる
- [x] 3.2 ui-reviewer.md の「最初に読むファイル」の先頭に、mode のファイルを最初に Read すること・読めなければ止めてパスを返すこと・他の mode のファイルは読まないことを書く。絶対ルールのうち特定の mode だけのものは mode のファイルへ移し、2.1 の表で SKILL 側を正にした内容を消す
- [x] 3.3 `tests/ui-review-instructions/refs.test.mjs` を加え、ui-reviewer.md と reviewer/*.md の `${CLAUDE_PLUGIN_ROOT}/...` 参照先が存在すること、4つの mode のファイルがあることを確かめる。`node --test` が通り、参照先の名前を1つ変えると失敗することで確かめる
- [x] 3.4 `tests/ui-review-eval/lib/run.mjs` のハッシュ対象に `plugins/de-ai-ui/skills/ui-review/reviewer/review.md` を加え、`run.test.mjs` を合わせて直す。`node --test tests/ui-review-eval` が通ることで確かめる

## 4. SKILL.md を場面別に分ける

- [x] 4.1 `plugins/de-ai-ui/skills/ui-review/steps/setup.md` に旧導入の引き継ぎ・ひな形から作る・プロジェクト設定・参考リスト初期化を移す。SKILL.md には設定の有無の判定と「steps/setup.md を Read して従う」だけを残す
- [x] 4.2 `steps/file.md` に起票の節（分けた場合・OpenSpec あり/なし・spec 要件・Proposal と Tasks のひな形・確認・起票の後）を移し、`steps/verify.md` に検証フローと仮ルールの確定を移す。SKILL.md の準備の直後に場面の振り分け（`--verify` なら verify.md、起票に進むとき file.md）を書く
- [x] 4.3 2.1 の表で ui-reviewer 側を正にした内容（撮影・計測・判定の手順、レポートの書式の写し）を SKILL.md と steps/*.md から消し、レポートの節名での参照にする
- [x] 4.4 refs.test.mjs に、SKILL.md と steps/*.md の参照先が存在すること、SKILL.md が steps/ の3ファイルを参照していることの確認を加える。`node --test` が通ることで確かめる

## 5. anti-patterns.md を削る

- [x] 5.1 冒頭の背景、「閾値の使い方」、各カテゴリの「兆候」「置き換えの方向」、「方針違反」の説明を design 4 のとおり短くする。閾値の表・計測の目安・見送りの目安・反証・重大度と確信度は変えない。`git diff` でそれらの節に差分が無いこと、`node --test tests/ui-review-metrics` が通ることで確かめる

## 6. 文書とプラグインの確認

- [x] 6.1 README（日英）のファイル構成の図に `steps/` と `reviewer/` を加え、説明を合わせる。図のパスが実在することで確かめる
- [x] 6.2 `claude plugin validate` と `node --test`（全体）が通ることを確かめる
- [x] 6.3 変更後の静的な値（各ファイルのバイト数、3ファイルの合計、経路ごとの読み込み量）を `evaluation.md` に記録し、変更前との差と、review 経路が目安（半分以下）に届いたかを書く。届かない場合は残した部分と理由を書く

## 7. 変更後の確認と記録

- [x] 7.1 【ユーザー】Claude Code を再起動した後、新しいセッションで 1.2 と同じ条件・同じ選択で `/ui-review home` → 起票 → `/opsx:apply ui-refine-home` で実装 → `/ui-review --verify ui-refine-home` を通しで1回実行し、同じ値を控える（モデルは 1.2 と同じにする）
- [x] 7.2 1.3 で退避した成果物と 7.1 の成果物を比べる: `metrics.mjs diff` で全指標の増減 0、指摘の件数と原因、超えた閾値、タスクの構成、`--verify` の閾値判定（After）とタスク別判定。`ui-reviewer` のツール呼び出しに自分の mode のファイルの Read があり、他の mode のファイルの Read が無いことも確かめる（読めない場合はその旨を書く）
- [x] 7.3 消費の比較表（費用・トークン数・ツール呼び出し・時間）と 7.2 の比較結果、揺れた点を `evaluation.md` に記録する。7.1 で作られた change などは記録後に元に戻し、コミットしない
