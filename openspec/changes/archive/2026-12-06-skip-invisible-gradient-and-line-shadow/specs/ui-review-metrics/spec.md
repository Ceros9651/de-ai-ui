## ADDED Requirements

### Requirement: グラデーションとして数えるもの

計測スクリプトは、背景のグラデーションのうち、色の停止点に透明でない色（alpha が 0 でない色）を1つでも持つものだけをグラデーションとして数えなければならない（SHALL）。色の停止点がすべて透明なグラデーションは、グラデーションとして数えてはならない（MUST NOT）。背景に複数の層があるときは、数えるグラデーションが1つでもあれば、その要素をグラデーションとして数えなければならない（SHALL）。色の表記を読めない停止点は、透明でない色として扱わなければならない（SHALL）。

#### Scenario: 停止点がすべて透明なグラデーション

- **WHEN** 背景が `linear-gradient(transparent, transparent)` の要素だけを持つページを計測する
- **THEN** `gradient.count` は 0 になり、G1 は超えにならない

#### Scenario: 色の付いたグラデーション

- **WHEN** 背景が `linear-gradient(135deg, #6d28d9, #2563eb)` の要素を持つページを計測する
- **THEN** その要素は `gradient.count` に数えられ、G1 は超えになる

#### Scenario: 透明と色の混ざったグラデーション

- **WHEN** 背景が `linear-gradient(transparent, rgba(0, 0, 0, 0.6))` の要素を持つページを計測する
- **THEN** その要素は `gradient.count` に数えられる

### Requirement: 影として数えるもの

計測スクリプトは、box-shadow のうち、inset でなく、ぼかし半径が 0 より大きく、色が透明でない影だけを影として数えなければならない（SHALL）。ぼかし半径が 0 の影、inset の影、色が透明な影は、影として数えてはならない（MUST NOT）。box-shadow に複数の影があるときは、数える影が1つでもあれば、その要素を影として数えなければならない（SHALL）。色の表記を読めない影は、透明でない色として扱わなければならない（SHALL）。

#### Scenario: ぼかしの無い影

- **WHEN** `box-shadow: 0 2px 0 #000` の要素だけを5個持つページを計測する
- **THEN** `boxShadow.count` は 0 になり、G2 は超えにならない

#### Scenario: ぼかしのある影

- **WHEN** `box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1)` の要素を持つページを計測する
- **THEN** その要素は `boxShadow.count` に数えられる

#### Scenario: inset の影

- **WHEN** `box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.2)` の要素だけを持つページを計測する
- **THEN** `boxShadow.count` は 0 になる

#### Scenario: 透明な影

- **WHEN** `box-shadow: 0 4px 12px transparent` の要素だけを持つページを計測する
- **THEN** `boxShadow.count` は 0 になる

#### Scenario: 線の影と浮かせる影の併用

- **WHEN** `box-shadow: 0 2px 0 #000, 0 4px 12px rgba(0, 0, 0, 0.1)` の要素を持つページを計測する
- **THEN** その要素は `boxShadow.count` に1つとして数えられる
