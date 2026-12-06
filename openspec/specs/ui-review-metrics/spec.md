# ui-review-metrics Specification

## Purpose
`/ui-review` の review と verify が、同梱の固定スクリプトで画面の見た目を同じ手順・同じ単位で計測し、その結果を change に保存して Before/After を数値で比べられるようにする。

## Requirements

### Requirement: 固定スクリプトによる計測

review と verify の計測は、スキルに同梱された固定の計測スクリプトを、撮影用ブラウザが起動時に読み込んだ関数として呼び出して行わなければならない（SHALL）。計測のための JS を実行のたびに新しく書いてはならず（MUST NOT）、計測スクリプトの本文を書き出してブラウザに渡してはならない（MUST NOT）。

#### Scenario: review での計測

- **WHEN** `/ui-review <画面名>` を実行する
- **THEN** 各ビューポートで同梱の計測スクリプトと同じ本文の関数が呼ばれ、その出力に含まれるスクリプトのバージョンが同梱ファイルのバージョンと一致する

### Requirement: 計測の再現性

同じ画面・同じデータ・同じビューポートで2回計測したとき、計測値（実行日時などのメタ情報を除く）は完全に一致しなければならない（SHALL）。数値は決められた桁で丸め、一覧はキーで決まった順に並べなければならない（SHALL）。

#### Scenario: 同じ画面を2回 review する

- **WHEN** 画面とデータを変えずに、同じ画面を2回 review する
- **THEN** 2回の `before-metrics.json` は、メタ情報を除いてバイト単位で一致する

### Requirement: 表示中の要素だけを集計する

計測は、利用者に見えている要素だけを対象にしなければならない（SHALL）。`display: none`・`visibility: hidden`・実効の不透明度が0・幅か高さが0・`aria-hidden="true"` の内側にある要素、および `script` / `style` などの描画されない要素は集計に含めてはならない（MUST NOT）。

#### Scenario: 非表示の要素がある画面

- **WHEN** 画面に `display: none` の角丸要素と、表示中の角丸要素が1つずつある
- **THEN** 角丸の件数には表示中の1つだけが数えられる

### Requirement: 件数と面積による重み付け

各指標（角丸・影・グラデーション・中央寄せ・余白の値・文字サイズ・アイコン等）は、該当する要素の件数に加えて、該当する要素の表示面積と、それが計測対象全体の面積に占める割合を出さなければならない（SHALL）。

#### Scenario: 小さな角丸要素が多い画面

- **WHEN** 画面に小さな角丸のバッジが多数あり、大きな領域は角丸でない
- **THEN** 角丸の件数は多いが、面積の割合は小さいことが計測結果から読み取れる

### Requirement: コントラスト比の計測

文字を直接含む表示中の要素ごとに、文字色と実効背景色のコントラスト比（WCAG 2.x の相対輝度の式）を計測し、基準（通常の文字 4.5、大きな文字 3.0）を下回る要素の件数・面積・比の最小値と、比の低い要素の一覧を出さなければならない（SHALL）。背景が画像やグラデーションで実効背景色を決められない要素は、判定不能として別に数えなければならない（SHALL）。

#### Scenario: 薄い灰色の補足文がある画面

- **WHEN** 白い背景に `#aaaaaa` の 14px の文字がある
- **THEN** その要素は基準未満として数えられ、比（約 2.3）とともに一覧に載る

#### Scenario: グラデーション背景の上の文字

- **WHEN** 文字の背後の最も近い背景が `linear-gradient` である
- **THEN** その要素は基準未満にも基準以上にも数えられず、判定不能として数えられる

### Requirement: 計測結果の保存

review の計測結果は `before-metrics.json`、verify の計測結果はその回の回数 n を付けた `after-<n>-metrics.json` として、change の `screenshots/` に保存しなければならない（SHALL）。前の回の `after-<n>-metrics.json` を上書きしてはならない（MUST NOT）。各ファイルは、そのとき撮影したすべてのビューポート（とダークモードの撮影があればその状態）の計測結果を含まなければならない（SHALL）。計測値は撮影用ブラウザの出力をそのままファイルにし、LLM が書き写してはならない（MUST NOT）。

#### Scenario: review の起票

- **WHEN** review で1件以上の指摘が採用され change が起票される
- **THEN** change の `screenshots/` に `before-*.png` と並んで `before-metrics.json` がある

#### Scenario: verify の実行

- **WHEN** `/ui-review --verify <change名>` を2回実行する
- **THEN** change の `screenshots/` に `after-1-metrics.json` と `after-2-metrics.json` が保存され、1回目のファイルは変わっていない

### Requirement: verify での Before/After 差分の報告

verify の結果報告には、`before-metrics.json` と今回の回の `after-<n>-metrics.json` の指標ごと・ビューポートごとの差分（Before の値、After の値、増減）の表を載せなければならない（SHALL）。差分はスクリプトで計算し、LLM が暗算してはならない（MUST NOT）。`before-metrics.json` が無い change では差分表を出さず、無い理由（この機能の導入前に起票された等）を伝えなければならない（SHALL）。

#### Scenario: 角丸を減らした change の verify

- **WHEN** 角丸カードを罫線に置き換える change を実装した後に verify する
- **THEN** 結果報告の差分表に、角丸 ≥ 8px の要素の件数と面積割合が Before より減っていることが数値で載る

#### Scenario: 計測導入前の change の verify

- **WHEN** `screenshots/` に `before-metrics.json` が無い change を verify する
- **THEN** 差分表の代わりに、Before の計測値が無いため比較できない旨が報告され、その回の `after-<n>-metrics.json` は保存される

### Requirement: フォントと字間の計測

計測は、表示中の文字要素について、実際に指定されたフォントの先頭ファミリ名ごとの件数・面積・面積割合と、見出し（h1〜h3）の字間の値ごとの件数を出さなければならない（SHALL）。太さ 600 以上の文字要素の件数・面積・面積割合も出さなければならない（SHALL）。

#### Scenario: Inter の太字が大半の画面

- **WHEN** 文字の大半を `font-family: Inter, sans-serif; font-weight: 600` で描いた画面を計測する
- **THEN** 計測結果のフォントの分布では Inter の面積割合がいちばん大きく、太さ 600 以上の文字の面積割合も読み取れる

#### Scenario: 見出しの字間

- **WHEN** h1〜h3 の見出しがすべて `letter-spacing: -0.025em` の画面を計測する
- **THEN** 計測結果の見出しの字間の分布は、負の値1種類だけになる

### Requirement: 動きの計測

計測は、表示中の要素について、animation の名前ごとの要素数、hover で transform（移動・拡大）する要素の数、長さが0より大きい transition を持つ要素の数と、そのうち対象のプロパティが `all` の要素の数を出さなければならない（SHALL）。撮影の安定化で animation と transition の長さを0にしていても、計測はページが本来指定している長さで数えなければならない（SHALL）。計測のために安定化の効果を外した場合は、計測の後に元に戻さなければならない（SHALL）。hover のルールを読めないスタイルシートがある場合は、その数を出さなければならない（SHALL）。

#### Scenario: 安定化の後に計測する

- **WHEN** 一覧の各行に 0.6 秒の登場アニメーションと `transition: all 0.2s` がある画面で、安定化スクリプトを実行してから計測する
- **THEN** 計測結果には、その animation の名前に行の数だけ要素が数えられ、transition を持つ要素とそのうち `all` の要素が数えられている

#### Scenario: 計測の後も動きは止まったまま

- **WHEN** 安定化スクリプトの後に計測し、続けてスクショを撮る
- **THEN** スクショは安定化だけを行ったときと同じで、計測の前後で動きの停止が外れたままになっていない

#### Scenario: 読めないスタイルシート

- **WHEN** 別のオリジンから読み込んだスタイルシートがあり、そのルールを読めない
- **THEN** 計測は失敗せず、読めなかったスタイルシートの数が結果に出る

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
