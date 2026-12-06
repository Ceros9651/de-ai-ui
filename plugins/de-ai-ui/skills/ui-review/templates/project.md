# /de-ai-ui:ui-review のプロジェクト設定

<!-- status: unconfigured -->

このファイルは `/de-ai-ui:ui-review` を初めて実行したときに、リポジトリを調べて自動で埋められる。
手で直してもよい。`status` が `unconfigured` のあいだは、/de-ai-ui:ui-review は最初にこのファイルの設定を行う。

## アプリの概要

- 何のアプリか: <例: 自分ひとり用の家計簿 PWA>
- 主な利用者と使い方: <例: スマホのホーム画面から毎日開いて、出費を記録し月の集計を見る>
- 主な対象の画面幅: <スマホ中心 / デスクトップ中心 / 両方>

## 技術スタック

- フレームワーク: <例: React 19 + Vite>
- ルーター: <例: react-router-dom（HashRouter）。定義は src/App.tsx>
- スタイリング: <例: 素の CSS（src/index.css の1ファイル、CSS 変数＋クラス名） / Tailwind / CSS Modules / UI ライブラリ名>
- デザイントークンの場所: <例: src/index.css の :root / tailwind.config.ts の theme>
- アイコン: <例: なし（絵文字） / lucide-react / heroicons>
- ダークモード: <例: prefers-color-scheme で切り替え / class="dark" / なし>

## dev サーバー

- 起動コマンド: <例: npm run dev>
- ベースURL: <例: http://localhost:5173/>
- 起動確認: <例: curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/ が 200>
- ハッシュルーター: <はい / いいえ>（はいの場合、同じURLへの移動では再読み込みにならないので、`?reload=1#/...` のようにクエリを付けたURLを経由して再読み込みする）

## ソース位置の取得方法

指摘の「該当コード（ファイル:行）」を、DOM の要素に埋め込まれたソース位置の属性から求めるかを決める。Tailwind や shadcn のように同じクラスが共通コンポーネントにあるとき、クラスを組み立てる `clsx` / `cn()` を使うとき、grep では該当コードがずれたり見つからなかったりする。属性があれば、画面に見えている要素から書かれた場所を直接たどれる。

- 方式: <data属性 / grep>（プラグインが無ければ `grep`。この欄や節が無い project.md も `grep` として扱う）
- 属性名: <例: data-insp-path>（方式が grep なら「なし」）
- 書式: <例: {file}:{line}:{col}:{tag}>（使えるトークンは `{file}` `{line}` `{col}` `{tag}`。`{file}` と `{line}` は必須）
- パスの基準: <属性のパスがどのディレクトリからの相対か。リポジトリ直下なら空。モノレポで Vite の root が `apps/web` なら `apps/web/`>
- 導入しているプラグイン: <例: code-inspector-plugin（dev サーバーでのみ付く） / なし>

既知のプラグイン（`package.json` の依存と、`vite.config.*` などでの import から見つける）:

| プラグイン | 属性名 | 書式 |
| ---------- | ------ | ---- |
| code-inspector-plugin | `data-insp-path` | `{file}:{line}:{col}:{tag}` |
| vite-plugin-vue-inspector | `data-v-inspector` | `{file}:{line}:{col}` |

- プラグインの導入は利用者が行う（/de-ai-ui:ui-review はアプリの依存関係とビルド設定を変更しない）。手順は README の「ソース位置の取得（任意）」。
- 属性は dev サーバーでだけ付く。dev サーバーでプラグインが無効だと、ページに属性が1件も無いので、レポートにその旨が出て grep で特定される。

## ビューポート

撮影するビューポート。1つ目を主とする。

| 名前      | 幅×高さ  | 用途                     |
| --------- | -------- | ------------------------ |
| mobile    | 390×844  | 主                       |
| mobile-sm | 360×740  | はみ出し確認             |
| desktop   | 1440×900 | デスクトップ向けの画面のみ |

## 画面一覧

| 画面名（引数で受け付ける名前） | URL | 主なファイル | spec の capability（OpenSpec を使う場合） | change 名 |
| ------------------------------ | --- | ------------ | ----------------------------------------- | --------- |
| <ホーム / home>                | <http://localhost:5173/> | <src/pages/HomePage.tsx> | <monthly-summary> | ui-refine-home |

- 動的なパラメータが要る画面は、下の「データの準備」で入る固定の ID を使う。

## データの準備

撮影用のブラウザ（Playwright）は利用者の端末とは別で、データが空のことが多い。空のままでは空状態しか撮れない画面がある場合、撮影前にデータを用意する方法をここに書く。

- 方法: <なし / 開発用のシード（例: npm run db:seed） / ログイン用のテストアカウント / ブラウザで実行するスクリプト（例: .ui-review/seed.js を browser_evaluate で実行）>
- 手順: <具体的な手順>
- 注意: 利用者の本番データには触れない方法に限る。

## 撮影の固定日時

撮影中の日付は、プラグインの Playwright MCP が起動するときにこの節の固定日時を読んで固定する。Before と After を別の日に撮っても「今月」の見出しや集計が揃うよう、ここに固定日時を書いておく。

- 固定日時: `<例: 2026-01-15T12:00:00>`（ローカル時刻。月の中旬・正午で、月末や日付の境目を避ける）
- 変え方: この欄だけを書き換えて、Claude Code を再起動する（プラグインのファイルは編集しない）。値は `YYYY-MM-DDTHH:MM:SS` で書く。欄が無いか日時として読めなければ、`2026-01-15T12:00:00` で固定する。
- データが実際の日付に依存するアプリでは、データに合う日時にする。
- 固定できているかは、撮影ごとに stabilize.js の `clock` で確かめる（レポートの「日付の固定」）。

## 変更の起票先

- OpenSpec: <使う / 使わない>
  - 使う場合: <CLI のバージョン、spec 差分が必須か（`openspec validate --strict` が「delta が無い」で落ちるか）、既存 change の書式の参考にするパス>
  - spec 差分が必須でも、守る目的（情報の優先順位・配置・判別・操作など）の要件が無い change には要件を作らず、`.openspec.yaml` に `skip_specs: true` を付ける。
  - 使わない場合: `docs/ui-reviews/ui-refine-<画面>/` に proposal.md / tasks.md / screenshots/ を書き出す。
- テスト・lint のコマンド: <コマンド / なし>
  - コマンドは1つずつバッククォートで囲んで書く（例: `npm run lint`、`npm test`）。どちらも無いプロジェクトは、バッククォートなしで「なし」と書く。
  - `/de-ai-ui:ui-review --verify` がリポジトリ直下でそのまま実行するので、ファイルを書き換えず、自分で終了する形にする（`--fix` やウォッチモードを付けない）。
