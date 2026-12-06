## ADDED Requirements

### Requirement: 絵文字として数える文字

計測スクリプトは、絵文字として表示される文字だけを絵文字として数えなければならない（SHALL）。絵文字として表示される文字とは、Unicode の `Emoji_Presentation` の性質を持つ文字と、直後に異体字セレクタ U+FE0F が付いた絵文字の文字を指す。© ® ™ ↗ のように文字として表示される記号と、U+FE0F の付かない文字表示が既定の文字（⚙ ❤ ☀ ✔ など）は、絵文字として数えてはならない（MUST NOT）。

#### Scenario: 文字として表示される記号だけのページ

- **WHEN** ©・®・™・↗ だけを含むページを計測する
- **THEN** `icons.emoji.chars` は 0 になる

#### Scenario: 絵文字として表示される文字

- **WHEN** ✨ 🚀 📊 🏠 と、U+FE0F の付いた ⚙️ を含むページを計測する
- **THEN** それぞれが絵文字として数えられる

#### Scenario: U+FE0F の無い文字表示が既定の文字

- **WHEN** U+FE0F の付かない ⚙ だけを含むページを計測する
- **THEN** `icons.emoji.chars` は 0 になる

#### Scenario: 著作権表示のあるフッター

- **WHEN** フッターに「© Crown copyright」だけを持つ、絵文字の無いページを計測する
- **THEN** I1 は超えにならない
