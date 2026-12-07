# 検証の手順（--verify）

SKILL.md の「0. 準備」で引数が `--verify <change名>` のときに読む。「準備の n」は SKILL.md の「0. 準備」、「仮ルールの確定」は SKILL.md の節を指す。

## 検証フロー（--verify）

1. change のディレクトリ（`openspec/changes/<change名>/` または `docs/ui-reviews/<change名>/`）が存在し、`screenshots/before-*.png` があることを確認する。無ければ理由を伝えて止める。
   - 回数 n を決める: `node "<PLUGIN>/skills/ui-review/fixtures/metrics.mjs" round <change のディレクトリ>` の出力（1行の数字）を n とする。実行できなければ（Node.js が無いなど）、理由を伝えて止める（回数が決まらないまま保存すると前の回を上書きするため）。数えて決めない。
2. change 名と proposal.md から対象画面を特定し、`project.md` の画面一覧で URL を決める。準備の2・4・4b・5・8を行う（2の「利用者の状態の用意」は、`project.md` を読む前に行う。4b の接続先の確認は、撮影の前に必ず行う）。proposal.md の Impact の「影響する他画面」に画面があれば（「未撮影」の画面を含む）、画面一覧で URL が決まる画面ごとに準備の4（起動確認と起動）も行う。
3. `ui-reviewer` を `mode: verify`、`screen: <画面名> (<URL>)`、`change: <change のディレクトリ>`、`round: <n>` で呼ぶ。（ui-reviewer は `.ui-review-tmp/` へ従来どおり `after-*` の名前で撮る。回数はメイン側が手順5で付ける。）
4. 計測値をまとめ、差分を出す:
   1. `node "<PLUGIN>/skills/ui-review/fixtures/metrics.mjs" merge after .ui-review-tmp` で `after-metrics.json` を作る。
   2. change の `screenshots/before-metrics.json` があれば、`node "<PLUGIN>/skills/ui-review/fixtures/metrics.mjs" diff <change>/screenshots/before-metrics.json .ui-review-tmp/after-metrics.json` を実行し、出力（Markdown の差分表）を手を加えずに控えておく。差分を自分で計算したり、値を書き換えたりしない。
   3. 差分表を出せない場合は、その理由を控えておく: `before-metrics.json` が無い（計測導入前に起票された change）／Node.js が無い／merge が失敗した（エラーに出たファイル名も）。
   4. merge できていれば、`node "<PLUGIN>/skills/ui-review/fixtures/metrics.mjs" judge .ui-review-tmp/after-metrics.json` を実行し、出力（閾値判定の表と「超えた閾値」の行）を手を加えずに控えておく。実行できない場合（Node.js が無い／merge が失敗した）は、その理由を控えておく。
5. after 画像と `after-metrics.json` を `.ui-review-tmp/` から change の `screenshots/` へ、回数 n を付けた名前で移動し、`.ui-review-tmp/` を空にする。`after-` の直後に `<n>-` を入れる（例: n が2のとき、`after-mobile.png` → `after-2-mobile.png`、`after-full-mobile.png` → `after-2-full-mobile.png`、`after-dark-mobile.png` → `after-2-dark-mobile.png`、`after-metrics.json` → `after-2-metrics.json`、影響画面の `after-home-careful-mobile.png` → `after-2-home-careful-mobile.png`）。移す先に同名があれば上書きせず、そこで止めて理由を伝える（`round` が正しければ起きない）。ビューポート別の一時ファイル（`after-metrics-<VP>.json`）と `recheck-*` は移さない。前の回のファイルは変えない。
   - 4 の差分と judge は `.ui-review-tmp/after-metrics.json` で行うので、手順4は変えない（移した `after-<n>-metrics.json` と中身は同じ）。
6. **lint・テストを実行する**（verify のたびに、このメインの会話で実行する。ui-reviewer の判定、過去の実行結果、tasks.md のチェックの有無で省かない）:
   1. `project.md` の「テスト・lint のコマンド」の欄を読む。
      - 値が「なし」なら何も実行せず、結果を「なし」と控える。
      - バッククォートで囲まれた各部分を1つのコマンドとする。
      - 欄が無い、空、ひな形の `<…>` のまま、バッククォートで囲まれたコマンドが無い場合は未記入として扱う。`package.json` の scripts や README などから候補を挙げて AskUserQuestion で聞き（候補と「なし」。他は「その他」で受ける）、回答を `templates/project.md` の書式で `project.md` に書いてから、その内容に従う。
   2. 書かれた順に、リポジトリ直下で1コマンドずつ別々の Bash 呼び出しで、書かれたとおりに実行する（タイムアウトは 600000 ミリ秒）。1つが失敗しても残りをすべて実行する。
   3. コマンドごとに、検査が走ったかで分類して控える。
      - **成功**: 終了コード 0。テスト件数など、出力の要約の行も控える。
      - **失敗**: 検査が走り、問題を報告して 0 以外で終わった。終了コードと、失敗したテスト名やエラーの位置を控える。
      - **未実行**: 検査が走らず結果が出なかった（コマンドが見つからない、指定したスクリプトが無い、依存が未インストール、時間内に終わらない）。終了コード（得られなければその理由）、エラーの要点、直し方（例: 依存を入れる、`project.md` のコマンドを直す、短いコマンドに分ける）を控える。
      - 「失敗」か「未実行」か判断できなければ「失敗」にする。
   4. 未実行を解消するための依存の導入や、失敗を直すためのコードの修正はしない。
7. 結果を伝える。どの場合も、最初に「計測値の差分」として 4 で控えた差分表（出せなかった場合はその理由）を載せ、その下に「閾値判定（After）」として 4 で控えた judge の出力（出せなかった場合はその理由）、その下に「lint・テスト」として 6 の結果を載せる。「lint・テスト」はコマンドごとに1項目で、成功は要約の行、失敗は終了コードとエラーの要点、未実行は終了コードかその理由・エラーの要点・直し方を書く（欄が「なし」なら「なし」の1行）。lint・テストの結果がどうでも、画面の判定の報告と相談は省かない。
   - **lint・テストの確認タスク**（tasks.md の「lint・テストのコマンドが通ることを確認する」タスク。番号は change ごとに違う）があれば、6 の結果に合わせて直す。すべて成功ならチェックを付ける。1つでも失敗ならチェックを外す。失敗が無く未実行があれば、新たにチェックを付けない（付いているチェックはそのまま）。欄が「なし」なら触らない。ui-reviewer が `[メイン側で確認]` としたタスクはこの結果で判定し、指摘として質問しない。
   - **lint・テストの失敗**は、直すかを聞かずに、失敗したコマンドごとに修正タスク（コマンド、終了コード、失敗の内容、確認方法として同じコマンドが通ること）を tasks.md の検証タスクの直前に追記する。失敗した箇所が proposal.md の Impact に挙がったファイルと関係なさそうでも追記し、「change と無関係に見える」と書き添える。同じコマンドの同じ失敗を扱う未チェックのタスクがすでにあれば追記せず、内容が変わっていればそのタスクを書き直す。lint・テストの失敗は spec 差分と proposal には反映しない。
   - **未実行**については修正タスクを追記せず、理由と直し方を伝え、直してからもう一度 verify するよう案内する。
   - 画面の判定に要修正・新たなAIっぽさ・副作用・その他の気になる点があれば、全件を1件＝1問で AskUserQuestion にかけ（「このchangeで直す（推奨）」「問題ない」。1回4問まで、超えたら複数回に分ける）、「このchangeで直す」を選んだものを、具体的な変更と確認方法を書いたタスクとして tasks.md の検証タスクの直前に追記する。仕様に関わるもの（並び順など）は spec 差分と proposal にも反映する。spec 差分は `<PLUGIN>/skills/ui-review/spec-requirements.md` を読んで従い、見た目の値や描き方だけの修正は tasks.md にだけ書く。`skip_specs: true` の change に目的の要件が必要になったら、`.openspec.yaml` の `skip_specs: true` を外して spec 差分を足し、proposal.md の `## Capabilities` の節も合わせる。
   - **通過の判定**（上の質問をすべて聞き終えてから行う）: 「このchangeで直す」を選んだものが1件も無く（画面の判定がすべてOKで質問が無かった場合と、すべて「問題ない」だった場合を含む）、**かつ** lint・テストがすべて成功か「なし」なら通過。「その他」の自由記述は、意図が「問題ない」と確かめられたものだけを「直す」に数えない。
     - 通過: tasks.md の検証タスクにチェックを付け、「仮ルールの確定」を行い、完了と確定したルールを伝える（アーカイブは通常のフローで行う）。
     - 通過でない: 検証タスクはチェックしないまま残し、`docs/design-principles.md` は変えない。
   - tasks.md や spec 差分を直し終えたら、OpenSpec なら `validate --strict` を通す。spec 差分を直したときは、validate の前に読み返して、見た目の値と手段が残っていないことを確かめる。
   - **verify-<n>.md の保存**（通過の判定、tasks.md・spec 差分の修正、validate の後に行う）: change のディレクトリの直下に `verify-<n>.md` を書く。書式は次のとおり。差分表・閾値判定・lint・テストの出力は、控えたものを手を加えずに貼る。

     ```markdown
     # Verify <n>

     - 日付: <実行日> / 結果: 通過 ／ 通過でない（<理由: 直すタスク n 件、lint・テストの失敗・未実行>）

     ## 計測値の差分
     <手順4-2 の表、または出せなかった理由>

     ## 閾値判定（After）
     <手順4-4 の出力、または出せなかった理由>

     ## lint・テスト
     <手順6 の結果（コマンドごと。欄が「なし」なら「なし」）>

     ## 相談結果
     - <質問した項目ごとに「このchangeで直す」「問題ない」「その他（内容）」と、追記したタスク番号>

     ## レポート（ui-reviewer の原文）
     <ui-reviewer の verify の返却を原文のまま>
     ```

8. 自分で起動した dev サーバーがあれば止める。
