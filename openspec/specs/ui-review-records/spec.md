# ui-review-records Specification

## Purpose
`/ui-review` の review のレポートと相談結果、verify の回ごとのレポートと判定を change に残し、verify が元の指摘・計測値と前回の判定を参照して判定できるようにする。

## Requirements

### Requirement: 起票時に review.md を保存する

review で change を起票するとき、change のディレクトリの直下に `review.md` を保存しなければならない（SHALL）。`review.md` は先頭に「相談結果」の節を持ち、レポートの指摘（F 番号）ごとに、採用した案、「そのままにする」、軽微の一括で採用したこと、または「その他」で決まった内容を1行で書かなければならない（SHALL）。続けて `ui-reviewer` のレポートを原文のまま載せなければならない（SHALL）。原文のうち、change の `screenshots/` へ移した画像を指すパスだけを `screenshots/<ファイル名>` に書き換え、それ以外の文面を要約・言い換え・省略してはならない（MUST NOT）。移さなかった画像のパスは書き換えず、そのパスの画像が保存されていないことを1回書かなければならない（SHALL）。

#### Scenario: 起票する

- **WHEN** 指摘3件のうち2件で案を採用し、1件を「そのままにする」として起票する
- **THEN** change の直下に `review.md` があり、相談結果に3件それぞれの扱いが書かれ、その下にレポートの全指摘・計測サマリ・閾値判定・落とした指摘が原文どおりに載っている

#### Scenario: 移した画像のパス

- **WHEN** 採用した案 F1 案A の `preview-F1-A.png` を `screenshots/` へ移して起票する
- **THEN** `review.md` の F1 案A の画像のパスは `screenshots/preview-F1-A.png` になり、採用しなかった F1 案B のパスは `.ui-review-tmp/preview-F1-B.png` のまま残る

#### Scenario: 2つの change に分ける

- **WHEN** 採用を共通層と画面固有の2つの change に分けて起票する
- **THEN** 両方の change に同じ全文の `review.md` があり、相談結果の各行にその指摘を入れた change 名が書かれている

### Requirement: verify は review.md と前回の verify の記録を読んで判定する

verify では、change に `review.md` があれば、それを読み、採用した指摘の症状（S1, S2…）ごとに解消したかをタスク別判定に書かなければならない（SHALL）。計測値を根拠にするときは、`review.md` の計測サマリや閾値判定の Before の値と比べてよい。前回の verify の記録（`verify-<n-1>.md`）があれば、それも読み、前回「要修正」とした点が直ったかを判定に書かなければならない（SHALL）。`review.md` が無い change では、従来どおり proposal・tasks と Before の画像で判定し、レポートの「対象」に `review.md` が無いことを書かなければならない（SHALL）。

#### Scenario: review.md がある change の verify

- **WHEN** 症状 S1, S2 を持つ指摘 F1 を採用した change を verify する
- **THEN** タスク別判定の F1 のタスクに、S1 と S2 のそれぞれが解消したかが書かれている

#### Scenario: 2回目の verify

- **WHEN** 1回目の verify で「要修正」となった点を直して、2回目の verify をする
- **THEN** 2回目の判定に、1回目の要修正の点が直ったかが書かれている

#### Scenario: review.md が無い change

- **WHEN** この仕組みより前に起票された（`review.md` が無い）change を verify する
- **THEN** verify は止まらずに判定し、レポートの「対象」に `review.md` が無いことが書かれている

### Requirement: verify の回数ごとに After と記録を残す

verify のたびに回数 n を決め、その回の After の全ファイル（各ビューポートの見える範囲とフルページ、ダーク、追加の状態、影響画面の画像、計測値）を `after-<n>-` で始まる名前で change の `screenshots/` に保存しなければならない（SHALL）。前の回の After のファイルを上書き・削除してはならない（MUST NOT）。n は1から始まり、change にある番号付きの After のファイルと verify の記録の回数の最大に1を足した値でなければならない（SHALL）。n はスクリプトで決め、LLM が数えて決めてはならない（MUST NOT）。番号の無い既存の `after-*` のファイルは回数に数えず、変えてはならない（MUST NOT）。

#### Scenario: 2回目の verify

- **WHEN** 1回 verify した change を、もう一度 verify する
- **THEN** `screenshots/` に `after-1-mobile.png` と `after-2-mobile.png` の両方があり、1回目の画像は変わっていない

#### Scenario: 番号の無い After がある古い change

- **WHEN** `screenshots/after-mobile.png`（番号なし）だけがある change を verify する
- **THEN** 今回の After は `after-1-mobile.png` として保存され、`after-mobile.png` はそのまま残る

### Requirement: verify の記録を verify-<n>.md として保存する

verify の最後に、change のディレクトリの直下に、その回の n を付けた `verify-<n>.md` を保存しなければならない（SHALL）。`verify-<n>.md` には、`ui-reviewer` の verify レポートの原文、計測値の差分表（出せなければその理由）、閾値判定（After）、lint・テストの結果、利用者への質問とその回答、通過したかどうかを載せなければならない（SHALL）。

#### Scenario: verify を終える

- **WHEN** 1回目の verify を終える
- **THEN** change の直下に `verify-1.md` があり、タスク別判定、差分表、lint・テストの結果、相談の回答、通過の判定が載っている
