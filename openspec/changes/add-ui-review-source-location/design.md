# Design

## Context

- `/ui-review` は他のリポジトリにコピーして使うスキルで、このリポジトリ自体には Vite のアプリが無い。対象の見本は素の HTML の `sample-app`（AI 版、5173）と `careful-app`（丁寧版、5174）で、`tests/ui-review-fixtures/sample-app/serve.mjs` が配信する。
- `ui-reviewer` はコードを編集せず、Bash で実行してよいのは `metrics.mjs` の `judge` / `breakage` / `same` だけ。ブラウザで動かす JS は固定ファイル（`measure.js`、`inject-preview.js`、`stabilize.js`）の全文を渡す方針で、プレースホルダを置き換える形は `inject-preview.js` が先例。
- review の手順5（検出）で症状ごとに「該当コード path:line」を出し、指摘ごとの「原因箇所」は層（トークン → 共通部品 → 画面固有）まで遡って決める。今の該当コードはクラス名・文言の grep とコード読解で求めている。症状のセレクタは、今は S1 だけがプレビュー撮影用に持つ。
- 既存のソース位置プラグインの例:
  - code-inspector-plugin（React / Vue / Svelte などに対応）: `data-insp-path="<path>:<line>:<col>:<tag>"`。パスは既定で Vite の root 相対。
  - vite-plugin-vue-inspector: `data-v-inspector="<path>:<line>:<col>"`。
  - どちらも dev サーバーでのみ付き、本番ビルドには付かない。

## Goals / Non-Goals

**Goals:**
- 属性があれば、症状の該当コードを grep の推測ではなく属性の `file:line` にする。
- 属性の読み取りと解釈を固定のスクリプトとコマンドにし、node のテストで解釈を確かめられるようにする。
- 属性が無い・使えない症状だけが grep に戻り、どちらで特定したかがレポートで分かる。

**Non-Goals:**
- 独自のプラグインを同梱すること、利用者のアプリにプラグインを導入すること。
- React の fiber（`_debugSource` など）やソースマップから位置を求めること。
- verify / seed-references で位置を求めること（新しい指摘を作らないため）。
- 原因箇所を自動で求めること（読解で遡るのは従来通り）。

## Decisions

### 1. 既存プラグインの属性を、属性名と書式の設定で読む

`project.md` の新しい節「ソース位置の取得方法」:

```
- 方式: data属性 / grep
- 属性名: data-insp-path
- 書式: {file}:{line}:{col}:{tag}
- パスの基準: （空ならリポジトリ直下。例: apps/web/）
- 導入しているプラグイン: code-inspector-plugin（dev サーバーでのみ付く）
```

書式はトークン `{file}` `{line}` `{col}` `{tag}` と区切り文字の並びで書く。`{file}` 以外は省略可。ひな形には既知のプラグインの対応表（code-inspector-plugin → `data-insp-path` / `{file}:{line}:{col}:{tag}`、vite-plugin-vue-inspector → `data-v-inspector` / `{file}:{line}:{col}`）を置き、初回設定はこの表と `package.json` の依存・`vite.config.*` の import を照らして記入する。表に無いプラグインは利用者が手で書ける。

代替案: 独自プラグインの同梱は、フレームワークごとの保守を抱えるので採らない（グリル Q1）。1プラグインに固定する案は、Vue 等で使えなくなるので採らない。

### 2. 読み取りは固定スクリプト `locate-source.js`、解釈は `metrics.mjs source`

**`locate-source.js`**（関数式1つ、`inject-preview.js` と同じ形）: プレースホルダは `/*__SOURCE_ATTR__*/`（属性名）と `/*__SELECTORS__*/`（`{"S1-F1": "<セレクタ>", ...}` の JSON）の2つだけ。各キーについて `document.querySelector` で要素を取り、要素自身から `parentElement` をたどって最初に属性を持つ要素の値と段数（0 = 自身）を返す。セレクタが不正・要素が無い場合は `found: false` と理由。ページ全体の属性付き要素の数（`pageCount`）と `VERSION` を返す。ui-reviewer は `filename: ".ui-review-tmp/source-locations.json"` で保存する。

**`metrics.mjs source <source-locations.json> --format "<書式>" [--base "<パスの基準>"]`**: 次を行い、Markdown の表（症状キー / 位置 / 由来 / 理由）と最後に集計の1行（`data属性 a / data属性・祖先 b / grep c（ページの属性 n 件）`）を出す。

1. 書式を正規表現に直す。`{file}` は貪欲な `(.+)`、`{line}` `{col}` は `(\d+)`、`{tag}` は `([^:]*)`、ほかの文字はエスケープ。後ろの欄から当てるので、`C:\...` のようなコロンを含むパスも取れる。
2. ファイルの解釈: 絶対パスならリポジトリ直下（cwd）からの相対に直す（cwd の外ならエラー扱い）。相対パスならパスの基準を前に付ける。区切りは `/` に揃える。先頭の `/` は Vite の root 相対として扱い基準を付ける。
3. ファイルが有り、行が 1 以上かつ行数以内なら採用。由来は段数 0 なら `data属性`、1 以上なら `data属性・祖先（<n>段上）`。
4. 採用できないものは由来 `grep が必要`、理由は `要素なし` / `属性なし` / `書式に合わない` / `ファイルが無い` / `行が範囲外`。
5. `pageCount` が 0 なら、表の前に「ページに属性が1件も無い」の1行を出す。

解釈（手順1〜4）は関数として export し、`tests/ui-review-metrics/source.test.mjs` で確かめる。

代替案: `measure.js` に組み込む案は、VERSION が上がって Before/After の差分に警告が出るうえ、計測対象外の症状要素を拾えないので採らない（グリル Q5）。解釈をブラウザ内で完結させる案は、ファイルの存在確認ができず node でテストしにくいので採らない。

### 3. review 手順への組み込み

手順5（検出）の中、症状を洗い出して根本原因でまとめる**前**に行う:

1. 方式が `data属性` なら、候補の症状ごとに要素を指すセレクタを決め（主ビューポート、その症状が見える状態で）、`locate-source.js` を実行し、`metrics.mjs source` を実行する。状態を切り替えないと見えない症状は、その状態で別に実行してよい（ファイル名に状態を付ける）。
2. 表の位置を症状の該当コードにする。`grep が必要` の症状だけ従来通り grep で探す。
3. 根本原因でのまとめと層の判定は、該当コードの位置から import・クラス・トークンを読んで遡る（属性は呼び出し側の行を指すことが多い）。

返却フォーマットの症状の行は `S1: <見えること> — <path:line>（data属性 | data属性・祖先 | grep: <理由>）`。方式 `grep` のときは `（grep）` だけ。「対象」に `- ソース位置: <data属性 \`<属性名>\`（data属性 a / 祖先 b / grep c） / grep（設定） / data属性の設定だがページに属性が無く grep で特定（dev サーバーでプラグインが有効か確認）>` を足す。

Bash の許可に `node .claude/skills/ui-review/fixtures/metrics.mjs source ...` を足す。節が無い既存の `project.md` は方式 `grep` として扱う（ui-reviewer の定義に明記）。

### 4. 見本サーバーの `--source-attr`

`serve.mjs` の引数を `node serve.mjs [port] [dir] [--source-attr]`（フラグは位置を問わない）にする。付けたときだけ、`.html` の応答で `<body` より後ろの開始タグ（`<` + 英字で始まるタグ名。コメント・`</`・`<!` は除く。`script` / `style` の中身は飛ばす）に、`data-insp-path="<cwd からのリポジトリ相対パス>:<行>:<列>:<タグ名>"` を挿入する。行・列は元のファイルの開始タグ `<` の位置（1 始まり）。挿入は文字列操作のみで依存は増やさない。

付与する関数を export し、サーバーの起動は「直接実行されたときだけ」にして、`tests/ui-review-metrics/serve-source-attr.test.mjs` から関数を呼んで行・列を確かめる。属性名を code-inspector-plugin と同じにしたのは、利用者が実際に使う設定値（属性名・書式）をこのリポジトリでもそのまま試せるようにするため。

このリポジトリの `project.md` は方式 `data属性`・属性名 `data-insp-path`・書式 `{file}:{line}:{col}:{tag}`・基準は空。AI 版の起動コマンドに `--source-attr` を付け、丁寧版には付けない（グリル Q9）。

## Risks / Trade-offs

- [属性が呼び出し側の行を指し、原因が共通部品の中にある] → 属性は症状の該当コードにだけ使い、原因箇所は読んで遡ると手順と spec に書く。
- [プラグインがパスを絶対パスや root 相対で出し、モノレポでずれる] → 「パスの基準」の欄と、絶対パスをリポジトリ相対に直す処理。合わなければ `ファイルが無い` で grep に戻り、理由が表に出るので気付ける。
- [dev サーバーを編集中に撮ると、属性の行が保存前の内容とずれる] → review 中はコードを変えない前提（ui-reviewer は編集しない）。行が範囲外なら grep に戻る。範囲内のずれは検出できないので、該当コードは「その行から読む」起点として使う。
- [祖先の位置が遠く、症状と関係の薄い行を指す] → 段数を由来に出し、読む側が判断できるようにする。
- [`serve.mjs` の単純なタグ走査が属性値中の `<` などで誤る] → 見本の HTML に限った模擬なので、テストで見本の全タグの位置が一致することだけを保証する。

## Migration Plan

- 既存の `project.md`（節なし）は方式 `grep` として動くので、移行作業は不要。使いたい利用者は README の手順でプラグインを入れ、節を足す（または `project.md` を消して初回設定をやり直す）。
- 既存の change の記述は変えない。
