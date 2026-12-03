---
name: ui-review
description: 指定した画面のフロントエンドから「AIが作ったっぽさ」（角丸カードの多用、飾りアイコン・絵文字、グラデーション・影、均一な余白と中央寄せ）を見つけ、実在アプリを参考にした修正方針を選択式で相談し、変更計画（OpenSpec の change など）として起票する。/ui-review <画面名> または /ui-review --verify <change名> で明示的に呼ばれたときだけ使う。
argument-hint: <画面名> | --verify <change名>
disable-model-invocation: true
---

# /ui-review

引数: `$ARGUMENTS`

分析は `ui-reviewer` サブエージェントに任せ、ユーザーとの相談・ファイル作成はこのメインの会話で行う。サブエージェントはユーザーに質問できないため、**選択肢の提示は必ずここで AskUserQuestion を使う**。

このスキルが使うファイル（すべて `.claude/skills/ui-review/` 配下）:

- `project.md` … このリポジトリの設定（画面一覧・URL・スタイリング・データの準備・起票先）。初回に作る
- `anti-patterns.md` … 検出基準
- `references.md` … 厳選した参考アプリ
- `templates/` … `project.md` と `docs/design-principles.md` のひな形

## 0. 準備（毎回）

1. 引数を解釈する。
   - `--verify <change名>` → 「検証フロー」へ。
   - それ以外 → 引数を画面名として「レビューフロー」へ。
2. `project.md` が無い、または `<!-- status: unconfigured -->` が残っていれば、先に「プロジェクト設定」を行う。
3. 画面名から `project.md` の画面一覧で URL を決める。
   - 一覧に無い名前なら、ルーティング定義を読み直して近い画面を探す。決められなければ一覧の画面を AskUserQuestion で選ばせる（4択まで。残りは「その他」で受ける）。
   - 引数が空なら、同じように画面一覧から選ばせる。
   - 「アプリ全体」のような画面名でない指定のときも、1回のレビューは1画面だけなので、選ばせる。
4. dev サーバーが起動しているか、`project.md` の「起動確認」で確かめる。
   - 起動していなければ、起動コマンドを Bash の `run_in_background` で起動し、出力に URL が出るまで待つ。ポートが変わった場合は出力の URL を使う。
   - 自分で起動したサーバーは、フローの最後に止める。
5. Playwright MCP（`mcp__playwright__*`）が使えるか確認する。使えなければ、`.mcp.json` に `playwright` サーバーを追加して Claude Code を再起動するよう伝えて止める（README の導入手順を案内する）。使えても、`.mcp.json` の `playwright` の args に `--init-script` と `.claude/skills/ui-review/fixtures/freeze-clock.js` が無ければ、「撮影中は日付が固定されない」ことを伝えてから、足して Claude Code を再起動するか（推奨）、このまま続けるかを AskUserQuestion で聞く。
6. `references.md` に参考アプリが1件も無ければ「参考リスト初期化」を先に行う。
7. `docs/design-principles.md` が無ければ、`templates/design-principles.md` をコピーして作る。
8. `.ui-review-tmp/` に前回の残りがあれば削除しておく。

## プロジェクト設定（初回のみ）

1. `templates/project.md` を `project.md` にコピーする。
2. リポジトリを調べて各欄を埋める。
   - `package.json`（scripts、依存関係）、README、ルーティング定義、スタイルの設定（Tailwind 設定・グローバル CSS・テーマファイル・UI ライブラリ）、アイコンの import、ビルドツールの設定（`base` やポート）。
   - `openspec/` があれば OpenSpec を使う。CLI があれば `openspec --version` を記録し、spec 差分が必須かを確かめる（既存の change が `specs/` を持っているか、`.openspec.yaml` に `skip_specs` があるかを見る）。
   - 撮影用のブラウザで空状態しか撮れない画面があるかを調べ、データの準備方法（開発用のシード、テストアカウント、ブラウザで実行するスクリプトなど）を探す。見つからなければ「なし」とし、必要なら後でユーザーが足せるように書いておく。スクリプトを新しく作る場合は `.claude/skills/ui-review/fixtures/` に置き、利用者の本番データに触れないもの（撮影用ブラウザの中だけで完結するもの）に限る。
   - ソース位置の取得方法: `package.json` の依存と、`vite.config.*` などビルド設定の import を、`templates/project.md` の「既知のプラグイン」の表と照らす。見つかれば方式 `data属性` と、そのプラグインの属性名・書式を記入し、モノレポなど Vite の root がリポジトリ直下でなければ「パスの基準」も記入する。見つからなければ方式 `grep`。**プラグインの導入や、依存関係・ビルド設定の変更はしない**（導入は利用者が README の手順で行う）。
   - 主な画面幅（スマホ中心か、デスクトップ中心か）を、レイアウトの `max-width` やビューポート設定、README から判断してビューポート表を調整する。
3. 埋めた内容の要点（画面一覧、dev サーバー、ソース位置の取得方法、ビューポート、データの準備、起票先）を短く示し、AskUserQuestion で「この設定で進める（推奨）／直したい点がある」を聞く。直したい点があれば反映する。
4. `<!-- status: unconfigured -->` を `<!-- status: configured -->` に書き換える。

## 参考リスト初期化（初回のみ）

1. `ui-reviewer` を `mode: seed-references` で呼ぶ。
2. 返ってきた候補を AskUserQuestion（`multiSelect: true`、1問4択まで。候補が5件以上なら複数問に分ける）で提示し、気に入ったものを選ばせる。各選択肢の description に「参考になる点」を入れる。
3. 選ばれたものだけを references.md の書式で追記する（追加日は今日の日付）。1件も選ばれなければ、references.md は空のまま、レビューでは Web 検索の参考だけを使う。

## レビューフロー

1. `git status --porcelain` を実行して出力を控え、`ui-reviewer` を `mode: review`、`screen: <画面名> (<URL>)` で呼ぶ。呼び出しが終わったら、もう一度 `git status --porcelain` を実行して控えと比べる（`.ui-review-tmp/` は ignore 済みなので出ない）。**差があれば**、差のあるファイルを利用者に伝えて止まり、相談には進まない。ui-reviewer はコードを編集しないので、差は想定外の変更である。
2. 返ってきた指摘（原因ごとにまとまっている）を件数の上限なく全件、1指摘＝1問として AskUserQuestion で提示する（1回4問まで。超えたら4問ずつ複数回に分け、全件聞き終えるまで続ける）。聞く順番はレポートの順（重大度スコア順。ui-reviewer が anti-patterns.md の「並び順」で並べたもの）のままにし、並べ替えない。確信度が低い指摘も外さない。
   - 最初の質問の前の本文で、レポートの「対象」の撮影の状態を伝える。「日付の固定: なし」なら、撮影中は日付が固定されていないので、今日の日付に依存する表示（「今月」の集計など）は Before/After の差分として出ることがあると伝え、`.mcp.json` の `--init-script`（freeze-clock.js）の足し方と Claude Code の再起動を案内する。「撮影の安定: 差分あり」なら、その範囲の変化は指摘の根拠にしていないことを伝える。「フォント: 読み込み失敗」があれば、その名前を伝える。「ソース位置」が「data属性の設定だがページに属性が無く grep で特定」なら、ソース位置の属性が dev サーバーに出ていないので、プラグインが dev サーバーで有効か（本番ビルドを見ていないか）を確かめるよう伝える。指摘はすべて grep で特定したものとして、そのまま相談に進む（止めない）。
   - `header`: 指摘の短縮名（12文字以内）
   - `question`: 「【重大度 <n>/9・確信度 <高|中|低>】<原因の要約>が原因で、<症状>。どう直しますか？」＋原因箇所を1文。症状が多いときは代表的なものを2〜3個挙げ、「ほか n 件」と書く。各案で症状がどう変わるかは、description と `preview` に書く。
   - `options`: 案A（推奨、ラベル末尾に「（推奨）」）、案B、案C、最後に「そのままにする」。description に参考アプリと影響範囲を1行で。`preview` に案のプレビューを入れる。
   - 共通の部品・クラス・デザイントークンに波及する案は、description の先頭に「【他画面にも影響】」と付ける。
   - **プレビュー画像**: AskUserQuestion は画像を表示できないので、各回の呼び出しの**直前に**、その回で聞く指摘ごとに画像へのリンク一覧を本文に出す（例: `F1: [注入前](.ui-review-tmp/preview-F1-before.png) / [案A](.ui-review-tmp/preview-F1-A.png) / [案B](.ui-review-tmp/preview-F1-B.png)`）。各選択肢の description の末尾に「画像: <パス>」（画像なしの案は「画像なし: <理由>」）、`preview` の1行目に `画像: <パス>`（画像なしは `画像なし: <理由>`）、2行目以降に従来の文字のプレビューを入れる。画像は CSS 注入による近似であることを、最初の回の本文で1回伝える。
   - レポートの「対象」に「未撮影」の案があれば、最初の回の本文でその件数と理由を伝え、該当の案の description と `preview` には「画像なし: 未撮影（<理由>）」と書く。推奨案が未撮影のときは、その旨を本文で明記する（手順どおりに撮れていないので、`ui-reviewer` に再実行を頼むかを利用者に聞いてよい）。
   - **落とした指摘**: レポートの「落とした指摘」節（ui-reviewer が提出前の反証で落とした指摘。プレビューで崩れて外れた「落とした案」とは別）に項目があれば、最初の回の呼び出しの前の本文で、件数と、各 D 番号のタイトル・理由を1行ずつ伝える（例: `落とした指摘 2件: D1 下部タブのアイコン — 良いアプリでも普通（…）`）。落とした指摘は選択肢に出さず、質問もしない。起票にも入れない。「なし」なら触れない。
   - ui-reviewer が「落とした案」にした案は選択肢に出さない（レポートの「落とした案」は、聞く前に本文で短く伝えてよい）。全案が落ちて案の無い指摘は、「そのままにする」だけを選択肢にして聞く。
3. 「その他」で自由記述された回答は、意図を自分の言葉で言い直して確認する。曖昧なら追加で1問だけ聞く。
4. **採用案どうしの矛盾・依存・重複を確認する**（全指摘の回答を集めたあと、起票の前に行う）。採用した案（「その他」で決まった内容を含む。「そのままにする」は除く）を並べ、各案が変える対象（トークン・クラス・コンポーネント・要素）と変え方を書き出す。`ui-reviewer` が書いた「衝突しうる案」「前提になる案」はヒントとして使うが、判定は必ずここで行う（原因が違う指摘どうしの衝突や、「その他」の案はヒントに載らない）。対象が重なる組ごとに、次のどれかに分ける。
   - **矛盾**: 同じ要素・トークン・クラスに両立しない変更をする（例: 「カードを外す」と「カードの角丸を小さくする」）。1組＝1問で AskUserQuestion にかける（1回4問まで）。選択肢は「<案X> を採る」「<案Y> を採る」と、両立する形を具体的に書ける場合だけ「両立する形に調整する: <内容>」。片方を外したことで前提が崩れた別の採用案があれば、その案についても「採る／やめる」を続けて聞く。矛盾が無くなるまで繰り返し、**矛盾が残ったまま起票しない**。
   - **依存**: 片方がもう片方の結果を前提にする（例: トークンの変更の上に画面固有の調整を重ねる）。質問せず、記録して tasks.md の並びと「（<番号> の後に行う）」に使う。
   - **重複**: 同じ変更を二重に行う。質問せず、1つのタスクにまとめる。
   - 矛盾が無ければ、確認の質問は出さずに次へ進む。
5. 採用された指摘が0件なら、`.ui-review-tmp/` を空にして終了する（矛盾の解消で採用が0件になった場合も同じ）。
6. 1件以上あれば、採用した指摘をすべて1つの change にまとめて「起票」へ。次回のレビューに先送りしない。

## 起票（1回のレビュー＝1 change）

change 名は `project.md` の画面一覧の change 名（無ければ `ui-refine-<画面名のkebab-case>`）。同名が既にあれば末尾に `-2`, `-3` を付ける。起票先は `project.md` の「変更の起票先」に従う。

### OpenSpec を使う場合

1. 既存の change（`openspec/changes/` と `openspec/changes/archive/`）を1つ読み、書式と文体を合わせる。
2. `openspec new change <change名>` で作る。
3. 下の「書く内容」を作成する。spec 差分が必須のプロジェクトでは、`specs/<capability>/spec.md` に見た目の要件を `## ADDED Requirements` で足す（各要件に `#### Scenario:` を1つ以上）。既存要件と名前が重ならないようにし、既存要件の書き換えが必要なら `## MODIFIED Requirements` に既存の要件全文をコピーしてから直す。
4. `openspec validate <change名> --strict` を実行し、通るまで直す。

### OpenSpec を使わない場合

1. `docs/ui-reviews/<change名>/` を作り、下の「書く内容」の proposal.md / tasks.md / screenshots/ を置く（spec 差分は作らない）。

### 書く内容

**`proposal.md`**

```markdown
# Proposal

## Why

<検出されたAIっぽさと、それが利用者にとって何の問題か（読む順番が分からない、押せる所が分からない等）>

## What Changes

- <採用した案ごとに1項目。参考アプリ名と、何を参考にしたかを明記>
- データや操作（保存される値、画面遷移）は変えない。

## Impact

- <変えるファイル・クラス・トークン・コンポーネント>
- 影響する他画面: <共通部品・トークンを変える場合に列挙。無ければ「なし（この画面だけ）」>
- テスト: <見た目の変更で期待値が変わりそうなテストがあれば挙げる>
- 検証: `/ui-review --verify <change名>` の Before/After スクショと実機で確認する。
- 参考スクショ: `screenshots/before-*.png`（計測値: `screenshots/before-metrics.json`）
- 撮影の固定日時: <レポートの「日付の固定」の clock.iso（固定できていなければ「なし」）>。verify で照合するため、必ず1行書く
- 目標の見た目: `screenshots/preview-*.png`（採用案の CSS を実画面に一時注入した近似。注入前は `preview-F<n>-before.png`）
```

OpenSpec の書式に `## Capabilities` などの節があれば、それも合わせて書く。

**`tasks.md`**

```markdown
# Tasks

## 1. 【トークン】<採用した案>

- [ ] 1.1 <具体的な変更。対象のファイルとクラス名・コンポーネント名まで書く>。開発者ツールで <ビューポート> にして <確認すること> を確認する

## 2. 【共通部品】<採用した案>

- [ ] 2.1 （1 の後に行う）<具体的な変更>。…

## 3. 【画面固有】<採用した案>

...

## N. 確認

- [ ] N.1 <lint・テストのコマンド> が通ることを確認する
- [ ] N.2 （ユーザーが実行）`/ui-review --verify <change名>` で Before/After を確認する。実装担当はこのタスクにチェックを付けない
```

tasks.md の並べ方:

- 見出しは層の順（トークン → 共通部品 → 画面固有）に並べ、同じ層の中では `ui-reviewer` が返した順（重大度スコア順）にする。最後に「確認」を置く。採用案がない層の見出しは作らない。見出しには層を付ける（`【トークン】` など）。
- 手順4で記録した依存のうち、層をまたぐものは、後に行うタスクの先頭に「（<番号> の後に行う）」と書く。同じ層の中の依存は、前提になるタスクを先に置いて表す。重複は1つのタスクにまとめる。
- proposal.md の What Changes も、同じ順に並べる。
- 検証フローで追記するタスクはこの並べ替えの対象にしない（検証タスクの直前に追記する）。

**`screenshots/`**: `.ui-review-tmp/` の `before-*.png` と `before-metrics.json` をここへ移動する（`mkdir -p` してから `mv`）。`recheck-*.png`（2回撮りの確認用）は移さない（`.ui-review-tmp/` ごと消える）。

- `before-metrics.json` は、ui-reviewer がビューポートごとに保存した計測値をまとめて作る: `node .claude/skills/ui-review/fixtures/metrics.mjs merge before .ui-review-tmp`。ビューポート別の一時ファイル（`before-metrics-<ビューポート名>.json`）は移さない。
- merge が失敗した（読めないファイルがある）場合や Node.js が無い場合は、`before-metrics.json` を作らずに起票を続け、最後にその旨を伝える。計測値を手で書き写して作らない。
- 採用0件で終わる場合は作らない（`.ui-review-tmp/` ごと消す）。
- プレビュー画像は、**採用した案**の `preview-F<n>-<案>.png` と、その指摘の `preview-F<n>-before.png` だけを `screenshots/` へ移す。不採用の案・採用しなかった指摘の画像、`preview-*.json`、`preview-metrics-*.json`、`preview-restore.json` は移さない（`.ui-review-tmp/` ごと消える）。採用案に画像が無い（画像なし）場合は何も移さない。proposal.md の Impact の「目標の見た目」の行は、移した画像がある場合だけ書く。

- `design.md` は、共通部品やデザイントークンを変えて他画面に影響する場合だけ作り、影響する画面ごとの見た目の変化と、採らなかった案とその理由を書く。

### 起票の後

1. `docs/design-principles.md` の該当する節に、採用した案の「方針ルール」を `- <ルール>（<change名>）` の形で追記する。既存ルールと重複・矛盾する場合は追記せず、AskUserQuestion で「既存ルールを更新する／今回は例外とする」を聞く。例外にするなら「例外」の節に書く。
2. `.ui-review-tmp/` を空にする（ディレクトリごと削除してよい）。自分で起動した dev サーバーがあれば止める。
3. 最後に、change のパスと「実装後に `/ui-review --verify <change名>` を実行する」ことだけを短く伝える。実装はしない。

## 検証フロー（--verify）

1. change のディレクトリ（`openspec/changes/<change名>/` または `docs/ui-reviews/<change名>/`）が存在し、`screenshots/before-*.png` があることを確認する。無ければ理由を伝えて止める。
2. change 名と proposal.md から対象画面を特定し、`project.md` の画面一覧で URL を決める。準備の4・5・8を行う。
3. `ui-reviewer` を `mode: verify`、`screen: <画面名> (<URL>)`、`change: <change のディレクトリ>` で呼ぶ。
4. 計測値をまとめ、差分を出す:
   1. `node .claude/skills/ui-review/fixtures/metrics.mjs merge after .ui-review-tmp` で `after-metrics.json` を作る。
   2. change の `screenshots/before-metrics.json` があれば、`node .claude/skills/ui-review/fixtures/metrics.mjs diff <change>/screenshots/before-metrics.json .ui-review-tmp/after-metrics.json` を実行し、出力（Markdown の差分表）を手を加えずに控えておく。差分を自分で計算したり、値を書き換えたりしない。
   3. 差分表を出せない場合は、その理由を控えておく: `before-metrics.json` が無い（計測導入前に起票された change）／Node.js が無い／merge が失敗した（エラーに出たファイル名も）。
   4. merge できていれば、`node .claude/skills/ui-review/fixtures/metrics.mjs judge .ui-review-tmp/after-metrics.json` を実行し、出力（閾値判定の表と「超えた閾値」の行）を手を加えずに控えておく。実行できない場合（Node.js が無い／merge が失敗した）は、その理由を控えておく。
5. after 画像と `after-metrics.json` を `.ui-review-tmp/` から change の `screenshots/` へ移動し（同名があれば上書き。ビューポート別の一時ファイルは移さない）、`.ui-review-tmp/` を空にする。
6. 結果を伝える。どの場合も、最初に「計測値の差分」として 4 で控えた差分表（出せなかった場合はその理由）を載せ、その下に「閾値判定（After）」として 4 で控えた judge の出力（出せなかった場合はその理由）を載せる:
   - すべてOKで新たな問題も副作用もなければ、tasks.md の検証タスクにチェックを付け、完了を伝える（アーカイブは通常のフローで行う）。
   - 要修正・新たなAIっぽさ・副作用・その他の気になる点があれば、全件を1件＝1問で AskUserQuestion にかけ（「このchangeで直す（推奨）」「問題ない」。1回4問まで、超えたら複数回に分ける）、「このchangeで直す」を選んだものを、具体的な変更と確認方法を書いたタスクとして tasks.md の検証タスクの直前に追記する。仕様に関わるもの（並び順など）は spec 差分と proposal にも反映し、OpenSpec なら `validate --strict` を通す。検証タスクはチェックしないまま残す。
7. 自分で起動した dev サーバーがあれば止める。

## やらないこと

- このスキルの中でアプリのコードを編集しない。実装は通常のフロー（OpenSpec なら apply）で行う。
- 指定されていない画面をレビューしない（共通部品の影響確認のための撮影は除く）。
- 指摘を件数で絞ったり、次回のレビューに先送りしたりしない。見つかった指摘は1回のレビューで全件相談し、採用分を1つの change で直す。
