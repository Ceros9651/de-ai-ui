# ui-review-impact-capture Specification

## Purpose
`/ui-review` で、共通部品・トークン・テーマに波及する案を採用した change について、影響する他画面の Before を review 時に撮って change に残し、verify で同じ組の After と比べて他画面の副作用を判定できるようにする。

## Requirements

### Requirement: 他画面に影響する採用案があれば、影響画面の Before を review 時に撮る

`/ui-review` の review で、採用した案（矛盾の解消の後に残ったもの）に、共通の部品・クラス・デザイントークン・UI ライブラリのテーマ設定に波及する案（【他画面にも影響】の案）が1つ以上あれば、それらの案の影響範囲に挙がった他画面の Before を、起票の前に撮らなければならない（SHALL）。撮る対象は、プロジェクト設定の画面一覧にある画面だけでなければならない（SHALL）。撮影は撮影専用のモードで行い、影響画面について指摘・計測・閾値判定・プレビューを行ってはならない（MUST NOT）。撮影の前には、対象画面と同じデータの準備と撮影の安定化を行わなければならない（SHALL）。各ビューポートで、見える範囲を `before-<画面名>-<ビューポート名>.png`、フルページを `before-full-<画面名>-<ビューポート名>.png` として撮らなければならない（SHALL）。`<画面名>` は画面一覧の英字の名前でなければならない（SHALL）。採用案に【他画面にも影響】の案が無ければ、他画面を撮ってはならない（MUST NOT）。

#### Scenario: 共通部品を変える案を採用した

- **WHEN** 対象画面の review で、画面一覧にある `home-careful` を影響範囲に挙げた【他画面にも影響】の案を採用して起票する
- **THEN** change の `screenshots/` に、対象画面の Before に加えて、ビューポートごとの `before-home-careful-<ビューポート名>.png` と `before-full-home-careful-<ビューポート名>.png` があり、`home-careful` についての指摘・計測ファイル・プレビュー画像は無い

#### Scenario: 他画面に影響する案を採用しなかった

- **WHEN** 【他画面にも影響】の案があったが、利用者が画面固有の案を選んだ（または「そのままにする」を選んだ）
- **THEN** 他画面は撮られず、`screenshots/` には対象画面の画像だけがある

### Requirement: 撮れなかった影響画面は理由を残して起票を続ける

画面一覧に無い影響画面は撮ってはならず（MUST NOT）、未撮影として理由を記録しなければならない（SHALL）。影響画面の URL の dev サーバーが動いていなければ、対象画面と同じ手順で起動を試みなければならず（SHALL）、自分で起動したサーバーはフローの最後に止めなければならない（SHALL）。起動や撮影に失敗した画面も、未撮影として理由を記録しなければならない（SHALL）。未撮影の画面があっても起票を止めてはならず（MUST NOT）、最後に利用者へ未撮影の画面と理由を伝えなければならない（SHALL）。

#### Scenario: 画面一覧に無い画面が影響範囲にある

- **WHEN** 採用した案の影響範囲に、画面一覧に無い画面が挙がっている
- **THEN** その画面は撮られず、proposal.md の Impact に「未撮影（画面一覧に無い）」と書かれ、起票は完了し、最後に利用者へ伝えられる

#### Scenario: 影響画面が別の dev サーバーにある

- **WHEN** 影響画面の URL の dev サーバー（別のポート）が動いていない
- **THEN** そのサーバーが起動されて影響画面の Before が撮られ、フローの最後にそのサーバーが止められる

### Requirement: 影響画面の撮影結果を change に記録する

起票する proposal.md の Impact の「影響する他画面」には、影響画面ごとに、撮った Before の画像のパスか「未撮影（<理由>）」を書かなければならない（SHALL）。撮った影響画面の画像は、対象画面の Before と一緒に change の `screenshots/` へ移さなければならない（SHALL）。

#### Scenario: Impact に撮影結果がある

- **WHEN** 影響画面を2つ挙げた採用案で起票し、1つは撮れ、1つは画面一覧に無かった
- **THEN** Impact の「影響する他画面」に、撮れた画面の `screenshots/before-<画面名>-*.png` と、もう1つの画面の「未撮影（画面一覧に無い）」が書かれている

### Requirement: verify で影響画面を Before と同じ組で撮って比べる

verify では、proposal.md の Impact に挙がった影響画面ごとに、Before と同じ組（各ビューポートの見える範囲とフルページ）の After を撮り、その回の回数 n を付けた `after-<n>-<画面名>-<ビューポート名>.png` と `after-<n>-full-<画面名>-<ビューポート名>.png` として change の `screenshots/` に保存しなければならない（SHALL）。撮影の前には、影響画面の dev サーバーが動いていることを確かめ、動いていなければ起動しなければならない（SHALL）。その影響画面の Before が change の `screenshots/` にあれば、Before と After を比べて副作用を判定しなければならない（SHALL）。Before が無ければ After だけで判定し、レポートに「Before なし」と書かなければならない（SHALL）。

#### Scenario: 他画面に影響する change の verify

- **WHEN** review 時に影響画面 `home-careful` の Before を撮った change を1回目の verify にかける
- **THEN** `screenshots/` に `home-careful` の各ビューポートの before と `after-1-` で始まる after（見える範囲とフルページ）が揃い、レポートの副作用の判定が Before と After の比較に基づいている

#### Scenario: Before が無い影響画面

- **WHEN** この変更より前に起票された change（影響画面の Before が無い）を verify する
- **THEN** 影響画面の After が撮られ、レポートにその画面は「Before なし」と書かれ、After だけで判定される
