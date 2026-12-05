# ui-review-spec-requirements Specification

## Purpose

`/ui-review` が起票と verify で書く spec の要件を、デザインの値や描き方を変えても壊れない、情報の優先順位・配置・判別・操作の要件に保つ。

## Requirements

### Requirement: spec の要件に見た目の値と手段を書かない

`/ui-review` が対象アプリの spec 差分に書く要件（要件名、本文、Scenario のすべて）には、見た目の値と見た目の手段を書いてはならない（MUST NOT）。見た目の値とは、長さや割合（px、rem、% など）、色（色コード、色の関数表記、色名、色のトークン名）、文字のサイズ・太さ・字間の数値、コントラスト比やタップ領域のようなアクセシビリティの基準値を指す。見た目の手段とは、罫線、影、角丸、カード、背景の塗り、グラデーションのような、どう描くかの指定を指す。要件には、情報の優先順位、配置、順序、まとまり、表示の有無、情報が読み取れること、区別できること、操作できることを書かなければならない（SHALL）。Scenario で画面の幅を指定するときは、`project.md` のビューポート名で指さなければならない（SHALL）。この制限は `ui-reviewer` の「spec 要件案」と、メイン側が書く spec 差分（相談の「その他」で決まった案、verify で反映する内容を含む）の両方に当てなければならない（SHALL）。

#### Scenario: 区切りを罫線にする案を採用する

- **WHEN** 「明細の区切りをカードではなく1pxの罫線にする」案を採用して起票する
- **THEN** spec 差分の要件は明細が1件ごとに区別できることを述べ、要件名・本文・Scenario のどこにも「1px」「罫線」「カード」が現れない

#### Scenario: 「その他」で値を指定して決まった案

- **WHEN** 相談の「その他」で「合計を見出し行に移して 24px の太字にする」と決まって起票する
- **THEN** spec 差分には合計が見出し行に表示されることが要件として書かれ、`24px` と「太字」は spec 差分に現れず、tasks.md に書かれる

#### Scenario: コントラスト不足を直す案

- **WHEN** 補足の文字のコントラスト不足を直す案を採用して起票する
- **THEN** spec 差分は補足の文字が背景の上で読み取れることを述べ、基準の比と色の指定は spec 差分に現れない

### Requirement: 見た目の値と手段は方針ルールと tasks.md に残す

spec に書かない値と手段は、`docs/design-principles.md` の方針ルールと change の tasks.md には、従来どおり具体的に書かなければならない（SHALL）。spec の制限を理由に、方針ルールや tasks.md から値や手段を省いてはならない（MUST NOT）。

#### Scenario: 起票後の3つの書き分け

- **WHEN** 区切りを1pxの罫線にする案を採用して起票する
- **THEN** `docs/design-principles.md` の方針ルールと tasks.md には「1pxの罫線」が書かれ、spec 差分には書かれていない

### Requirement: 目的の要件が無い change には spec 差分を作らない

OpenSpec を使うプロジェクトで、見た目の変更の採用案を起票するときは、その変更で守る情報の優先順位・配置・判別・操作の目的があれば、それを要件にしなければならない（SHALL）。change のどの採用案にもそのような目的が無い場合は、検証を通すためだけの要件を作ってはならず（MUST NOT）、change の `.openspec.yaml` に `skip_specs: true` を付けなければならない（SHALL）。2つの change に分けた場合は、change ごとに判断しなければならない（SHALL）。`ui-reviewer` は、目的の要件が無い案の「spec 要件案」を、理由を添えて「なし」と返さなければならない（SHALL）。

#### Scenario: 色の差し替えだけを採用する

- **WHEN** アクセント色を別の色に差し替える案だけを採用して起票する
- **THEN** change に spec 差分は無く、`.openspec.yaml` に `skip_specs: true` があり、`openspec validate <change名> --strict` が通る

#### Scenario: 目的のある案と無い案が混ざる

- **WHEN** 合計を見出し行に移す案と、影を外す案（守る目的が無いもの）を採用して起票する
- **THEN** spec 差分には合計の配置の要件だけがあり、影についての要件は無く、`skip_specs` は付かない

#### Scenario: verify の追記で目的の要件が必要になる

- **WHEN** `skip_specs: true` の change の verify で、並び順を直すタスクを「このchangeで直す」にする
- **THEN** `.openspec.yaml` の `skip_specs: true` が外れて並び順の要件の spec 差分が足され、`openspec validate <change名> --strict` が通る

### Requirement: validate の前に spec 差分を読み返す

メイン側は、起票と verify で spec 差分を書いた・直した後、`openspec validate --strict` を実行する前に、その spec 差分を読み返し、見た目の値と手段が残っていないことを確かめなければならない（SHALL）。残っていれば、目的の要件に書き直すか、目的が無ければその要件を削除してから validate を実行しなければならない（SHALL）。

#### Scenario: 素案に値が混ざっている

- **WHEN** `ui-reviewer` の「spec 要件案」に `8px` が含まれたまま起票に進む
- **THEN** 起票された spec 差分には `8px` が無く、`openspec validate <change名> --strict` が通る

### Requirement: 触る既存要件は値と手段を外して直す

起票や verify で既存の要件を `## MODIFIED Requirements` として書き直すときは、全文をコピーしたうえで、見た目の値と手段を外した形にしなければならない（SHALL）。外すと残る目的が無い要件は、理由と移行先（方針ルール）を添えて `## REMOVED Requirements` にしなければならない（SHALL）。change が触らない既存の要件は書き換えてはならない（MUST NOT）。

#### Scenario: 値入りの既存要件と矛盾する案を採用する

- **WHEN** 既存の spec に「区切りは1pxの罫線でなければならない」があり、区切りを余白に変える案を採用して起票する
- **THEN** その要件は値と手段の無い区別の要件に直されるか、理由と移行先を添えて削除され、ほかの値入りの要件は変わらない
