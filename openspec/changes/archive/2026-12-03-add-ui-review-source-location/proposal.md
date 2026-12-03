# Proposal

## Why

`/ui-review` の指摘は症状ごとに「該当コード（ファイル:行）」を示すが、今は ui-reviewer がクラス名や文言を grep して当たりを付けている。Tailwind や shadcn では同じクラス列が共通コンポーネントや複数の画面にあるので grep の当たりが別の場所を指し、`clsx` や `cn()` で組み立てたクラスはそもそも grep で拾えない（PBI-10）。DOM 要素にソース位置を埋め込む既存の dev 用プラグイン（code-inspector-plugin の `data-insp-path` など）が入っていれば、画面に見えている要素から書かれた場所を直接たどれる。

## What Changes

- `project.md`（とひな形 `templates/project.md`）に新しい節「ソース位置の取得方法」を足す。欄は **方式**（`data属性` / `grep`）、**属性名**（例 `data-insp-path`）、**書式**（例 `{file}:{line}:{col}:{tag}`）、**パスの基準**（属性のパスがどのディレクトリからの相対か。例 `apps/web/`）。
- 初回設定（SKILL.md）で、`package.json` の依存と `vite.config.*` などから既知のプラグイン（code-inspector-plugin、vite-plugin-vue-inspector）を検出し、あれば方式 `data属性` と属性名・書式を、無ければ方式 `grep` を記入する。**プラグインの導入はしない**（利用者のアプリの依存とビルド設定は変えない）。README（日英）に導入の手順を書く。
- 新しい固定スクリプト `.claude/skills/ui-review/fixtures/locate-source.js`（関数式1つ。プレースホルダは属性名とセレクタ一覧の2つだけ）を、ui-reviewer が `browser_evaluate` で実行し、症状のセレクタごとに、要素自身、無ければ最寄りの祖先の属性値と、何段上か、ページ全体の属性付き要素の数を保存する。`measure.js` とその VERSION は変えない。
- `metrics.mjs` に `source` サブコマンドを足す。保存した結果を `project.md` の書式とパスの基準で解釈し、リポジトリ相対の `file:line` に直し、ファイルが有ることと行がファイルの行数以内であることを確かめ、症状ごとの位置と由来（`data属性` / `data属性・祖先` / `grep が必要`＋理由）を表で出す。ui-reviewer の Bash 許可に足す。
- ui-reviewer の review 手順で、方式が `data属性` のとき、症状の「該当コード」は `source` が出した `file:line` を使い、`（data属性）` / `（data属性・祖先）` を付記する。使えない値（属性が祖先にも無い、書式に合わない、ファイルが無い、行が範囲外）の症状だけ従来通り grep で探し `（grep）` を付記する。**原因箇所**（トークン・共通部品まで遡った場所）は、その位置から import・クラス・トークンを読んで遡る（属性の行をそのまま原因箇所にしない）。方式が `grep` のときは従来通りで、スクリプトは実行しない。
- レポートの「対象」に「ソース位置」の1行（方式、属性名、症状ごとの由来の件数）を足す。方式が `data属性` なのにページに属性が1件も無いときは「属性が見つからず grep で特定（dev サーバーでプラグインが有効か確認）」と書き、`/ui-review`（SKILL.md）が利用者に伝える。レビューは止めない。
- 動作確認用に、`tests/ui-review-fixtures/sample-app/serve.mjs` に `--source-attr` を足す。付けると HTML の `<body>` 内の各開始タグに、実際の行・列の `data-insp-path="<リポジトリ相対パス>:<行>:<列>:<タグ>"` を付けて配信する（プラグインの模擬）。このリポジトリの `project.md` は方式 `data属性` にし、AI 版（5173）だけ `--source-attr` 付きで起動し、丁寧版（5174）は付けない（属性が無いときの grep 戻りを確かめる場）。

## Capabilities

### New Capabilities

- `ui-review-source-location`: `/ui-review` の指摘の症状の該当コードを、DOM のソース位置属性があればそこから正確に特定し、無い・使えないときは症状単位で grep に戻す振る舞いと、その設定・報告。

### Modified Capabilities

（なし）— `ui-review-findings` の「症状には該当コードを示す」「原因箇所を示す」要件はそのまま満たす（該当コードの求め方が正確になるだけ）。計測（`ui-review-metrics`）、プレビュー（`ui-review-preview`）、撮影の安定化は変わらない。

## Impact

- 追加: `.claude/skills/ui-review/fixtures/locate-source.js`、`tests/ui-review-metrics/source.test.mjs`、`tests/ui-review-metrics/serve-source-attr.test.mjs`
- 変更: `.claude/skills/ui-review/fixtures/metrics.mjs`（`source`）、`.claude/agents/ui-reviewer.md`（review 手順、Bash の許可、返却フォーマットの「対象」と症状の行）、`.claude/skills/ui-review/SKILL.md`（初回設定の検出、0件の案内）、`.claude/skills/ui-review/project.md` と `templates/project.md`（新しい節、AI 版の起動コマンド）、`tests/ui-review-fixtures/sample-app/serve.mjs`（`--source-attr`、テストから読めるよう起動部分を分ける）、`README.md` / `README.en.md`
- 変わらないもの: `measure.js`・`inject-preview.js`・`stabilize.js`（VERSION も）、閾値と採点、反証、根本原因でのまとめ方、丁寧版 `careful-app` の中身
- 依存: 追加なし（プラグインは利用者が任意で入れる）
- 受入確認: AI 版（属性あり）で review したレポートの症状の該当コードが `（data属性）` 付きの `file:line` になり、その行が実際にその要素の開始タグであること。丁寧版（属性なし）と方式 `grep` では従来通り grep で該当コードが出て、レビューが最後まで進むこと。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ること。
