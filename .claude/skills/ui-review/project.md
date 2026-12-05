# /ui-review のプロジェクト設定

<!-- status: configured -->

このリポジトリには本物のアプリが無いので、動作確認用のサンプルアプリ（`tests/ui-review-fixtures/sample-app/`、AIっぽさをわざと入れた AI 版）と、誤検出を測るための評価用見本（`tests/ui-review-fixtures/careful-app/`、丁寧版。罠の一覧は同ディレクトリの README.md）を対象にしている。下の「アプリの概要」「技術スタック」は AI 版のもので、丁寧版も同じ構成（素の HTML + CSS、1ページ、デザイントークンは `styles.css` の `:root`、アイコンは SVG）。

## アプリの概要

- 何のアプリか: 家計簿アプリ風の静的サンプル（Pocket Budget）。AIっぽいUI（角丸カード、絵文字アイコン、グラデーション、均一な余白と中央寄せ、既定のフォントと全部 semibold・見出しの一律の字間、「シームレスに」などの文言、一律の登場アニメーションと hover の浮き上がり）をわざと含む
- 主な利用者と使い方: /ui-review の動作確認（プレビュー画像の撮影、崩れ判定）に使う
- 主な対象の画面幅: スマホ中心

## 技術スタック

- フレームワーク: なし（素の HTML + CSS）
- ルーター: なし（1ページ）
- スタイリング: 素の CSS（`tests/ui-review-fixtures/sample-app/styles.css` の1ファイル、CSS 変数＋クラス名）
- デザイントークンの場所: `styles.css` の `:root`（`--radius` / `--pad` / `--shadow`）
- アイコン: 絵文字
- ダークモード: なし

## dev サーバー

- 起動コマンド: `node tests/ui-review-fixtures/sample-app/serve.mjs 5173 --source-attr`
- ベースURL: http://localhost:5173/
- 起動確認: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` が 200
- 丁寧版（home-careful）は別のサーバー: 起動コマンド `node tests/ui-review-fixtures/sample-app/serve.mjs 5174 tests/ui-review-fixtures/careful-app`、ベースURL http://localhost:5174/、起動確認は上のコマンドのポートを 5174 にしたもの
- ハッシュルーター: いいえ（`?reload=1` を付けたURLを経由すれば再読み込みになる）

## ソース位置の取得方法

- 方式: data属性
- 属性名: data-insp-path
- 書式: {file}:{line}:{col}:{tag}
- パスの基準: （リポジトリ直下）
- 導入しているプラグイン: なし。AI 版（5173）だけ、`serve.mjs --source-attr` がプラグインの代わりに属性を付けて配信する。丁寧版（5174）は属性が付かないので、属性が無いときの grep 戻りを確かめる場になる。

## ビューポート

撮影するビューポート。1つ目を主とする。

| 名前   | 幅×高さ | 用途         |
| ------ | ------- | ------------ |
| mobile | 390×844 | 主           |
| narrow | 320×640 | はみ出し確認 |

## 画面一覧

| 画面名（引数で受け付ける名前）  | URL                    | 主なファイル                                                                                     | spec の capability（OpenSpec を使う場合） | change 名              |
| ------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------- | ---------------------- |
| ホーム / home                   | http://localhost:5173/ | tests/ui-review-fixtures/sample-app/index.html, tests/ui-review-fixtures/sample-app/styles.css   | sample-app-home                           | ui-refine-home         |
| ホーム（丁寧版） / home-careful | http://localhost:5174/ | tests/ui-review-fixtures/careful-app/index.html, tests/ui-review-fixtures/careful-app/styles.css | sample-app-home-careful                   | ui-refine-home-careful |

## データの準備

- 方法: なし（静的ページで、最初から表示される）

## 撮影の固定日時

撮影中の日付は `.claude/skills/ui-review/fixtures/freeze-clock.js` で固定する（Playwright MCP の `--init-script` で読ませる。`.mcp.json` の設定）。Before と After を別の日に撮っても「今月」の見出しや集計が揃うよう、ここに固定日時を書いておく。

- 固定日時: `2026-01-15T12:00:00`（ローカル時刻。月の中旬・正午で、月末や日付の境目を避ける）
- 変え方: `freeze-clock.js` の `NOW` を書き換え、この欄も同じ値にして、Claude Code（Playwright MCP）を再起動する。
- データが実際の日付に依存するアプリでは、データに合う日時にする（例: 今月の取引が1月分だけなら、その月の中の日付）。
- 固定できているかは、撮影ごとに stabilize.js の `clock` で確かめる（レポートの「日付の固定」）。

## 変更の起票先

- OpenSpec: 使う
  - CLI のバージョンは `openspec --version`。spec 差分は必須（`openspec validate --strict` が delta 無しで落ちる）。書式の参考: `openspec/changes/archive/` の既存 change
  - spec 差分が必須でも、守る目的（情報の優先順位・配置・判別・操作など）の要件が無い change には要件を作らず、`.openspec.yaml` に `skip_specs: true` を付ける。
- テスト・lint のコマンド: `node --test "tests/ui-review-metrics/*.test.mjs"`
