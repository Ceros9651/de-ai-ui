# plugin-distribution Specification

## Purpose

de-ai-ui を Claude Code プラグインとして配布し、導入・再導入・更新のどれでも、利用者の既存のファイル・設定・/ui-review の状態が上書きされないようにする。

## Requirements

### Requirement: プラグインとして導入できる

このリポジトリは Claude Code の marketplace として登録でき、そこから de-ai-ui プラグインをインストールできなければならない（SHALL）。インストールした状態で、追加のファイルコピーや手作業の MCP 設定なしに `/de-ai-ui:ui-review` が使えなければならない（SHALL）。README（日英）は、project スコープでのインストール手順を推奨手順として記載し、`.claude/` をコピーする導入手順を載せてはならない（MUST NOT）。

#### Scenario: 空のリポジトリに導入する

- **WHEN** README の手順どおりに marketplace を追加してプラグインを project スコープで入れ、Claude Code を再起動して `/de-ai-ui:ui-review <画面名>` を実行する
- **THEN** プロジェクト設定が始まり、撮影用の Playwright MCP が利用者の `.mcp.json` の編集なしで使える

### Requirement: 利用者の既存のスキル・コマンドを上書きしない

プラグインの導入と更新は、利用者のリポジトリの `.claude/skills/`、`.claude/commands/`、`.claude/agents/`、`.mcp.json` のファイルを作成・変更・削除してはならない（MUST NOT）。配布物には OpenSpec のスキル・コマンドと、このリポジトリの開発用ファイル（`openspec/`、`tests/`、`.github/`）を含めてはならない（MUST NOT）。

#### Scenario: OpenSpec を使っているリポジトリに導入する

- **WHEN** 独自に手を入れた `.claude/commands/opsx/propose.md` と、自作の `.claude/skills/grilling/` があるリポジトリにプラグインを導入する
- **THEN** どちらのファイルも内容が変わらず、プラグインのスキルは `de-ai-ui:` の付いた名前で別に呼べる

#### Scenario: 配布内容

- **WHEN** インストールされたプラグインのファイル一覧を見る
- **THEN** ui-review、grill-me、grilling、ui-reviewer、Playwright MCP の設定とそのライセンス表記があり、OpenSpec 関連のファイルは無い

### Requirement: 利用者の状態はプラグインの外に保存する

`/ui-review` は、プロジェクト設定（`project.md`）、参考アプリ一覧（`references.md`）、利用者のために作るデータ準備スクリプトを、利用者のリポジトリの `.ui-review/` に保存しなければならない（SHALL）。プラグインのディレクトリの中に利用者の状態を書き込んではならない（MUST NOT）。`.ui-review/` に既にあるファイルは、ひな形で上書きしてはならない（MUST NOT）。

#### Scenario: 再導入しても状態が残る

- **WHEN** 参考アプリを登録しプロジェクト設定を終えたリポジトリで、プラグインを更新するか、削除して入れ直してから `/de-ai-ui:ui-review` を実行する
- **THEN** `.ui-review/project.md` と `.ui-review/references.md` は変わらず、プロジェクト設定と参考リスト初期化はやり直されない

#### Scenario: 初回

- **WHEN** `.ui-review/` が無いリポジトリで初めて実行する
- **THEN** `.ui-review/project.md` と `.ui-review/references.md` がひな形から作られる

### Requirement: 旧導入の状態を引き継ぐ

`.ui-review/` に `project.md` または `references.md` が無く、旧位置（`.claude/skills/ui-review/`）に設定済みの `project.md` や参考アプリが登録された `references.md` がある場合、`/ui-review` はそれを伝え、確認を取ってから `.ui-review/` にコピーしなければならない（SHALL）。旧位置を指すデータ準備スクリプトがあれば一緒にコピーし、コピー先の `project.md` の参照を直さなければならない（SHALL）。旧ファイルを削除・変更してはならず（MUST NOT）、手で削除してよい旧コピーと、`.mcp.json` の旧 `playwright` 項目の扱いを利用者に伝えなければならない（SHALL）。

#### Scenario: cp で導入していた利用者

- **WHEN** 旧位置に設定済みの `project.md` と参考アプリ2件の `references.md` があるリポジトリで、`/de-ai-ui:ui-review` を実行してコピーを承認する
- **THEN** `.ui-review/` に2件の参考アプリと設定が引き継がれ、旧ファイルはそのまま残り、削除してよいものの一覧が示される

#### Scenario: すでに移行している

- **WHEN** `.ui-review/` に両ファイルがあり、旧位置にもファイルが残っている
- **THEN** `.ui-review/` の内容がそのまま使われ、コピーは行われない

### Requirement: 一時フォルダの ignore は確認してから追記する

`/ui-review` は、`.ui-review-tmp/` が git の ignore 対象でない場合、利用者に確認してから `.gitignore` の末尾に1行を追記しなければならない（SHALL）。確認なしに追記してはならず、既存の行を書き換えてはならない（MUST NOT）。

#### Scenario: ignore されていない

- **WHEN** `.gitignore` に `.ui-review-tmp/` が無いリポジトリで実行し、追記を承認する
- **THEN** 既存の行は変わらず、末尾に `.ui-review-tmp/` が1行足される

#### Scenario: 追記を断る

- **WHEN** 追記を承認しない
- **THEN** `.gitignore` は変わらず、撮影の一時ファイルが git の差分に出ることが伝えられる

### Requirement: 同梱の Playwright MCP のバージョンを固定する

プラグインが起動する撮影用の Playwright MCP（`@playwright/mcp`）は、動作確認済みの固定バージョンで起動しなければならない（SHALL）。`latest` など、起動のたびに解決先が変わる指定を使ってはならない（MUST NOT）。固定バージョンは起動スクリプト内の1か所だけに書かれ、固定バージョンでは `browser_take_screenshot` の `filename` に指定した `.ui-review-tmp/` 配下のパスにスクショが保存されることを確認済みでなければならない（SHALL）。README（日英）は、固定バージョンの場所と、更新時の確認手順（バージョンの書き換え、スクショ1枚の保存先の確認、外れた場合に `ui-reviewer.md` の filename の前提を見直すこと）を記載しなければならない（SHALL）。

#### Scenario: 固定バージョンで起動する

- **WHEN** プラグインの撮影用 MCP が起動する
- **THEN** `npx` に渡る `@playwright/mcp` の指定は `@latest` ではなく固定バージョンで、同じ指定がどの起動でも使われる

#### Scenario: スクショが一時ディレクトリに保存される

- **WHEN** 固定バージョンの MCP で `browser_take_screenshot` を `filename: ".ui-review-tmp/check.png"` で実行する
- **THEN** プロジェクト直下の `.ui-review-tmp/check.png` にファイルができる

#### Scenario: バージョンを更新する人が手順を見つけられる

- **WHEN** 利用者が README の Playwright MCP の更新の項を読む
- **THEN** 書き換える場所、撮影して確認する方法、確認で外れたときの見直し先が分かる
