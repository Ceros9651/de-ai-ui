# Design

## Context

- 計測は PBI-3 で固定スクリプト化した。ui-reviewer がビューポートごとに `browser_evaluate` で `measure.js` を実行し、`.ui-review-tmp/<before|after>-metrics-<ビューポート名>.json` に保存する（ダークは `dark-<名前>`）。メイン側が `metrics.mjs merge` で1ファイルにまとめ、verify では `metrics.mjs diff` で差分表を出す。
- `anti-patterns.md` の「計測の目安」は measure.js のキー名を挙げているが、数値の境目が無い。検出と優先順位付けの判断はすべて ui-reviewer（LLM）に任されている。
- ui-reviewer の tools は Read / Grep / Glob / Web / Playwright で、Bash も Write も無い。
- measure.js の出力に「見出しの総数」は無い（`firstView.items` は見出しとランドマークを文書順に30件まで）。`icons.svgList` / `emojiList` も20件までの抜粋。

## Goals / Non-Goals

**Goals:**
- 同じ計測値なら、どの閾値を超えたかが毎回同じになる（判定を LLM から外す）。
- 指摘の優先順位と確からしさを、決まった基準で利用者に示す。

**Non-Goals:**
- measure.js に計測項目を足すこと（VERSION 1 のまま。既存の change の Before と比べられる状態を保つ）。
- 閾値を超えたら自動で指摘にすること。閾値は「必ず検討する対象」を決めるだけで、指摘にするかは ui-reviewer がスクショとコードで判断する。
- 重大度スコアを機械的に計算すること。3軸の採点は画面の意味（どれが結論か、何を押すか）の理解が要るため、採点表に沿って ui-reviewer が付ける。
- プロジェクトごとに閾値を変える仕組み（`project.md` での上書きなど）。

## Decisions

### 1. 閾値表

すべてビューポートごとに判定する。「手前」は確信度「低」の根拠に使う範囲。

| ID | カテゴリ | 条件 | 手前 |
| --- | --- | --- | --- |
| R1 | 角丸カード | `borderRadius.ge8.areaRatio >= 0.30` | 0.24 以上 |
| R2 | 角丸カード | `borderRadius.distribution.kinds <= 2` かつ `borderRadius.any.count >= 4` | `kinds` が 3（`any.count >= 4` は満たす） |
| I1 | 飾りアイコン | `icons.emoji.chars >= 1` | なし |
| I2 | 飾りアイコン | `icons.svg.count >= 10` かつ `icons.svg.count / textAlignCenter.textElements.count >= 0.20` | 割合が 0.16 以上（`count >= 10` は満たす） |
| G1 | グラデ・影 | `gradient.count >= 1` | なし |
| G2 | グラデ・影 | `boxShadow.count >= 5` または `boxShadow.areaRatio >= 0.30` | `count` が 4、または `areaRatio` が 0.24 以上 |
| G3 | グラデ・影 | `backdropFilter.count >= 1` | なし |
| G4 | グラデ・影 | `contrast.failing.count >= 1` | なし |
| S1 | 余白・中央寄せ | `spacing.padding.kinds <= 2`（`spacing.padding.values` の count の合計が 3 以上のとき）、または `spacing.gap.kinds <= 1`（`spacing.gap.values` の count の合計が 3 以上のとき） | `kinds` が上限+1 |
| S2 | 余白・中央寄せ | `spacing.padding.values` の最大の `areaRatio` ÷ `areaRatio` の合計 `>= 0.60` | 0.48 以上 |
| S3 | 余白・中央寄せ | `textAlignCenter.center.areaRatio / textAlignCenter.textElements.areaRatio >= 0.50` | 0.40 以上 |
| S4 | 余白・中央寄せ | `typography.fontSize.kinds <= 3`（`textAlignCenter.textElements.count >= 1` のとき） | `kinds` が 4 |
| S5 | 余白・中央寄せ | `firstView.items` に h1 / h2 があり、そのどれも `inFirstView` でない | なし |

- 「手前」は、`>=` の条件なら閾値の8割以上、`<=` の条件なら上限+1。0/1 の判定（絵文字・グラデ・すりガラス・コントラスト・S5）には手前を設けない。
- 「かつ」の条件は、すべての部分が「超え」なら超え、すべての部分が「超え」か「手前」でどれかが「手前」なら手前。「または」の条件は、どれかが超えなら超え、そうでなくどれかが手前なら手前。
- 判定に必要な値が無い・分母が0（例: 文字要素が0、h1/h2 が1つも無い、padding の値の count の合計が3未満）のときは「対象外」とする。measure.js は padding の値ごとに要素を数えるため、count の合計は「padding を持つ要素の数」以上になる（近似として使う）。
- R1 の 0.30 は PBI の例（40%）より厳しめにした（グリル時のユーザー判断）。ほかは推奨値。値はグリルで合意したもので、実画面での較正は今回行わない（Risks 参照）。
- 採らなかった案: 見出しの数と SVG の数を比べる → measure.js に見出しの総数が無い。measure.js を変えると VERSION が上がり、既存の Before と比べられなくなるため、文字要素の数を分母にした。

### 2. 閾値は metrics.mjs の定数に置き、anti-patterns.md の表と照合する

`metrics.mjs` に `THRESHOLDS`（`{ id, category, condition, near, evaluate(viewport) }` の配列）を置く。`condition` と `near` は上の表の文字列そのもので、`anti-patterns.md` の各カテゴリの閾値表にも同じ文字列を書く。テスト（`tests/ui-review-metrics/judge.test.mjs`）で `anti-patterns.md` の表の行（`| R1 | ... |`）を読み、ID の集合と各行の条件・手前の文字列が `THRESHOLDS` と一致することを確かめる。

- 採らなかった案: 閾値を JSON ファイルに置き、anti-patterns.md からはそのファイルを参照する → 受入条件「anti-patterns.md の各カテゴリに数値の閾値がある」を満たさず、ui-reviewer が読むファイルも増える。anti-patterns.md の表をスクリプトが読んで判定する → Markdown の書式崩れで判定が変わりうる。正はスクリプト側に置き、表はテストで縛る。

### 3. judge コマンドの形

```
node metrics.mjs judge <before|after> <dir>   # <dir>/<prefix>-metrics-*.json をメモリ上でまとめて判定（ファイルは書かない）
node metrics.mjs judge <metrics.json>         # merge 済みのファイルを判定
```

- 1つ目は ui-reviewer が merge 前の一時ファイルに対して使う（merge の出力を書かないので、メイン側の merge と競合しない）。中では既存の `merge()` を呼ぶ。2つ目はメイン側が verify で `after-metrics.json` に対して使う。
- 出力は Markdown の表1つ。行が閾値、列がビューポート（名前順）。セルは「判定（値）」で、例: `超え（0.42）`、`手前（0.26）`、`—（0.1）`、`対象外`。値は判定に使った数値（割合は小数第3位）。表の下に「超えた閾値: R1（mobile, desktop）, G4（mobile）」の1行を付ける。超えた閾値が無ければ「超えた閾値: なし」。
- measure.js のバージョンが揃っていなければ、diff と同じ警告を表の前に出す。
- 終了コードは判定結果によらず0（エラー時のみ1）。

### 4. ui-reviewer に Bash を足す

ui-reviewer の tools に `Bash` を足し、絶対ルールに「Bash で実行してよいのは `node .claude/skills/ui-review/fixtures/metrics.mjs judge ...` だけ。ファイルの作成・移動・削除、ほかのコマンドは実行しない」と書く。

- review: 計測を保存した後に `judge before .ui-review-tmp` を実行し、出力をレポートの「閾値判定」の節にそのまま貼る（自分で表を書き直さない）。
- verify: `judge after .ui-review-tmp` を実行し、タスクの判定に使う。
- 採らなかった案: (a) ui-reviewer を「撮影・計測」と「検出」の2回に分けて呼ぶ → 画面とコードの把握が2回になり、時間と料金が増える。(b) メイン側が事後に judge を実行して照合する → 見送りの理由を書けるのは画面を見た ui-reviewer だけ。

### 5. 確信度と重大度の基準は anti-patterns.md に置く

ui-reviewer が必ず読むファイルなので、`anti-patterns.md` の末尾に「重大度と確信度」の節を作り、spec の基準と次の採点表を書く。

| 点 | 影響範囲 | ファーストビュー | 操作の妨げ |
| --- | --- | --- | --- |
| 0 | 部品1つ | スクロールしないと見えない | 見た目だけ |
| 1 | セクション1つ | 一部が見える | 読む順番が分かりにくい |
| 2 | 画面の半分以上、または同じものが繰り返し出る | 見える範囲の大部分にある | 押せる所や大事な情報が見つけにくい |
| 3 | 共通部品・トークンが原因で他の画面にも出る | 見える範囲で最も目立つ要素にある | 読めない、または押し間違える（コントラストの基準未満、タップできる所が判別できない など） |

- ファーストビューは主ビューポートの見える範囲（`before-<主ビューポート>.png`）で採点する。
- 確信度の「すべてのビューポート」はダークを除く。ダークでだけ超える閾値しか根拠が無い指摘は「低」。
- 1つの指摘に複数の閾値が関係するときは、確信度がいちばん高くなる閾値で決める。

### 6. レポートと相談の形

ui-reviewer の review の返却フォーマットを次のように変える。

- 「計測サマリ」の後に「閾値判定」の節を足す: judge の出力をそのまま貼り、その下に「超え」の閾値ごとに `- R1: F2 で指摘` か `- G3: 見送り — <理由>` を書く。
- 「指摘（重要度順）」を「指摘（重大度スコア順）」にし、各指摘に次の3行を足す（カテゴリの次）:
  - `重大度: 7/9（影響範囲 2: <根拠> / ファーストビュー 3: <根拠> / 操作の妨げ 2: <根拠>）`
  - `確信度: 高 — <根拠。関係する閾値の ID と判定>`
  - `関係する閾値: R1, R2`（無ければ「なし（計測で測れない兆候）」）
- F 番号は並べ替えた後の順に振る。

メイン側（SKILL.md）は、レポートの順に AskUserQuestion で聞き、`question` の先頭に `【重大度 <n>/9・確信度 <高|中|低>】` を付ける。並べ替えはメイン側でやり直さない（レポートの順を使う）。

verify では、メイン側が `judge after-metrics.json`（merge 後）を実行し、結果報告の「計測値の差分」の表の下に「閾値判定（After）」として出力をそのまま載せる。

## Risks / Trade-offs

- [閾値の値が実画面で較正されていない] → グリルで合意した初期値として入れ、使いながら直す。値を変えるときは `metrics.mjs` と `anti-patterns.md` を同時に直す（テストが食い違いを止める）。誤検出は「見送り」として理由が残るので、見送りが多い閾値は見直しの候補になる。
- [Bash を持った ui-reviewer がほかのコマンドを実行する] → 指示で制限するだけで、権限の仕組みでは縛らない。ui-reviewer は「コードを編集しない」ルールを既に持っており、それと同じ扱い。利用者が permission の確認を有効にしていれば、judge 以外の実行は確認ダイアログで気付ける。
- [S5 が見出しを使わない画面で効かない] → h1/h2 が無ければ「対象外」とし、ファーストビューの問題はスクショで見る（確信度は中まで）。
- [I2 の分母（文字要素の数）は見出しの数ではない] → 文字要素の多い画面ではアイコンが多くても超えにくい。アイコンが見出しの横に並んでいるかは `icons.svgList` とスクショで見る。
- [重大度の採点が LLM の判断に残る] → 軸ごとに根拠を書かせ、利用者が相談のときに確かめられるようにする。採点表の段階は具体例で区切っている。
