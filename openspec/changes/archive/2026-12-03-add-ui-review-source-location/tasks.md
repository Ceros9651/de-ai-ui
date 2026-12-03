# Tasks

## 1. 値の解釈（metrics.mjs source）

- [x] 1.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に、書式を正規表現に直す関数と、1件の属性値を `{ file, line }` に解釈する関数を export で足す（design.md の Decision 2 の手順1・2: `{file}` は貪欲、`{line}` `{col}` は数字、`{tag}` はコロン以外、絶対パスは cwd 相対に直し cwd 外はエラー、相対パスにはパスの基準を前置、先頭 `/` は root 相対、区切りは `/`）
- [x] 1.2 同じファイルに `source <source-locations.json> --format "<書式>" [--base "<基準>"]` を足す（Decision 2 の手順3〜5: ファイルの有無と行数の確認、由来 `data属性` / `data属性・祖先（<n>段上）` / `grep が必要` と理由 `要素なし`・`属性なし`・`書式に合わない`・`ファイルが無い`・`行が範囲外`、表と集計の1行、`pageCount` 0 の警告行）。`main` の使い方の表示にも足す
- [x] 1.3 `tests/ui-review-metrics/source.test.mjs` を作り、code-inspector 形式（`src/a.tsx:12:5:div`）、vue-inspector 形式（`src/A.vue:12:5`）、`C:\` を含む Windows の絶対パス、cwd 外の絶対パス、パスの基準の前置、書式不一致、存在しないファイル、行数超え、段数 0 と 2、要素なし、`pageCount` 0 の警告、を確かめる（存在確認はテスト内で作る一時ディレクトリを cwd 相当として渡せるようにする）。`node --test "tests/ui-review-metrics/*.test.mjs"` が全件通ることを確認する

## 2. 読み取りスクリプト（locate-source.js）

- [x] 2.1 `.claude/skills/ui-review/fixtures/locate-source.js` を Decision 2 のとおり作る（関数式1つ、`VERSION`、プレースホルダ `/*__SOURCE_ATTR__*/` と `/*__SELECTORS__*/` の2つだけ、要素自身から祖先へたどって最初の属性値と段数、不正セレクタ・要素なしは `found: false` と理由、`pageCount`）。先頭コメントに渡し方の約束（プレースホルダ以外を変えない、バッククォートと `${` を含めない）を書く
- [x] 2.2 AI 版を `--source-attr` 付きで起動した後（3.2 の後）に、Playwright MCP で `locate-source.js` を属性名 `data-insp-path`・セレクタ3つ（属性ありの要素、テキストしか無い子孫を持つ要素の子孫のセレクタ、存在しないセレクタ）で実行して保存し、`metrics.mjs source` に通して、表が `data属性` / `data属性・祖先` / `grep が必要（要素なし）` になり、示された行が `index.html` の該当タグの行であることを確かめる。丁寧版（属性なし）で実行し、`pageCount` 0 の警告が出ることも確かめる

## 3. 見本サーバー（serve.mjs --source-attr）

- [x] 3.1 `tests/ui-review-fixtures/sample-app/serve.mjs` を Decision 4 のとおり直す: 属性を付ける関数を export し、サーバーの起動は直接実行されたときだけにする。`--source-attr` を位置を問わず受け付け、`port` と `dir` の位置引数の解釈は今まで通り。付けたときだけ `.html` の応答で `<body` より後ろの開始タグに `data-insp-path="<cwd 相対パス>:<行>:<列>:<タグ>"` を挿入する（コメント・終了タグ・`<!`・`script` / `style` の中身は除く）。先頭コメントの使い方も直す
- [x] 3.2 `tests/ui-review-metrics/serve-source-attr.test.mjs` を作り、AI 版の `index.html` に関数を適用した結果の各属性について、元のファイルのその行・列に同じタグ名の開始タグがあること、`<body` より前のタグに属性が付かないこと、`--source-attr` なしでは中身がファイルと同一であること（関数を通さない経路）を確かめる。`node tests/ui-review-fixtures/sample-app/serve.mjs 5173 --source-attr` で起動し、`curl -s http://localhost:5173/` に属性が含まれ、`--source-attr` なしでは含まれないことを確かめる。テスト一式が通ることを確認する

## 4. 設定（project.md と初回設定）

- [x] 4.1 `.claude/skills/ui-review/templates/project.md` に節「ソース位置の取得方法」を足す（Decision 1 の欄、既知プラグインの対応表、節が無ければ方式 `grep` として扱うこと、プラグインは dev サーバーでのみ付くこと）。`dev サーバー` の節の後に置く
- [x] 4.2 `.claude/skills/ui-review/project.md` に同じ節を、方式 `data属性`・属性名 `data-insp-path`・書式 `{file}:{line}:{col}:{tag}`・基準は空（リポジトリ直下）・導入は「`serve.mjs --source-attr`（プラグインの模擬。AI 版だけ）」で足し、AI 版の起動コマンドを `node tests/ui-review-fixtures/sample-app/serve.mjs 5173 --source-attr` にする。丁寧版の起動コマンドは変えず、属性が無い見本であることを冒頭の説明に1文足す
- [x] 4.3 `.claude/skills/ui-review/SKILL.md` の「プロジェクト設定（初回のみ）」の手順2に、`package.json` の依存と `vite.config.*` などのビルド設定の import をひな形の対応表と照らして「ソース位置の取得方法」を埋めること、見つからなければ方式 `grep`、プラグインの導入・依存やビルド設定の変更はしないことを足す。手順3の要点に「ソース位置」を足す。読み直して、導入をうながす手順が入っていないことを確かめる

## 5. review 手順とレポート（ui-reviewer.md・SKILL.md）

- [x] 5.1 `.claude/agents/ui-reviewer.md` に、Decision 3 のとおり: 「最初に読むファイル」または制約に `locate-source.js` の渡し方（プレースホルダ2つだけ置き換える、その場で JS を書かない）、Bash の許可に `metrics.mjs source ...`、mode: review の手順5に属性から該当コードを求める手順（方式 `data属性` のときだけ、まとめる前に実行、`grep が必要` の症状だけ grep、原因箇所と層は読んで遡る、節が無ければ `grep`）を足す
- [x] 5.2 同じファイルの返却フォーマット（review）の症状の行を `— <path:line>（data属性 | data属性・祖先 | grep: <理由>）` にし、「対象」に「ソース位置」の行（方式・属性名・由来の件数、0件のときの文言）を足す。指摘の書式例と手順の文言が食い違っていないか、`該当コード` で grep して全箇所を確かめる
- [x] 5.3 `.claude/skills/ui-review/SKILL.md` のレビューフロー手順2の「最初の質問の前の本文」に、「対象」のソース位置が「data属性の設定だがページに属性が無い」なら、dev サーバーでプラグインが有効かを利用者に伝え、そのまま相談に進むことを足す

## 6. README

- [x] 6.1 `README.md` と `README.en.md` に「ソース位置の取得（任意）」の節を足す: 目的（Tailwind / shadcn / `cn()` で grep がずれる）、code-inspector-plugin の導入例（devDependencies への追加と `vite.config` への1行。dev のみ）、`project.md` の欄の書き方、未導入なら従来通り grep で動くこと。日英で内容が揃っていることを見比べて確かめる

## 7. 動作確認

- [x] 7.1 AI 版（`--source-attr` 付き）で `/ui-review home` の review を最後まで実行し（起票はしない）、レポートの「対象」のソース位置が `data属性 data-insp-path` で、症状の該当コードが `（data属性）` か `（data属性・祖先）` 付きの `file:line` になり、その行が `index.html` / `styles.css` を読んで実際にその要素の開始タグであることを確かめる。原因箇所が `styles.css` のトークン・クラスの行まで遡っていることも確かめる
- [x] 7.2 丁寧版（属性なし）で review を実行し、ソース位置が「属性が無く grep で特定」になり、SKILL.md が利用者に伝えたうえで相談に進むことを確かめる。続けて `project.md` の方式を一時的に `grep` にして AI 版で review し、`locate-source.js` が実行されず症状が `（grep）` で出て最後まで進むことを確かめ、`project.md` を戻す。`git status` で意図しない変更が残っていないことを確認する
