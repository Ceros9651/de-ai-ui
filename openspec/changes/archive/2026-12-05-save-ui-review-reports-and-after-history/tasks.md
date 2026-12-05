# Tasks

## 1. 回数を決めるコマンド

- [x] 1.1 `.claude/skills/ui-review/fixtures/metrics.mjs` に `round <change のディレクトリ>` を足す: `<dir>/screenshots/` の `^after-(\d+)-` と `<dir>/verify-(\d+).md` の n の最大＋1 を1行で出す（どちらも無い、`screenshots/` が無いときは 1）。番号なしの `after-*` は数えない。ファイル冒頭の使い方のコメントと、引数が合わないときの使い方の表示にも足す（design Decision 2）
- [x] 1.2 `tests/ui-review-metrics/round.test.mjs` を足し、空のディレクトリ→1、`screenshots/` 無し→1、番号なしの `after-mobile.png` だけ→1、`after-1-*` あり→2、`after-1-*` と `verify-2.md`→3、`after-2-*` だけ（1が欠けている）→3 を確かめる。`node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する

## 2. 起票で review.md を保存する

- [x] 2.1 `.claude/skills/ui-review/SKILL.md` の起票の「書く内容」に `review.md` を足す: 置き場所（change 直下）、書式（見出し・相談結果・原文）、相談結果の書き方（採用案／そのままにする／一括採用／その他の内容／矛盾の解消）、移した画像のパスだけを `screenshots/<名前>` に書き換えること、それ以外を要約・省略しないこと、`screenshots/` へ移した後に書くこと（Decision 1）。「OpenSpec を使わない場合」の置くファイルにも `review.md` を足す
- [x] 2.2 同じ `SKILL.md` の「分けた場合」に、両方の change に同じ全文の `review.md` を置き、相談結果の各行にその指摘を入れた change 名を書くことを足す。spec の「起票時に review.md を保存する」の3つの Scenario を手順の文面でたどれることを確認する

## 3. 検証フロー

- [x] 3.1 `SKILL.md` の検証フローの最初（手順1の確認の後）に `node .claude/skills/ui-review/fixtures/metrics.mjs round <change のディレクトリ>` で n を決める手順を足し、実行できなければ理由を伝えて止めることを書く。手順3の `ui-reviewer` の呼び出しに `round: <n>` を足す（Decision 2・4）
- [x] 3.2 手順5の移動を「`after-` の直後に `<n>-` を入れた名前で移す。同名があれば上書きせずに止まる」に直し、例（`after-mobile.png` → `after-<n>-mobile.png`、`after-metrics.json` → `after-<n>-metrics.json`、影響画面）を書く。手順4の差分・judge が `.ui-review-tmp/after-metrics.json` を使うままで食い違いが無いことを確認する（Decision 3）
- [x] 3.3 手順7の最後（通過の判定、tasks.md・spec 差分の修正と validate の後）に、change 直下へ `verify-<n>.md` を書く手順と書式を足す（結果・差分表・閾値判定・lint・テスト・相談結果・原文。控えた出力は手を加えずに貼る）（Decision 5）。以降の手順番号と他の節からの参照がずれていないことを読み返して確認する
- [x] 3.4 `.claude/agents/ui-reviewer.md` の入力に `round` を足し、mode: verify の手順1で `review.md` と（n が2以上なら）`verify-<n-1>.md` を読むこと、手順3のタスク別判定で採用した指摘の症状 S ごとの解消と、前回の要修正などで追記されたタスクが直ったかを書くこと、`review.md` が無ければ従来どおり判定することを足す。返却フォーマット（verify）の「対象」に `review.md` と前回の記録の有無の行を足す。「スクショの保存」の verify の行に、`.ui-review-tmp/` では従来どおり `after-*` で撮る（回数はメイン側が付ける）ことを書き添える。絶対ルール（ファイルを作らない、Bash の制限）が変わっていないことを確認する（Decision 4）

## 4. README

- [x] 4.1 `README.md` と `README.en.md` の verify の段落と起票の説明に、change に `review.md` が保存されること、verify が回ごとに `after-<n>-…` と `verify-<n>.md` を残し `after-metrics.json` の代わりに `after-<n>-metrics.json` になることを足す。日英で内容が一致することを読み比べて確認する

## 5. 確認

- [x] 5.1 `openspec validate save-ui-review-reports-and-after-history --strict` と `node --test "tests/ui-review-metrics/*.test.mjs"` が通ることを確認する
- [x] 5.2 （ユーザーが実行）サンプルアプリ（home）で `/ui-review home` から起票し、change 直下に `review.md` があり、相談結果と原文が載り、移した画像のパスが `screenshots/` を指すことを確かめる。続けて `/ui-review --verify <change名>` を2回実行し、`screenshots/` に `after-1-mobile.png` と `after-2-mobile.png`（と `after-1-metrics.json`・`after-2-metrics.json`）が両方あり、`verify-1.md`・`verify-2.md` があり、2回目の判定に症状 S ごとの解消と1回目の判定への言及があることを確かめる。結果をこのタスクの下に記録する。実装担当はこのタスクにチェックを付けない
  - 記録（2026-12-05、このチャットでユーザーが実行。対象は `ui-refine-home`）:
    - 起票: `/ui-review home` で採用 11 件を `ui-refine-home`（共通層）と `ui-refine-home-2`（画面固有）に分けて起票。両方の change 直下に `review.md` があり、相談結果と原文（ui-reviewer の報告）が載る。採用案の画像は `screenshots/preview-F*-A.png` などを指す。採用しなかった案の画像（`.ui-review-tmp/…`）は残らない。
    - verify: `/ui-review --verify ui-refine-home` を 2 回実行。`screenshots/` に `after-1-mobile.png`・`after-1-metrics.json` と `after-2-mobile.png`・`after-2-metrics.json` があり、`verify-1.md`・`verify-2.md` がある。
    - 2 回目の判定は、1 回目の未解決（2.2 明細の罫線化、2.3 `.tabs` の影）に言及している（`verify-2.md` の相談結果）。
    - `verify-2.md` の「レポート（ui-reviewer の原文）」は、当初は要約だったため、原文に貼り直した。
    - 確認に使った成果物（`ui-refine-home`・`ui-refine-home-2` の change、サンプルアプリの CSS、`docs/design-principles.md` の仮ルール、`references.md` の追記）は、確認後に取り除いた。コミットには含めない。
