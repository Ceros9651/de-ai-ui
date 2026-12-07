# 初回の手順（利用者の状態の用意・プロジェクト設定・参考リスト初期化）

SKILL.md の「0. 準備」から、必要なときだけ読む。該当する節だけを行い、終わったら「0. 準備」の続きに戻る。

## 利用者の状態の用意（`.ui-review/` のファイルが無いとき）

次の順に行う。**`.ui-review/` に既にあるファイルは、どの手順でも上書きしない。**

### 旧導入の引き継ぎ

以前の導入手順（`.claude/` のコピー）では、利用者の状態が `.claude/skills/ui-review/` にあった。次のうち「`.ui-review/` に無く、旧位置にある」ものを調べる。どれも無ければ、何も伝えずに「ひな形から作る」へ進む。

- `project.md`: `.ui-review/project.md` が無く、`.claude/skills/ui-review/project.md` に `<!-- status: configured -->` がある。
- `references.md`: `.ui-review/references.md` が無く、`.claude/skills/ui-review/references.md` の「ここから下に追記」より下に、見出し2（`##`）の項目が1件以上ある。
- データ準備スクリプト: 上の `project.md` を引き継ぐときだけ調べる。`.claude/skills/ui-review/fixtures/` のファイルのうち、`<PLUGIN>/skills/ui-review/fixtures/` に同じ名前が無いもの。

手順:

1. 見つかったもの（コピー元とコピー先。参考アプリは件数とアプリ名）を伝え、AskUserQuestion で「`.ui-review/` にコピーする（推奨）」「コピーせず、新しく設定する」を聞く。「コピーせず」なら何もコピーせず「ひな形から作る」へ進む。
2. 見つかったファイルを `.ui-review/` にコピーする（移動しない）。同じ名前がコピー先にあれば、そのファイルはコピーしない。
3. コピーした `.ui-review/project.md` を直す（旧位置のファイルは直さない）。
   - コピーしたスクリプトを指す `.claude/skills/ui-review/fixtures/<名前>` は、`.ui-review/<名前>` にする。
   - 「撮影の固定日時」の節の説明は、ひな形の同じ節の文面にし、固定日時の値は残す。
   - 旧 `.claude/skills/ui-review/fixtures/freeze-clock.js` の `NOW` が `project.md` の固定日時と違う場合（`project.md` に節が無ければ、`NOW` がひな形の例の `2026-01-15T12:00:00` と違う場合）は、どちらの日時を書くかを AskUserQuestion で聞く。節が無ければ、ひな形の節を足して値を書く。
4. 手で削除してよい旧コピーを、実際にあるものだけ一覧で伝える。**このスキルは旧ファイルを削除も変更もしない。**
   - `.claude/skills/ui-review/` と `.claude/agents/ui-reviewer.md`。残すと、旧 `/ui-review` が `/de-ai-ui:ui-review` と並んで残る。
   - `.claude/skills/grill-me/`、`.claude/skills/grilling/`、`.claude/commands/opsx/`、`.claude/skills/openspec-*/`。旧手順で一緒にコピーされたものだが、利用者自身が入れたものかもしれないので、心当たりを確かめてから消すよう添える。
   - `.mcp.json` の `playwright` の項目で、`--init-script` が `.claude/skills/ui-review/` を指すもの。プラグインが同じ役目のサーバーを持つので削除してよい（ほかの用途で使っているなら `--init-script` の指定だけ外す）。
   - `CLAUDE.md` に `.claude/skills/ui-review/` を指す記述があれば、その行を直すよう伝える。

### ひな形から作る

- `.ui-review/project.md` が無ければ、`<PLUGIN>/skills/ui-review/templates/project.md` をコピーして作る。
- `.ui-review/references.md` が無ければ、`<PLUGIN>/skills/ui-review/templates/references.md` をコピーして作る。

## プロジェクト設定（初回のみ）

1. `.ui-review/project.md`（「利用者の状態の用意」で作ったもの）を開く。
2. リポジトリを調べて各欄を埋める。
   - `package.json`（scripts、依存関係）、README、ルーティング定義、スタイルの設定（Tailwind 設定・グローバル CSS・テーマファイル・UI ライブラリ）、アイコンの import、ビルドツールの設定（`base` やポート）。
   - `openspec/` があれば OpenSpec を使う。CLI があれば `openspec --version` を記録し、spec 差分が必須かを確かめる（既存の change が `specs/` を持っているか、`.openspec.yaml` に `skip_specs` があるかを見る）。
   - 撮影用のブラウザで空状態しか撮れない画面があるかを調べ、データの準備方法（開発用のシード、テストアカウント、ブラウザで実行するスクリプトなど）を探す。見つからなければ「なし」とし、必要なら後でユーザーが足せるように書いておく。スクリプトを新しく作る場合は `.ui-review/` に置き、利用者の本番データに触れないもの（撮影用ブラウザの中だけで完結するもの）に限る。
   - ソース位置の取得方法: `package.json` の依存と、`vite.config.*` などビルド設定の import を、`templates/project.md` の「既知のプラグイン」の表と照らす。見つかれば方式 `data属性` と、そのプラグインの属性名・書式を記入し、モノレポなど Vite の root がリポジトリ直下でなければ「パスの基準」も記入する。見つからなければ方式 `grep`。**プラグインの導入や、依存関係・ビルド設定の変更はしない**（導入は利用者が README の手順で行う）。
   - 主な画面幅（スマホ中心か、デスクトップ中心か）を、レイアウトの `max-width` やビューポート設定、README から判断してビューポート表を調整する。
   - 撮影時の API 接続先（節「撮影時の API 接続先」）: 環境変数ファイル（`.env*`）の API の URL と、`vite.config.*` などの dev サーバーの proxy 設定から、種別（モック / ローカル専用 / 共有 / 本番 / なし）と接続先 URL を推定して下書きする。ホストが `localhost` / `127.0.0.1` で、モック用の設定（MSW など）があればモック、それ以外の外部ホストは共有または本番として**仮に**書く。推定できなければ種別を聞く。**推定の結果は利用者の確認を経てから記入する**（手順3で一緒に確かめる）。
   - テスト・lint のコマンド: `package.json` の scripts、README、CI の設定などから調べ、`templates/project.md` の書式（1コマンドずつバッククォートで囲む。ファイルを書き換えない形）で埋める。テストも lint も無ければ「なし」と書く。ひな形の `<…>` のまま残さない。
3. 埋めた内容の要点（画面一覧、dev サーバー、撮影時の API 接続先（推定した種別と接続先 URL）、ソース位置の取得方法、ビューポート、データの準備、起票先、テスト・lint のコマンド）を短く示し、AskUserQuestion で「この設定で進める（推奨）／直したい点がある」を聞く。直したい点があれば反映する。
4. テスト・lint のコマンドの欄がコマンドか「なし」になっていることを確かめてから、`<!-- status: unconfigured -->` を `<!-- status: configured -->` に書き換える。

## 参考リスト初期化（初回のみ）

1. `ui-reviewer` を `mode: seed-references` で呼ぶ。
2. 返ってきた候補を AskUserQuestion（`multiSelect: true`、1問4択まで。候補が5件以上なら複数問に分ける）で提示し、気に入ったものを選ばせる。各選択肢の description に「参考になる点」を入れる。
3. 選ばれたものだけを references.md の書式で追記する（追加日は今日の日付）。1件も選ばれなければ、references.md は空のまま、レビューでは Web 検索の参考だけを使う。
