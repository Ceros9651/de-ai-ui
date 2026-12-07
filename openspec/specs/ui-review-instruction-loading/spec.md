# ui-review-instruction-loading Specification

## Purpose
`/ui-review` の1回の実行でコンテキストに入る指示の量を抑えるため、指示を場面別・mode 別のファイルに分け、その場面で使う手順だけを読むようにする。分けても結果（指摘・計測・判定）は変えない。

## Requirements

### Requirement: メイン側は場面ごとの手順をその場面でだけ読む

`/ui-review` のスキル本体（起動時に読み込まれる部分）は、毎回使う準備と review の相談までの手順、場面の振り分けだけを持たなければならない（SHALL）。初回だけの手順（旧導入の引き継ぎ、ひな形からの作成、プロジェクト設定、参考リスト初期化）、起票の手順と書式、`--verify` の手順は、スキル本体とは別のファイルに置き、メイン側はその場面に入ったときにだけ読まなければならない（SHALL）。その場面に入らない実行では、それらのファイルを読んではならない（MUST NOT）。仮ルールの確定は review の見直しでも使うので、スキル本体に置く。

#### Scenario: 設定済みのリポジトリで review する

- **WHEN** `.ui-review/project.md` と参考リストがあるリポジトリで `/ui-review home` を実行し、相談で「起票しない」を選ぶ
- **THEN** メイン側は初回設定・起票・`--verify` の手順のファイルを読まずに終わる

#### Scenario: review の後に起票する

- **WHEN** review の相談で案を採用し、起票に進む
- **THEN** メイン側は起票の手順のファイルを読んでから change を作り、作られる change の構成と書式は分割前と同じである

#### Scenario: --verify を実行する

- **WHEN** `/ui-review --verify <change名>` を実行する
- **THEN** メイン側は `--verify` の手順のファイルを読み、review の相談・起票の手順のファイルは読まない

### Requirement: ui-reviewer は自分の mode の手順だけを読む

`ui-reviewer` のエージェント定義（毎回システムプロンプトに入る部分）は、全 mode に共通の手順（最初に読むファイル、絶対ルール、入力、データの準備、撮影の安定化、スクショの保存、計測、閾値の判定）だけを持たなければならない（SHALL）。各 mode（review・verify・capture・seed-references）の手順とその mode の返却フォーマットは mode ごとの別ファイルに置き、`ui-reviewer` は作業の最初に、渡された mode のファイルだけを読まなければならない（SHALL）。他の mode のファイルを読んではならない（MUST NOT）。mode のファイルが読めないときは、作業を始めずにその旨を返さなければならない（SHALL）。

#### Scenario: review の mode

- **WHEN** `ui-reviewer` が `mode: review` で呼ばれる
- **THEN** review の mode のファイルを読み、verify・capture・seed-references のファイルは読まず、返すレポートの節と書式は分割前と同じである

#### Scenario: mode のファイルが無い

- **WHEN** `ui-reviewer` が呼ばれ、その mode のファイルがプラグインに無い
- **THEN** 撮影を始めず、読めなかったファイルのパスを返す

### Requirement: 手順と書式を一か所にだけ書く

撮影・計測・閾値の判定の手順と、`ui-reviewer` のレポートの書式は、`ui-reviewer` 側の指示（エージェント定義と mode のファイル）にだけ書かなければならない（SHALL）。メイン側の指示は、それらをレポートの節名やファイル名で参照し、同じ内容を書き写してはならない（MUST NOT）。利用者とのやり取り、`.ui-review/` のファイル作成、起票の書式は、メイン側の指示にだけ書かなければならない（SHALL）。

#### Scenario: レポートの書式を変える

- **WHEN** review のレポートの節を1つ増やす
- **THEN** 書き換えるのは `ui-reviewer` 側の review の mode のファイルだけで、メイン側の指示にはその節の書式の写しが無い

### Requirement: 検出基準は判定に使う部分を変えずに短くする

`anti-patterns.md` は、閾値の表、計測の目安、見送りの目安、反証、重大度と確信度（確信度の上限がある閾値の一覧とその根拠を含む）の内容を変えてはならない（MUST NOT）。背景の説明、各カテゴリの「兆候」と「置き換えの方向」は短くしてよい（MAY）が、各カテゴリの節の見出しは残さなければならない（SHALL）。

#### Scenario: 閾値の表を確かめる

- **WHEN** 縮小後の `anti-patterns.md` で閾値表と確信度の上限の一致を確かめるテストを実行する
- **THEN** テストが通り、表の行と上限は縮小前と同じである

### Requirement: 分割先のファイルの存在をテストで確かめる

スキル本体と `ui-reviewer` のエージェント定義が読むよう指示している分割先のファイルは、すべてプラグイン内に存在しなければならない（SHALL）。存在しないファイルを指していれば、`node --test` のテストが失敗しなければならない（SHALL）。

#### Scenario: 分割先のファイル名を間違える

- **WHEN** エージェント定義が `reviewer/review.md` を読むよう指示しているのに、ファイル名が `reviewer/reveiw.md` になっている
- **THEN** `node --test` で分割先の存在を確かめるテストが失敗し、見つからないパスが表示される

### Requirement: 評価の記録に分割先のファイルのハッシュを含める

`ui-reviewer` の評価の実行がラベルの記録に残す指示ファイルのハッシュには、エージェント定義と `anti-patterns.md` に加えて、`ui-reviewer` が読む mode のファイルを含めなければならない（SHALL）。

#### Scenario: 評価を実行する

- **WHEN** 評価のコマンドでラベルを1つ実行する
- **THEN** ラベルの記録のハッシュに、エージェント定義・`anti-patterns.md`・review の mode のファイルのハッシュが入る
