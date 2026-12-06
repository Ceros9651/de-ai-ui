# de-ai-ui

[English](README.en.md)

**生成AIで作ったフロントエンドの「AIっぽさ」を見つけて、実在アプリを参考に直すための Claude Code プラグイン。**

角丸カードだらけ、どこにでも付いたアイコンや絵文字、紫〜青のグラデーション、どこも同じ余白で中央寄せ。生成AIに画面を作らせると、こうした画一的な見た目になりがちです。

`/de-ai-ui:ui-review <画面名>` を実行すると、次の流れで進みます。

1. 画面のコードと実際の画面（Playwright のスクショと計測値）を突き合わせて、見つかった問題を、症状ではなく根本原因（UI ライブラリのテーマ設定・共通トークン・共通部品・繰り返している書き方）ごとにまとめ、件数の上限なくすべて指摘する。計測値は各カテゴリの数値の閾値で機械的に判定し、閾値を超えた項目は必ず検討する。指摘を出す前に「実在の良いアプリでも普通にやっていないか」「消すと使いにくくならないか」「見送りの目安に当たらないか」で反証し、耐えなかったものは誤検出として落とす（落とした指摘は理由付きでレポートに残り、相談の前に一覧で伝えられる）。各指摘には重大度スコア（影響範囲・ファーストビュー・操作の妨げを各0〜3点、合計0〜9）と確信度（高/中/低）が付き、重大度の高い順に並ぶ
2. 指摘ごとに（重大度の高い順に、`【重大度 7/9・確信度 高】` のような表示付きで）、実在アプリの手法を参考にした修正案を2〜3個、選択式で相談する（推奨案・影響範囲付き。「そのままにする」も選べる）。重大度3以下の軽微な指摘は、2件以上あれば1問にまとめ、「推奨案で一括採用／個別に選ぶ／すべてそのままにする」を選べる（個別の質問のあと、最後に聞く。他画面に影響する案や画像の無い案の指摘は一括に入れず、1件ずつ聞く）。各案は、CSS を実画面に一時的に当てたプレビュー画像（`.ui-review-tmp/preview-*.png`、近似）で見比べられる。当てると崩れる案は提案の前に落とされ、アプリのコードは変更されず、撮影後は画面が元に戻る。採用した案の画像は change の `screenshots/` に残り、`--verify` で目標の見た目の参考になる。採用した案どうしが矛盾していれば（例: 「カードを外す」と「カードの角丸を小さくする」）、起票の前に確認の質問が出る
3. 採用した案を変更計画として起票する（OpenSpec の change、または `docs/ui-reviews/` の proposal / tasks）。tasks.md は依存順（トークン → 共通部品 → 画面固有）に並ぶ。OpenSpec の spec 差分には、情報の優先順位や配置などの要件だけを書き（例: 合計は見出し行に表示される）、px や色などの値と、罫線・影のような描き方は書かない（値と描き方は tasks.md と `docs/design-principles.md` に書く）。そうした要件が1つも無い change には spec 差分を作らず、`skip_specs: true` を付ける。change の直下に `review.md` も保存する（先頭に相談結果、続けてレポートの原文。verify がこれを読んで判定に使う）
4. 採用した方針を `docs/design-principles.md` に一行ルールとして溜め、次回のレビューと新しい画面づくりに引き継ぐ。各ルールには適用範囲（`[全体]` か画面名）が付き、起票した時点では `[仮]` になる。仮のルールは次のレビューでは参考扱いで（反する案には衝突が示される）、範囲外の画面には当たらない。既存ルールを更新する場合も、旧ルールは verify を通るまで残る。verify せずにアーカイブ・削除した change の仮ルールは、次のレビューの初めに「確定する／削除する／残す」を聞く

実装した後は、`/de-ai-ui:ui-review --verify <change名>` で Before/After のスクショを比べ、タスクごとに直っているかを判定します。計測は同梱の固定スクリプトで行い、結果を change の `screenshots/` に `before-metrics.json` / `after-metrics.json` として保存するので、角丸・影・余白の種類・コントラストなどの Before/After の差分と、After でまだ超えている閾値も表で載ります。修正で新たに生まれた「AIっぽさ」や副作用（はみ出し、コントラスト、タップ領域など）も確かめます。共通部品やトークンなど他画面に影響する案を採用した change では、review の時点で影響する他画面の Before も撮っておき（その画面のレビューはしない）、verify で同じ組の After と比べて他画面の副作用を判定します。あわせて `project.md` の「テスト・lint のコマンド」を実際に実行して結果を報告します。失敗すれば修正タスクが tasks.md に追記され、失敗やコマンドが走らなかった（未実行）状態では完了になりません（欄が「なし」なら実行しません）。verify を実行するたびに回数 n が付き、After の画像と計測値は `after-<n>-mobile.png` や `after-<n>-metrics.json` のように前の回を残したまま保存され、change の直下に `verify-<n>.md`（判定・差分表・lint・テストの結果）が残ります。2回目以降の verify は `review.md` と前回の `verify-<n-1>.md` を読み、指摘の症状ごとに直ったかと、前回の要修正が直ったかを判定します。画面の指摘に「このchangeで直す」が1件も無く（指摘がすべて「問題ない」の場合を含む）、lint・テストが成功か「なし」なら通過となり、検証タスクにチェックが付いて、その change の方針ルールから `[仮]` が外れます。

判断の基準は「装飾を剥がすこと」ではなく、**情報の重みと操作の流れに合っているか**です。装飾を消しただけで使いにくくなる案は出しません。

## 検出するもの

| カテゴリ             | 例                                                                 |
| -------------------- | ------------------------------------------------------------------ |
| 角丸カードの多用     | 性質の違う情報がすべて同じ角丸の箱に入っている、カードの入れ子     |
| 飾りアイコン・絵文字 | 文字と同じ意味を繰り返すだけのアイコン、ナビゲーションの絵文字     |
| グラデ・影・意味のない色 | 紫〜青のグラデーション、全部に付いた影、意味を持つ色の飾りへの流用 |
| 均一な余白と中央寄せ | どこも同じ余白、数値の中央寄せ、結論がスクロールしないと見えない   |
| タイポグラフィ       | 既定のフォントのまま、全部 semibold、見出しだけ一律に字間を詰めている |
| 文言                 | 「シームレスに」「簡単に〜できます」などの汎用コピー、空状態の決まり文句 |
| アニメーション       | 一覧の全要素に同じ登場アニメーション、全部の hover で浮き上がる     |
| ライブラリ既定値     | shadcn / MUI の既定テーマのまま（直す場所はテーマ層）               |
| 方針違反             | `docs/design-principles.md` の確定ルール（範囲内）に反する箇所         |

基準の詳細（カテゴリごとの閾値、重大度と確信度の付け方）は [anti-patterns.md](plugins/de-ai-ui/skills/ui-review/anti-patterns.md) にあります。

## 必要なもの

- [Claude Code](https://claude.com/claude-code)
- Node.js（Playwright MCP を `npx` で起動するため。計測値の結合と差分の計算にも使う）
- 起動できる dev サーバーを持つ Web フロントエンド（React / Vue / Svelte など。スタイリングは CSS・Tailwind・CSS Modules・UI ライブラリのどれでもよい）
- 任意: [OpenSpec](https://github.com/Fission-AI/OpenSpec)。使っていれば change として起票し、使っていなければ `docs/ui-reviews/` に書き出します

## 導入

アプリのリポジトリ直下で実行します。このリポジトリを marketplace として登録し、プラグインを project スコープで入れます。

```sh
claude plugin marketplace add Ceros9651/de-ai-ui --scope project
claude plugin install de-ai-ui@de-ai-ui --scope project
```

- 追加されるのは `.claude/settings.json` の項目だけです。あなたの `.claude/skills/`・`.claude/commands/`・`.claude/agents/`・`.mcp.json` には触れません。`settings.json` をコミットすれば、チームで同じ設定を共有できます。
- project スコープを勧めるのは、撮影用の Playwright MCP がプラグインに同梱されていて、有効なプロジェクトでは起動するためです。
- スキル・コマンドには `de-ai-ui:` が付くので、同じ名前のスキルを持っていても別々に呼べます。

入れたら Claude Code を再起動し、プラグインの `playwright` MCP サーバーの利用を許可します。初回はブラウザのダウンロードが走ることがあります。`.mcp.json` を手で編集する必要はありません。

更新するときは次を実行して、Claude Code を再起動します。

```sh
claude plugin marketplace update de-ai-ui
claude plugin update de-ai-ui@de-ai-ui --scope project
```

プラグインを更新したあとは、Claude Code を再起動してください。撮影用の関数（`window.__uiReview`）は起動時に読み込むため、再起動しないと古いものが動きます。再起動しないまま撮影を始めると、撮影は止まり、再起動を案内します。

新しい画面を作るときにも方針を守らせたい場合は、`CLAUDE.md` に追記します。

```markdown
## UIデザイン

フロントエンドの画面やコンポーネントを作成・変更するときは、必ず `docs/design-principles.md` を読んで従うこと。
ルールは行頭の適用範囲（`[全体]` か画面名）に当たる画面で守る。`[仮]` のルールは未検証なので、由来の change の実装以外では従わなくてよい。
角丸カードの多用、飾りアイコンや絵文字、グラデーションや強い影、均一な余白と中央寄せ、既定のフォント・汎用的な文言・一律の動きは避ける。
```

### あなたのリポジトリに保存されるもの

| 場所 | 内容 |
| ---- | ---- |
| `.ui-review/project.md` | プロジェクト設定（画面一覧・URL・撮影の固定日時など） |
| `.ui-review/references.md` | 選んだ参考アプリ |
| `.ui-review/` のその他 | 撮影用のデータ準備スクリプト（必要なときだけ） |
| `docs/design-principles.md` | 採用したデザイン方針 |
| `.ui-review-tmp/` | 撮影の一時ファイル（コミットしない） |

`.ui-review/` と `docs/design-principles.md` はコミットしてください。プラグインの外にあるので、更新や入れ直しをしても残ります。`.ui-review-tmp/` が `.gitignore` に無ければ、`/de-ai-ui:ui-review` が確認してから1行追記します。

撮影中の時計は `.ui-review/project.md` の「撮影の固定日時」（既定は 2026-01-15 正午）で止めます。これで、今日の日付に依存する表示（「今月」の集計など）が Before/After で揃います。変えるときはこの欄だけを書き換えて、Claude Code を再起動します。撮影の前には、フォントの読み込みを待ち、アニメーションを止めてから撮ります。

### 以前の `cp -r` で導入した場合

上の手順でプラグインを入れてから `/de-ai-ui:ui-review` を実行すると、`.claude/skills/ui-review/` にある設定済みの `project.md`、登録済みの `references.md`、自作のデータ準備スクリプトを見つけて、確認してから `.ui-review/` にコピーします。旧ファイルは変更も削除もしないので、次のものは手で削除してください。

- `.claude/skills/ui-review/` と `.claude/agents/ui-reviewer.md`（残すと旧 `/ui-review` が並んで残ります）
- `.claude/skills/grill-me/` と `.claude/skills/grilling/`
- `.claude/commands/opsx/` と `.claude/skills/openspec-*/`（旧手順で一緒にコピーされたものです。自分で OpenSpec を入れている場合は残してください）
- `.mcp.json` の `playwright` の項目のうち、`--init-script` が `.claude/skills/ui-review/` を指すもの
- `CLAUDE.md` に `.claude/skills/ui-review/` を指す記述があれば、その行を直します

## 使い方

```text
/de-ai-ui:ui-review ホーム                      画面をレビュー → 選択式で相談 → 変更計画を起票
/de-ai-ui:ui-review --verify ui-refine-home     実装後に Before/After のスクショで検証
```

初回だけ、次の2つが先に走ります。

- **プロジェクト設定**: リポジトリを調べて、画面一覧・URL・スタイリング・ソース位置の取得方法・ビューポート・データの準備方法・起票先を `.ui-review/project.md` にまとめます。内容を確認して進めます。
- **参考アプリの登録**: 同じジャンルの実在アプリの候補が出るので、気に入ったものを選ぶと `.ui-review/references.md` に登録されます。

実装は、起票された変更計画を使っていつものフローで行います（OpenSpec なら `/opsx:apply` など）。レビュー中にエージェントがアプリのコードを編集することはありません。

### 撮影の推奨構成（モック API）

撮影は、データが変わっても困らないモック API に繋いだ dev サーバーで行うことを推奨します。本番や他の人と共有している API に繋いだまま撮ると、操作を誤ったときにデータが変わります。「データを変えるボタンは押さない」は約束にすぎないので、接続先を安全にしておくのが確実です。

1. モック API を用意します（MSW、json-server など、リポジトリで使う方法で。ここでは方法を指定しません）。
2. dev サーバーを、モック API の URL に向けて起動します（例: `.env.local` で `VITE_API_URL=http://localhost:4010` を指定して `npm run dev`。変数名はリポジトリに合わせてください）。
3. `.ui-review/project.md` の「撮影時の API 接続先」に、種別 `モック` と接続先 URL を書きます。

`/de-ai-ui:ui-review`（`--verify` も同じ）は、撮影の前に種別を読みます。

- 種別が `モック` / `ローカル専用` / `なし` なら、そのまま撮影します。
- 種別が `共有` / `本番` なら、データが変わりうると警告して止まります。「中断する（推奨）」と「承知のうえで続行」を聞き、続行を選んだときだけ撮影します。
- 欄が無い、またはひな形のままなら、種別を聞いて `project.md` に書き足します（既存の内容は上書きしません）。

この確認は撮影を止めるためのもので、通信を遮断するものではありません。接続先が共有・本番のときは、撮影の前に必ず中断の判断をしてください。

### ソース位置の取得（任意）

Tailwind や shadcn では、同じクラスが共通コンポーネントにも画面にもあり、grep では指摘の「該当コード」がずれます。`clsx` や `cn()` で組み立てたクラスは grep では見つかりません。DOM にソースの位置を埋め込むプラグインが dev サーバーに入っていれば、画面に見えている要素から書かれたファイルと行を直接たどれます。

1. アプリ側で、ソース位置プラグインを入れます（/de-ai-ui:ui-review は導入しません）。例は [code-inspector-plugin](https://github.com/zh-lx/code-inspector)（React / Vue / Svelte など）。
   ```bash
   npm i -D code-inspector-plugin
   ```
   ```ts
   // vite.config.ts
   import { codeInspectorPlugin } from "code-inspector-plugin";
   export default defineConfig({ plugins: [codeInspectorPlugin({ bundler: "vite" })] });
   ```
   dev サーバーでだけ、各要素に `data-insp-path="src/pages/Home.tsx:42:7:div"` のような属性が付きます（本番ビルドには付きません）。
2. `project.md` の「ソース位置の取得方法」を埋めます（初回設定が、依存関係から既知のプラグインを見つけて埋めます）: 方式 `data属性`、属性名 `data-insp-path`、書式 `{file}:{line}:{col}:{tag}`、モノレポなら「パスの基準」。
3. 症状の該当コードが、その属性の `file:line`（`data属性` / `data属性・祖先` を付記）になります。属性が無い・使えない症状だけ従来通り grep で探します（`grep` を付記）。原因箇所は、その位置から読んで遡ります。

未導入のままでも、方式 `grep` で従来通り動きます。方式が `data属性` なのにページに属性が無いときは、レポートに「属性が見つからず grep で特定」と出るので、dev サーバーでプラグインが有効か確かめてください。

### 計画を詰める: `/de-ai-ui:grill-me`

修正方針を決める前や、変更計画を起票する前に `/de-ai-ui:grill-me` を実行すると、計画の分岐を1つずつ質問で詰めていきます。質問は番号付きのラウンドで出て、それぞれに推奨回答が付きます。コードを見れば分かる事実はエージェントが調べ、決めることだけを聞きます。

- 本体の `grilling` スキルは、`/de-ai-ui:grill-me` を使わなくても "grill" 系の依頼で自動で起動することがあります（上流の設定のまま）。
- `/de-ai-ui:grill-me` は、あなたが同じ名前のスキルを持っていても、このプラグインの `grilling` を呼びます。

## Playwright MCP のバージョンを更新する

同梱の撮影用 Playwright MCP（`@playwright/mcp`）は、動作確認済みのバージョンに固定しています（現在 0.0.86）。`@latest` にしないのは、`ui-reviewer.md` が前提にしている「`browser_take_screenshot` の `filename` はプロジェクト直下からの相対パスで、`.ui-review-tmp/` に保存される」という挙動がバージョン依存で、更新で黙って壊れうるためです。

バージョンは [`plugins/de-ai-ui/mcp/playwright.mjs`](plugins/de-ai-ui/mcp/playwright.mjs) の `PLAYWRIGHT_MCP_VERSION` の1か所だけです。上げるときは次の順で確認します。

1. `PLAYWRIGHT_MCP_VERSION` を新しいバージョンに書き換える。
2. 適当なディレクトリで `node plugins/de-ai-ui/mcp/playwright.mjs <そのディレクトリ>` を起動し、MCP クライアントから `browser_take_screenshot` を `filename: ".ui-review-tmp/check.png"` で1枚撮る。
3. そのディレクトリ直下の `.ui-review-tmp/check.png` にファイルができていることを確認する（フルの `/ui-review` を走らせる必要はありません）。
4. 別の場所にできる、または失敗する場合は、`plugins/de-ai-ui/agents/ui-reviewer.md` の「スクショの保存」の前提を見直してから上げる。

## 構成

```
.claude-plugin/marketplace.json      このリポジトリを marketplace にする定義
plugins/de-ai-ui/                    配布するプラグイン（利用者にコピーされるのはここだけ）
  .claude-plugin/plugin.json
  .mcp.json                          撮影用の Playwright MCP
  mcp/playwright.mjs                 起動スクリプト（.ui-review/project.md の固定日時を読んで時計を止め、撮影用の関数 window.__uiReview を読み込む。組み立ては clock.mjs）
  agents/ui-reviewer.md              分析担当のサブエージェント（コード読解・スクショ・計測・案作成。編集しない）
  skills/ui-review/
    SKILL.md                         /de-ai-ui:ui-review の流れ（設定・相談・起票・検証）
    anti-patterns.md                 検出基準（8カテゴリ＋方針違反。数値の閾値、重大度と確信度の基準）
    templates/                       project.md・references.md・design-principles.md のひな形
    fixtures/measure.js              固定の計測スクリプト（表示中の要素だけを件数と面積で集計。コントラスト比も測る）
    fixtures/metrics.mjs             計測値（metrics JSON）の結合、Before/After の差分表、閾値の判定（judge）、同じ画面の2回撮りの画素比較（same）
    fixtures/freeze-clock.js         撮影中の日付を固定する init script（起動スクリプトが日時を差し替えて使う）
    fixtures/stabilize.js            撮影前に毎回。フォントの読み込みを待ち、アニメーションを止め、日付の固定を確かめる
    fixtures/inject-preview.js       修正案の CSS を実画面に一時的に当てる
    fixtures/locate-source.js        症状の要素のソース位置の属性（data-insp-path など）を読む（方式が data属性 のときだけ。値の解釈は metrics.mjs source）
  skills/grill-me/                   /de-ai-ui:grill-me の入口（grilling を呼ぶだけ。mattpocock/skills から取り込み、呼び出し先の1行だけ改変）
  skills/grilling/                   質問攻めで計画を詰める本体（同じ取り込み元で無改変。SOURCE.md に取り込み元のコミット）
.claude/                             このリポジトリの開発用（OpenSpec のスキル・コマンドと settings.json）。配布しない
.ui-review/                          このリポジトリ自身の /de-ai-ui:ui-review の設定。配布しない
```

## このリポジトリの開発

- `.claude/settings.json` がこのリポジトリ自身を marketplace として登録し、プラグインを有効にしています。初回は信頼の承認を求められます。プラグインはその場のファイルを読むので、編集したら Claude Code を再起動すると反映されます。
- テストは `node --test "tests/ui-review-metrics/*.test.mjs"`、プラグインの定義の確認は `claude plugin validate plugins/de-ai-ui` です。
- `/opsx:propose` の中で計画を詰めるときは、各ラウンドの質問が選択式のポップアップ（AskUserQuestion）で出ます。

## 設計上の決めごと

- サブエージェントはユーザーに直接質問できないため、分析（`ui-reviewer`）と相談（メインの会話の AskUserQuestion）を分けています。
- 指摘は根本原因ごとにまとめ、1つの原因に対する案は1問の択一で出します。原因の違う案どうしの矛盾は、全回答を集めたあと起票の前にメインの会話で確認します（矛盾が残ったままでは起票しません）。
- 指摘は提出前に `ui-reviewer` 自身が反証し、反証に耐えなかったものを「落とした指摘」としてレポートに理由付きで残します（問いと落とす基準は [anti-patterns.md](plugins/de-ai-ui/skills/ui-review/anti-patterns.md) の「反証」）。効果は、AIっぽさを2つだけ入れた軽量版の見本（`tests/ui-review-fixtures/sample-app/`）と、丁寧に作った評価用見本（`tests/ui-review-fixtures/careful-app/`。紛らわしいが正当な要素の一覧は同ディレクトリの README）で確かめています。
- 撮影は、同じ画面を続けて2回撮って画素が一致することを毎回確かめます。一致しなければ、その範囲の変化は指摘の根拠に使いません。撮影の安定化（フォント・アニメーション・日付）は、Before と After の偽の差分を防ぐためのものです。
- 指摘の件数に上限はありません。1回のレビューで全件を相談し、採用したものは1つの change でまとめて直します（次回に先送りしません）。採用が8件以上で、共通部品・トークン・テーマの案と画面固有の案の両方があるときは、起票の前に「2つの change に分ける／1つにまとめる」を聞きます。分けた場合は、共通層の change を先に実装・verify し、画面固有の change はその後に行います。
- 参考にするのは実在するアプリだけです。テンプレート配布サイト、コンセプト作品、AI生成のショーケースは参考にしません。案の参考にアプリ名を出すときは、その手法が書かれた出典（`references.md` か、レビュー中に本文を確かめた URL）を必ず添えます。出典で裏付けられない手法は、アプリ名を出さず「一般的な手法（出典なし）」と書きます。
- 撮影用のブラウザは `--isolated` で起動し、利用者の端末のデータには触れません。空状態しか撮れない画面は、`.ui-review/project.md` の「データの準備」に撮影用のデータの入れ方を書けます。
- `/de-ai-ui:ui-review` は明示的に呼んだときだけ動きます（`disable-model-invocation: true`）。
- `/opsx:propose`（と `openspec-propose` スキル）は、change を作る前に `grilling`（`/de-ai-ui:grill-me` の本体。呼び出し名は `de-ai-ui:grilling`）で計画を詰めるよう手順 1b を追記しています（各ラウンドを AskUserQuestion のポップアップで聞く指示を含む）。これは OpenSpec が生成したファイルへの手作業の変更なので、`openspec update` で再生成したときは同じ手順を入れ直してください。

## ライセンス

[MIT](LICENSE)

`plugins/de-ai-ui/skills/grill-me/` と `plugins/de-ai-ui/skills/grilling/` は [mattpocock/skills](https://github.com/mattpocock/skills)（MIT, Copyright (c) 2026 Matt Pocock）のスキルを取り込んだものです（`grill-me` は呼び出し先のスキル名の1行だけ改変）。ライセンス全文と取り込み元は各ディレクトリの `LICENSE` と `SOURCE.md` にあります。
