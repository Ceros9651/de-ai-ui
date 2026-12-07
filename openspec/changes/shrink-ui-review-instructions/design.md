# Design

## Context

- 指示ファイルは3つ（main 時点）: `plugins/de-ai-ui/skills/ui-review/SKILL.md` 58,290B、`plugins/de-ai-ui/agents/ui-reviewer.md` 55,669B、`plugins/de-ai-ui/skills/ui-review/anti-patterns.md` 33,042B、計 147,001B。
- 読み込まれ方: SKILL.md はスキル起動時に全文がメインの会話に入る。ui-reviewer.md はサブエージェントのシステムプロンプトとして呼び出しのたびに全文が入る（review では ui-reviewer が1回、影響画面があれば capture が追加で呼ばれる）。anti-patterns.md は ui-reviewer が「必読」として Read する。SKILL.md もファイル一覧に anti-patterns.md を挙げている。
- SKILL.md の節の大きさ（おおよそ）: 冒頭とファイル一覧 1.5KB、準備（毎回）5.8KB、利用者の状態の用意（旧導入の引き継ぎ・ひな形）3.6KB、プロジェクト設定（初回）3.7KB、参考リスト初期化（初回）0.6KB、レビューフロー 13.7KB、起票（Proposal・Tasks のひな形、確認、起票の後）約15KB、検証フロー 11KB、仮ルールの確定 0.8KB、やらないこと 0.7KB。
- ui-reviewer.md の節: 共通（最初に読むファイル 0.7KB、絶対ルール 6.9KB、入力 0.6KB、データの準備 0.9KB、撮影の安定化 3.1KB、スクショの保存 2.9KB、計測 3.3KB、閾値の判定 1KB）、mode 別（seed-references 0.9KB、review 17.9KB、capture 1.2KB、verify 5.6KB）、返却フォーマット 約8KB（seed-references・review・capture・verify）。
- anti-patterns.md は judge.test.mjs が閾値表と「確信度の上限がある閾値」の一覧を `metrics.mjs` の THRESHOLDS と突き合わせている。`ui-review-scoring` の spec は、文言・ライブラリ既定値の節に「兆候」「計測の目安」「置き換えの方向」があることを求める。
- 評価ハーネス `tests/ui-review-eval/lib/run.mjs` は ui-reviewer.md と anti-patterns.md の sha256 をラベルの記録に残す。
- `openspec/config.yaml` の rules.tasks により、`/ui-review` の通しの実行はエージェントのタスクにせず【ユーザー】タスクにする。利用者のメモリにも同じ趣旨がある。
- PBI-29 の軽量版の見本（`tests/ui-review-fixtures/sample-app` の home）は指摘2件（一律の中央寄せ S3、紫青グラデーション G1）で、CSS だけで直せる。

## Goals / Non-Goals

**Goals:**

- 1回の review（相談まで）で読む指示を減らす。目安は約147KB の半分以下（必須ではない）。
- review・起票・`--verify` の結果（指摘の件数と原因、計測、超えた閾値、起票されたタスクの構成、`--verify` の判定）を変えない。
- 変更前後のファイルサイズ・経路ごとの読み込み量・消費を記録する。

**Non-Goals:**

- 手順・判定・書式の中身の変更（文の言い換えと重複の除去は行うが、意味は変えない）。
- 閾値・`metrics.mjs`・`fixtures/*.js`・見本の変更。
- `.ui-review/` のひな形（templates/）の変更。

## Decisions

### 1. SKILL.md を場面別の4ファイルにする

| ファイル | 中身 | 読む場面 |
| --- | --- | --- |
| `skills/ui-review/SKILL.md` | 冒頭・ファイル一覧、場面の振り分け、準備（毎回）、レビューフロー（相談まで）、仮ルールの確定（review の手順0でも使う）、やらないこと | 毎回（起動時） |
| `skills/ui-review/steps/setup.md` | 利用者の状態の用意（旧導入の引き継ぎ・ひな形から作る）、プロジェクト設定、参考リスト初期化 | `.ui-review/project.md` が無い・旧導入がある・参考リストが空のとき |
| `skills/ui-review/steps/file.md` | 起票（分けた場合・OpenSpec あり/なし・spec 要件・Proposal と Tasks のひな形・確認・起票の後） | 相談で1つ以上の案を採用し、起票に進むとき |
| `skills/ui-review/steps/verify.md` | 検証フロー（`--verify`） | 引数が `--verify` のとき |

- 振り分けは SKILL.md の準備の直後に書く:「`--verify` なら steps/verify.md を Read して従う」「設定が無ければ steps/setup.md を Read」「起票に進むときに steps/file.md を Read」。本体からのパスは `${CLAUDE_PLUGIN_ROOT}/skills/ui-review/steps/...` とする。`${CLAUDE_PLUGIN_ROOT}` は本体の読み込み時にだけ展開され、Read で読むファイルでは展開されない（Bash の環境変数も空）ので、分割先では `<PLUGIN>` と書き、本体に置き換え方を書く（ui-reviewer の mode のファイルも同じ）。
- 「準備（毎回）」のうち、初回・旧導入のときだけの説明は setup.md に寄せ、SKILL.md には判定の条件だけ残す。
- 代案: 起票を SKILL.md に残す → review の後はほぼ起票に進むが、「起票しない」で終わる実行もあり、15KB を毎回読む理由にならないので分ける（グリルで決定）。

### 2. ui-reviewer.md を共通部分＋mode 別ファイルにする

- `agents/ui-reviewer.md` には共通の節（最初に読むファイル、絶対ルール、入力、データの準備、撮影の安定化、スクショの保存、計測、閾値の判定）を残す。
- `skills/ui-review/reviewer/review.md`・`verify.md`・`capture.md`・`seed-references.md` に、各 mode の手順とその mode の返却フォーマットを移す。
- 「最初に読むファイル」の先頭に「入力の `mode` に対応する `${CLAUDE_PLUGIN_ROOT}/skills/ui-review/reviewer/<mode>.md` を最初に Read し、その手順と返却フォーマットに従う。読めなければ作業を始めず、読めなかったパスだけを返す。他の mode のファイルは読まない」と書く。
- 置き場所は `agents/` ではなく `skills/ui-review/` 配下にする。`agents/` 直下の .md はエージェント定義として読み込まれるおそれがあるため。
- 絶対ルール（6.9KB）は、特定の mode でしか使わない項目があれば mode のファイルへ移す。全 mode に効くものは残し、文を詰める。
- anti-patterns.md の Read は mode のファイル側に置く（seed-references・capture では読まない）。review・verify の mode のファイルで「必読」とする。

### 3. 重複は「分析＝ui-reviewer、やり取り・起票＝SKILL」に寄せる

- 実装の最初に、SKILL.md と ui-reviewer.md で同じ内容を書いている箇所を洗い出し（撮影・計測・判定の手順、レポートの節の書式、verify の判定の説明、ファイルの置き場所の説明など）、表にして作業メモに残す（コミットしない）。
- 分析側の内容は ui-reviewer 側に残し、SKILL 側は「レポートの『指摘』節の各指摘の〜」のように節名で参照する。やり取り・ファイル作成・起票の書式は SKILL 側に残し、ui-reviewer 側からは消す。
- 両方の会話で本当に必要な短い取り決め（例: `.ui-review-tmp/` の置き場所）は、一方を正とし、他方は1行の参照にする。

- 実装時の洗い出しの結果: SKILL 側に撮影・計測・レポート書式の写しは無かった。両方の会話で使う「spec 要件に書くこと・書かないこと」は `skills/ui-review/spec-requirements.md` の1本にし、起票・`--verify` と ui-reviewer の review が読む。review の手順6のうち anti-patterns.md の「反証」の写しは消した。

### 4. anti-patterns.md の削り方

- 変えない（文字単位で残す）: 各カテゴリの「閾値」の表、「計測の目安」「見送りの目安」、「反証（提出前の自己検証）」、「重大度と確信度」（重大度スコア・確信度・確信度の上限がある閾値と根拠・並び順）。
- 短くする: 冒頭の背景、「閾値の使い方」の説明（ui-reviewer.md の「閾値の判定」と重なる部分は ui-reviewer 側を正にする）、各カテゴリの「兆候」（要点の箇条書き）、「置き換えの方向」（1〜2行）、「方針違反」の説明。
- 節の見出し（`## n. カテゴリ名`、`### 兆候`・`### 閾値`・`### 計測の目安`・`### 見送りの目安`・`### 置き換えの方向`）は残す。judge.test.mjs が節の見出しを手がかりに表を探すので、見出しの文字列は変えない。

### 5. 読み込み漏れを防ぐテストとハーネス

- `tests/ui-review-instructions/refs.test.mjs` を加える: SKILL.md・steps/*.md・ui-reviewer.md・reviewer/*.md から `${CLAUDE_PLUGIN_ROOT}/...` の参照を拾い、プラグイン内にファイルがあることを確かめる。加えて、reviewer/ に4つの mode のファイルがあること、SKILL.md が steps/ の3ファイルを参照していることを確かめる。
- `tests/ui-review-eval/lib/run.mjs` のハッシュ対象に `skills/ui-review/reviewer/review.md` と `spec-requirements.md` を加える（評価は mode: review だけを使う）。`run.test.mjs` を合わせて直す。
- README（日英）のファイル構成の図に steps/・reviewer/ を加える。

### 6. 測定と記録

- 静的な値: 変更前後で、3ファイルと新しいファイルのバイト数、経路ごとに読む指示の合計を `evaluation.md` に記録する。経路の数え方は次のとおり（SKILL 側はメインの会話、ui-reviewer 側はサブエージェント1回分）。
  - review（相談まで、設定済み）: SKILL.md ＋ ui-reviewer.md ＋ reviewer/review.md ＋ anti-patterns.md
  - 起票: 上に steps/file.md を足す（影響画面があれば capture 1回分: ui-reviewer.md ＋ reviewer/capture.md も足す）
  - `--verify`: SKILL.md ＋ steps/verify.md ＋ ui-reviewer.md ＋ reviewer/verify.md ＋ anti-patterns.md
  - 変更前は、どの経路も 3ファイルの全体（ui-reviewer を複数回呼べばその分）。
- 実行での値: 【ユーザー】軽量版の home で、実装前（このブランチで指示ファイルを変える前）と実装後に、新しいセッションで `/ui-review home` → 起票 → `/opsx:apply ui-refine-home` で実装 → `/ui-review --verify ui-refine-home` を1回ずつ通しで実行する（`--verify` は実装後の画面を判定するため。実装の消費は比較に入れない）。モデルは前後で同じにする。同じ固定日時、参考アプリ未登録（初期化は飛ばす）、相談では同じ選択（推奨案）にする。記録するのは CLI 表示の費用（`/cost` などの表示）と、`ui-reviewer` の各呼び出しのトークン数・ツール呼び出し回数・時間。
- 成果物の退避: 実装前の実行で起票された change ディレクトリ一式（`review.md`、`verify-<n>.md`、`screenshots/` の画像と計測 JSON、tasks.md）と実装の `git diff` を、リポジトリの外の作業用フォルダへ退避する。退避したら作られた change、`sample-app` の実装、`docs/design-principles.md` などの変更は元に戻す（コミットしない）。
- 「結果が同じ」の判定: 指摘の件数と原因（中央寄せ・紫青グラデーションの2件）、`metrics.mjs diff` で全指標の増減 0、超えた閾値（G1・S3）、起票された change のタスクの構成（層と件数）、`--verify` の閾値判定（After）とタスク別判定が一致すること。案の中身・層・症状の数・文の言い回しの揺れは記録するが、不一致とはしない（PBI-29 でも同じ指示ファイルで揺れた）。
- 不一致が出た場合は、原因が分割（読み落とし）か揺れかを、レポートと読んだファイルから調べて記録し、分割が原因なら直して再実行の要否を利用者と決める。
- 記録先: `openspec/changes/shrink-ui-review-instructions/evaluation.md`。

## Risks / Trade-offs

- [ui-reviewer やメイン側が分割先のファイルを読まずに進む] → 振り分けを各ファイルの冒頭（SKILL.md は準備の直後、ui-reviewer.md は「最初に読むファイル」の先頭）に書き、読めないときは止める。実行で読まれたかは、実装後の通しの実行で `ui-reviewer` のツール呼び出しに mode のファイルの Read があることで確かめる。
- [短くしたことで検出や案の方向が変わる] → 判定に使う部分（閾値表・見送り・反証・採点）は文字単位で残す。兆候・置き換えの方向の要点は落とさない。実装後の通しの実行で確かめる。
- [ファイルが増えて保守の場所が分かりにくくなる] → SKILL.md と ui-reviewer.md の冒頭に分割先の一覧を置き、README の構成図も更新する。
- [変更前と変更後でモデルの判断が揺れ、消費の差に分割以外の要因が混ざる] → 同じ見本・固定日時・同じ選択で行い、指摘の件数・相談の回数・ui-reviewer の呼び出し回数も記録して比べる。
- [半分以下に届かない] → 届かなくても受け入れる（グリルで決定）。届かない場合は残した部分とその理由を evaluation.md に書く。
