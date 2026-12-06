# Design

## Context

- review のレポートは `ui-reviewer` の返却（Markdown）としてメインの会話に返り、メインはそれを AskUserQuestion に変換して相談し、proposal/tasks に要約して起票する。レポート自体はどこにも保存されない。
- `ui-reviewer` は Write を持たず、Bash も `metrics.mjs` の一部のコマンドしか実行できない。ファイルの作成・移動はメイン側が行う。
- 検証フロー（`SKILL.md`）の手順5は、`.ui-review-tmp/` の after 画像と `after-metrics.json` を「同名があれば上書き」で change の `screenshots/` へ移す。`ui-reviewer` が撮るファイル名は `after-<VP>.png` / `after-full-<VP>.png` / `after-dark-<VP>.png` / `after-<状態>-<VP>.png` / `after-<画面名>-<VP>.png` / `after-full-<画面名>-<VP>.png` と、ビューポート別の `after-metrics-<VP>.json`。
- verify の報告（タスク別判定、差分表、閾値判定、lint・テスト、相談の回答）も会話にしか残らない。
- 計測値の扱いは「LLM が書き写さない・暗算しない、スクリプトで出す」方針で、`metrics.mjs` には `node --test` のテストがある。

## Goals / Non-Goals

**Goals:**

- review のレポートと相談結果、verify の回ごとの判定と After が change に残り、後から経緯をたどれる。
- verify が元の指摘の症状と前回の判定を根拠に判定できる。

**Non-Goals:**

- 前回の After と今回の After の差分表（前回の判定は `verify-<n-1>.md` で読む）。
- 番号の無い既存の `after-*` の改名や移行。
- `ui-reviewer` に書き込みの権限を与えること。
- review の相談・起票の手順そのものの変更（保存する手順を足すだけ）。

## Decisions

### 1. review.md はメインが書き、相談結果を先頭に、原文を後に置く

起票の「書く内容」に `review.md` を足す。メインが、受け取ったレポートを原文のまま Write する。`ui-reviewer` に書かせると、絶対ルール（ファイルを作らない）を崩すことになる。

```markdown
# Review

- 画面: <画面名> (<URL>) / 日付: <起票日>
- 注: `.ui-review-tmp/` を指すパスの画像は保存していない（`screenshots/` へ移したものだけ残る）

## 相談結果

- F1: 案A を採用（<change名>）
- F2: そのままにする
- F3: 軽微の一括で案A を採用（<change名>）
- F4: その他 — <言い直して確かめた内容>（<change名>）
- 矛盾の解消: <あれば。F1 案A と F5 案B → F1 案A を採る>

## レポート（ui-reviewer の原文）

<返却をそのまま。screenshots/ へ移した画像のパスだけ書き換える>
```

- 相談結果の `（<change名>）` は2つに分けた場合だけ書く。分けた場合は両方の change に同じ全文を置く（レポートは1回のレビューの結果で、分けると対象・計測サマリなど共通部分の切り分けが要るため）。
- 書く時期は、`screenshots/` へ画像を移した後（移したファイルが決まってからパスを書き換える）。
- 代替案: 採用した指摘だけを抜粋 → 不採用の指摘や落とした指摘の経緯が残らない。

### 2. 回数 n は `metrics.mjs round <change のディレクトリ>` で決める

`<dir>/screenshots/` の `after-<n>-*`（正規表現 `^after-(\d+)-`）と `<dir>/verify-<n>.md` の n の最大に1を足して標準出力に1行で出す。どちらも無ければ 1。`screenshots/` が無くても 1。番号の無い `after-mobile.png` などは一致しないので数えない。

- 画像と記録の両方を数えるので、verify が途中で止まって画像だけ残った回や、記録だけ残った回があっても、次の回が前の回を上書きしない。
- 代替案: メインが `ls` で数える → テストできず、数え間違いがそのまま上書きにつながる。計測値と同じく、数え方はスクリプトに寄せる。
- `round` が実行できない（Node.js が無い）場合は verify を止めて理由を伝える。回数が決まらないまま保存すると上書きが起きうるため。

### 3. 回数を付けるのはメインの移動のとき

`ui-reviewer` は従来どおり `.ui-review-tmp/` に `after-*` で撮る。メインは検証フローの最初に `round` で n を決め、手順5で `after-` の直後に `<n>-` を入れた名前で `screenshots/` へ移す（`after-mobile.png` → `after-2-mobile.png`、`after-full-home-careful-mobile.png` → `after-2-full-home-careful-mobile.png`、`after-metrics.json` → `after-2-metrics.json`）。移す先に同名があれば上書きせず止まる（`round` が正しければ起きない）。ビューポート別の一時ファイル（`after-metrics-<VP>.json`）と `recheck-*` は従来どおり移さない。

- 差分表と judge は従来どおり `.ui-review-tmp/after-metrics.json` で出す（中身は移した `after-<n>-metrics.json` と同じ）。
- 代替案: `ui-reviewer` に回数付きの名前で撮らせる → ui-reviewer の撮影手順・ファイル名の記述がすべて変わり、capture・review との対称も崩れる。

### 4. ui-reviewer には n を渡し、前回の記録を読ませる

検証フローの呼び出しに `round: <n>` を足す。`ui-reviewer` の mode: verify の手順1で、`review.md`（あれば）と、n が2以上なら `verify-<n-1>.md`（あれば）を読む。

- タスク別判定は、採用した指摘（review.md の相談結果で採用になった F）の症状 S1, S2… ごとに解消したかを書く。計測値を根拠にするときは `review.md` の計測サマリの値と比べてよい。
- 前回の記録で「要修正」・新たなAIっぽさ・副作用・その他の気になる点として追記されたタスクがあれば、直ったかをそのタスクの判定で書く。
- `review.md` が無ければ「対象」に `review: なし（保存導入前の change）` と書いて従来どおり判定する。
- 返却フォーマット（verify）の「対象」に `review.md` と前回の記録の有無の行を足す。

### 5. verify-<n>.md は検証フローの最後にメインが書く

通過の判定まで終えた後（tasks.md・spec 差分を直し、validate を通した後）、change の直下に書く。

```markdown
# Verify <n>

- 日付: <実行日> / 結果: 通過 ／ 通過でない（<理由: 直すタスク n 件、lint・テストの失敗・未実行>）

## 計測値の差分
## 閾値判定（After）
## lint・テスト
## 相談結果
- <質問した項目ごとに「このchangeで直す」「問題ない」「その他（内容）」と、追記したタスク番号>
## レポート（ui-reviewer の原文）
```

- 差分表・judge の出力は控えたものを手を加えずに貼る。
- 置き場所は change 直下（記録は change 直下、画像と計測は `screenshots/`）。

## Risks / Trade-offs

- [長いレポートの書き写しで文面が変わる] → 「原文のまま。要約・省略しない。変えるのは移した画像のパスだけ」と手順に明記する。書き換えるパスはファイル名で機械的に決まる。
- [change のディレクトリが重くなる（verify ごとに画像が増える）] → 受け入れる。経緯を残すのが目的。不要なら利用者がアーカイブ前に消せる。
- [古い change では番号なしと番号付きの After が混在する] → 番号なしは「番号導入前の回」として残し、`round` は数えない。
- [数字で始まる画面名（例: `404`）の番号なしの影響画面の After（`after-404-mobile.png`）を回数と誤認する] → 起こるのはこの変更前の change で、その画面を影響画面にした場合だけ。次の回の番号が飛ぶだけで上書きは起きない。
