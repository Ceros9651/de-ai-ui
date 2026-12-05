# Tasks

## 1. ui-reviewer.md

- [x] 1.1 `.claude/agents/ui-reviewer.md` の「入力」に `mode: capture` と `screens`（画面名と URL の一覧。capture のときのみ）を足し、「データの準備」「撮影の安定化」の見出しの対象（review / verify / プレビュー）に capture を加える。撮影の安定化の5（2回撮り）は capture では行わないことを明記する。読み返して、capture で計測・閾値の判定を行う記述が無いことを確認する
- [x] 1.2 同じファイルの「スクショの保存」に capture の命名を足す: `before-<画面名>-<ビューポート名>.png`（見える範囲）と `before-full-<画面名>-<ビューポート名>.png`（フルページ）。`<画面名>` は画面一覧の英字名（design Decision 3）。verify の行を `after-<画面名>-<ビューポート名>.png` / `after-full-<画面名>-<ビューポート名>.png` に直す
- [x] 1.3 同じファイルに `## mode: capture` の節を足す: 渡された各画面で、データを準備し、撮影の安定化の1〜4を行い、`project.md` の全ビューポートで見える範囲とフルページを撮る。指摘・計測・閾値の判定・プレビュー・ダークの撮影はしない。撮れなかった画面は理由を控えて次の画面に進む（Decision 1・3・4）
- [x] 1.4 同じファイルの mode: verify の手順5の「Impact に挙がった他画面も撮って確認する」を、Decision 6 のとおりに書き換える: Impact の影響画面ごとに Before と同じ組で After を撮り、`screenshots/` に同じ画面の Before があれば比べて副作用を判定し、無ければ After だけで判定して「Before なし」と書く
- [x] 1.5 同じファイルの返却フォーマットに `### capture`（画面ごとに撮ったファイル名、または「未撮影（<理由>）」。日付の固定とフォントの読み込み失敗）を足し、verify の「対象」に「影響画面: <画面名>: Before あり ／ Before なし（<理由>）」の行を足す。1.3・1.4 で書かせる項目がフォーマットに出ていることを読み比べて確認する

## 2. SKILL.md

- [x] 2.1 `.claude/skills/ui-review/SKILL.md` のレビューフローの手順5と6の間に「影響画面の撮影」を足す: 採用案に【他画面にも影響】があれば、影響範囲の画面を集めて画面一覧と突き合わせ（英字名・日本語名・主なファイル。対象画面は除く）、一覧に無いものは未撮影とする。残りの URL ごとに起動確認をして、動いていなければ準備の4の手順で起動する（自分で起動したものは最後に止める）。`git status --porcelain` を控えて ui-reviewer を `mode: capture` で呼び、呼んだ後に比べて差があれば止める（Decision 1・2・4）
- [x] 2.2 同じファイルの起票の proposal.md のひな形の「影響する他画面」を、Decision 5 の形（画面ごとに Before のパスか「未撮影（<理由>）」）に直す。`screenshots/` の説明に、影響画面の `before-<画面名>-*.png` / `before-full-<画面名>-*.png` も移すことを足す。「起票の後」の最後の伝達に、未撮影の影響画面があれば画面名と理由を伝えることを足す
- [x] 2.3 同じファイルの検証フローの手順2に、proposal.md の Impact の影響画面の URL についても準備の4（起動確認と起動）を行うことを足す。「やらないこと」の「共通部品の影響確認のための撮影は除く」を、review と verify の両方の影響画面の撮影を指すように直す。読み返して、レビューフローの手順番号の参照（「手順4で記録した依存」など）がずれていないことを確認する

## 3. README

- [x] 3.1 `README.md` と `README.en.md` の verify の説明（「実装した後は、`/ui-review --verify <change名>` で…」の段落）に、他画面に影響する案を採用した change では、影響する他画面の Before も review 時に撮っておき、verify で After と比べることを1文足す。日英で内容が一致することを読み比べて確認する

## 4. 確認

- [x] 4.1 `openspec validate capture-ui-review-impact-screens --strict` と `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 4.2 （ユーザーが実行）dev サーバーを :5173 だけ起動した状態で、ui-reviewer を `mode: capture`、`screens: home-careful (http://localhost:5174/)` で呼ぶ手順（SKILL.md の 2.1）をたどり、:5174 のサーバーが起動され、`.ui-review-tmp/` に `before-home-careful-mobile.png` / `before-home-careful-narrow.png` / `before-full-home-careful-mobile.png` / `before-full-home-careful-narrow.png` が撮られ、計測ファイル・プレビュー画像が無く、最後に :5174 のサーバーが止められることを確かめる。続けて、その画像を置いた change を verify し、`screenshots/` に同じ名前の after が揃い、副作用の判定が Before/After の比較に基づいていることを確かめ、結果をこのタスクの下に記録する。実装担当はこのタスクにチェックを付けない
  - 2026-12-05 利用者が capture と verify を実行して確認済み。
