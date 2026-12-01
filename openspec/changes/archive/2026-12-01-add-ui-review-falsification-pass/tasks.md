# Tasks

## 1. 丁寧版見本アプリ

- [x] 1.1 `tests/ui-review-fixtures/sample-app/serve.mjs` を `node serve.mjs [port] [dir]` に広げる（`dir` は cwd からの相対パスで、省略時は serve.mjs のディレクトリ。`serve.mjs` 自体を配信しない制限と、`dir` の外を配信しない制限は残す）。`node tests/ui-review-fixtures/sample-app/serve.mjs 5173` と `... 5174 tests/ui-review-fixtures/careful-app` で、それぞれ `curl -s -o /dev/null -w "%{http_code}" http://localhost:<port>/` が 200 になり、`/serve.mjs` と `/../sample-app/index.html` が 404 になることを確認する
- [x] 1.2 `tests/ui-review-fixtures/careful-app/index.html` と `styles.css` を design.md の Decision 5 のとおり作る（AI 版と同じデータ、罠 T1〜T7 を含む）。Playwright で 390×844 と 320×640 を開いて崩れ・はみ出しが無いこと、`measure.js` を実行して `gradient.count` = 0、`contrast.failing.count` = 0、I1・I2・R2 が judge で「超え」になること（罠を閾値に乗せる設計どおり）を確認する
- [x] 1.3 `tests/ui-review-fixtures/careful-app/README.md` に、見本の目的と罠 T1〜T7 の一覧（関係する閾値・カテゴリ、指摘されるべきでない理由）を書く。1.2 の index.html に各罠が実在することを読み比べて確認する
- [x] 1.4 `.claude/skills/ui-review/project.md` の画面一覧に「ホーム（丁寧版） / home-careful」（URL `http://localhost:5174/`、主なファイル、capability `sample-app-home-careful`、change 名 `ui-refine-home-careful`）を足し、dev サーバーの節に丁寧版の起動コマンドを足す。表が崩れていないことを確認する

## 2. ベースラインの記録（ui-reviewer を変える前に行う）

- [x] 2.1 AI 版（5173）と丁寧版（5174）のサーバーを起動し、Agent ツールで `ui-reviewer` を `mode: review`、`screen: home (http://localhost:5173/)` と `screen: home-careful (http://localhost:5174/)` で1回ずつ呼ぶ。各実行の後に `.ui-review-tmp/` を消す。このタスクの時点で `.claude/agents/ui-reviewer.md` と `anti-patterns.md` が未変更であることを `git diff --stat` で確認してから呼ぶ
- [x] 2.2 この change の `evaluation.md` を作り、「導入前」として両見本の指摘一覧（F 番号・タイトル・カテゴリ）、丁寧版の各指摘が罠のどれに当たるか（当たらないものは「罠外」）、罠に当たる指摘の件数、AI 版で4カテゴリそれぞれが指摘されたかを表で書く。丁寧版で罠に当たる指摘が0件なら、1.2 に戻って罠を強め、2.1 からやり直す（1回やり直した。罠 T8〜T10 を足した第2版でも0件だったため、利用者の判断で合格ラインを「増やさない」に変え、それ以上は作り込まない。design.md の Decision 6 の追記）

## 3. 反証の基準（anti-patterns.md）

- [x] 3.1 `.claude/skills/ui-review/anti-patterns.md` の「方針違反」の後、「重大度と確信度」の前に「## 反証（提出前の自己検証）」節を足す（design.md の Decision 2: 3つの問いと各問いで書く根拠、落とす基準、部分的なら確信度「低」で残すこと、方針違反とコントラストは問い(1)(2)で落とさないこと）。「確信度」の「低」の定義に「反証が部分的に当たる」を足す。`node --test "tests/ui-review-metrics/*.test.mjs"` が通る（閾値表に触れていない）ことを確認する

## 4. ui-reviewer.md の更新

- [x] 4.1 `.claude/agents/ui-reviewer.md` の mode: review の手順5（検出）と6（採点）の間に「反証」の手順を足し、以後の手順番号を送る（Decision 1）。落とした指摘は採点・案作成・プレビュー撮影をしないこと、D 番号の振り方、F 番号は残した指摘だけに振ることを書く。本文中の手順番号の参照（「手順 6 の並べ替え」「手順8」など）を新しい番号に直し、`grep -n "手順" .claude/agents/ui-reviewer.md` で古い番号の参照が残っていないことを確認する
- [x] 4.2 返却フォーマット（review）に、指摘の「反証:」の行、「落とした指摘」節（「落とした案」節の前、常に置き、無ければ「なし」）、閾値判定の「超えの扱い」の `<ID>: 落とした指摘 D<n>` を足す（Decision 3）。4.1 の手順で書かせる項目がフォーマットにすべて出ていることを読み比べて確認する

## 5. SKILL.md と README の更新

- [x] 5.1 `.claude/skills/ui-review/SKILL.md` のレビューフロー手順2に、最初の質問の前の本文で落とした指摘の件数・タイトル・理由を伝えること、選択肢と起票には入れないことを書く（Decision 4）。既存の「落とした案」の記述と混同しない書き方になっていることを読み返して確認する
- [x] 5.2 `README.md` と `README.en.md` の流れの説明（手順1の箇条書きと「設計メモ」）に、提出前に反証して誤検出を落とし、落とした指摘は理由付きでレポートに残ることを1〜2行で足す。見本アプリの説明があれば丁寧版も足す。日英で内容が一致することを節ごとに読み比べて確認する

## 6. 導入後の評価と確認

- [x] 6.1 2.1 と同じ条件で、両見本に `ui-reviewer` を呼ぶ。レポートに「落とした指摘」節と各指摘の「反証:」の行が出ていることを確かめ、出ていなければ（定義が読み込まれていない）セッションを再起動してから実行し直す。各実行の後に `.ui-review-tmp/` を消す
- [x] 6.2 `evaluation.md` に「導入後」として 2.2 と同じ表と、落とした指摘の一覧（D 番号・反証した問い・理由）を書き、前後の比較と合否を書く。合格は、丁寧版の罠に当たる指摘が導入前の件数以下であること（導入前が0件なので0件）、AI 版の4カテゴリ（角丸カード・絵文字アイコン・グラデーションと影・均一な余白と中央寄せ）がすべて指摘に残ること。導入後も残った罠への指摘には、残った理由を書く。不合格なら 3・4 の基準を見直して 6.1 からやり直す
- [x] 6.3 `openspec validate add-ui-review-falsification-pass --strict` と `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 6.4 （ユーザーが実行）`/ui-review home-careful` を実行し、最初の質問の前に落とした指摘の一覧が本文で伝えられ、それらが選択肢に出ないことを確かめる。実装担当はこのタスクにチェックを付けない
