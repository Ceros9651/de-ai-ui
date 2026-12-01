# /ui-review のプロジェクト設定

<!-- status: configured -->

このリポジトリには本物のアプリが無いので、動作確認用のサンプルアプリ（`tests/ui-review-fixtures/sample-app/`）を対象にしている。

## アプリの概要

- 何のアプリか: 家計簿アプリ風の静的サンプル（Pocket Budget）。AIっぽいUI（角丸カード、絵文字アイコン、グラデーション、均一な余白と中央寄せ）をわざと含む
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

- 起動コマンド: `node tests/ui-review-fixtures/sample-app/serve.mjs 5173`
- ベースURL: http://localhost:5173/
- 起動確認: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` が 200
- ハッシュルーター: いいえ（`?reload=1` を付けたURLを経由すれば再読み込みになる）

## ビューポート

撮影するビューポート。1つ目を主とする。

| 名前   | 幅×高さ | 用途         |
| ------ | ------- | ------------ |
| mobile | 390×844 | 主           |
| narrow | 320×640 | はみ出し確認 |

## 画面一覧

| 画面名（引数で受け付ける名前） | URL                    | 主なファイル                                                                                   | spec の capability（OpenSpec を使う場合） | change 名            |
| ------------------------------ | ---------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------- |
| ホーム / home                  | http://localhost:5173/ | tests/ui-review-fixtures/sample-app/index.html, tests/ui-review-fixtures/sample-app/styles.css | sample-app-home                           | ui-refine-home       |

## データの準備

- 方法: なし（静的ページで、最初から表示される）

## 変更の起票先

- OpenSpec: 使う
  - CLI のバージョンは `openspec --version`。spec 差分は必須（`openspec validate --strict` が delta 無しで落ちる）。書式の参考: `openspec/changes/archive/` の既存 change
- テスト・lint のコマンド: `node --test "tests/ui-review-metrics/*.test.mjs"`
