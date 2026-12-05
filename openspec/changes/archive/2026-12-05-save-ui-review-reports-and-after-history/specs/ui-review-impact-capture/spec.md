# Spec Delta

## MODIFIED Requirements

### Requirement: verify で影響画面を Before と同じ組で撮って比べる

verify では、proposal.md の Impact に挙がった影響画面ごとに、Before と同じ組（各ビューポートの見える範囲とフルページ）の After を撮り、その回の回数 n を付けた `after-<n>-<画面名>-<ビューポート名>.png` と `after-<n>-full-<画面名>-<ビューポート名>.png` として change の `screenshots/` に保存しなければならない（SHALL）。撮影の前には、影響画面の dev サーバーが動いていることを確かめ、動いていなければ起動しなければならない（SHALL）。その影響画面の Before が change の `screenshots/` にあれば、Before と After を比べて副作用を判定しなければならない（SHALL）。Before が無ければ After だけで判定し、レポートに「Before なし」と書かなければならない（SHALL）。

#### Scenario: 他画面に影響する change の verify

- **WHEN** review 時に影響画面 `home-careful` の Before を撮った change を1回目の verify にかける
- **THEN** `screenshots/` に `home-careful` の各ビューポートの before と `after-1-` で始まる after（見える範囲とフルページ）が揃い、レポートの副作用の判定が Before と After の比較に基づいている

#### Scenario: Before が無い影響画面

- **WHEN** この変更より前に起票された change（影響画面の Before が無い）を verify する
- **THEN** 影響画面の After が撮られ、レポートにその画面は「Before なし」と書かれ、After だけで判定される
