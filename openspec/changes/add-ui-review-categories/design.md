# Design

## Context

- 検出基準は `.claude/skills/ui-review/anti-patterns.md` の4カテゴリ。各カテゴリは「兆候」「閾値」「置き換えの方向」を持ち、閾値は `fixtures/measure.js` の出力キーで書かれ、`fixtures/metrics.mjs` の `THRESHOLDS` と `tests/ui-review-metrics/judge.test.mjs` で表との一致が守られている。
- `measure.js`（VERSION 1）は `typography.fontSize` / `typography.fontWeight` の分布を出すが、フォントのファミリ・字間・動きは出さない。
- 撮影の前に `stabilize.js` が `#ui-review-stabilize` の `<style>` で `animation-duration` / `transition-duration` などを `0s !important` にし、実行中のアニメーションを `finish()` する。`measure.js` はその後に走るので、今のままだと元の長さを読めない。`animation-name` と `transition-property` は上書きされていないので読める。
- 指摘の層は トークン / 共通部品 / 画面固有 の3つで、`ui-reviewer.md`（最上流の判定、返却フォーマット）と `SKILL.md`（tasks.md の見出しの並び）が使う。
- 評価用見本は静的 HTML の `sample-app`（AI 版。Inter のサブセットと `@keyframes rise` を既に持つ）と `careful-app`（丁寧版。罠 T1〜T10）。どちらも UI ライブラリを使っていない。

## Goals / Non-Goals

**Goals:**

- 新しい4カテゴリを、既存カテゴリと同じ形（兆候・閾値または計測の目安・置き換えの方向・見送りの目安）で anti-patterns.md に書き、測れる2カテゴリは judge で判定できるようにする。
- 計測で動きを読んでも、撮影の安定性（同じ画面なら同じ画像）を崩さない。

**Non-Goals:**

- 文言の決まり文句を機械的に検出すること（言語・文脈依存で誤検知が多い）。
- ライブラリ既定値を計測で判定すること（ライブラリごとの既定値表の保守が重い）。
- UI ライブラリを使った見本アプリを新たに作ること。ライブラリ既定値の動作確認は、手元の実アプリで行う。
- 既存の閾値 R / I / G / S の値の変更。

## Decisions

### 1. 閾値 ID は Y（タイポグラフィ）と A（アニメーション）

T は `careful-app` の罠 ID（T1〜T10）と紛らわしいので使わない。

| ID | カテゴリ | 条件 | 手前 |
| --- | --- | --- | --- |
| Y1 | タイポグラフィ | `typography.fontFamily.values` で面積割合が最大のファミリが既定リスト（Inter / Roboto / Geist / Poppins）に入り、かつ その `areaRatio / textAlignCenter.textElements.areaRatio >= 0.80` | 0.64 以上 |
| Y2 | タイポグラフィ | `typography.heavy.areaRatio / textAlignCenter.textElements.areaRatio >= 0.50` | 0.40 以上 |
| Y3 | タイポグラフィ | `typography.headingLetterSpacing` の count 合計が 2 以上、かつ `kinds == 1`、かつ その値が負 | なし |
| A1 | アニメーション | `motion.animation.values` の最大の count `>= 3` | 2 |
| A2 | アニメーション | `motion.hoverTransform.count >= 3` | 2 |
| A3 | アニメーション | `motion.transition.count >= 5` かつ `motion.transitionAll.count / motion.transition.count >= 0.50` | 割合が 0.40 以上（`count >= 5` は満たす） |

- ファミリ名は computed `font-family` の先頭を、引用符を外して小文字にしたもの。既定リストの照合は `metrics.mjs` 側で行い、リストは anti-patterns.md の表と同じ場所に置く（一致テストの対象）。`system-ui` は日本語の業務アプリで正当な選択なので入れない。
- 字間は px ではなく em（`letter-spacing ÷ font-size`、小数3桁）で数える。見出しの大きさが違っても同じ `tracking-tight` が1種類になるようにするため。`normal` は `0` として数える。本文の字間は数えない（本文が `normal` なのは正しい）。
- カテゴリの表示名は judge の表で「タイポグラフィ」「アニメーション」。
- 代替案: Y3 を「字間を一度も調整していない」にする案は、本文では正しい状態なので誤検知が多く採らない。

### 2. 動きは「安定化の後に、停止 CSS を一時的に外して読む」

`measure.js` は今どおり安定化の後に1回走る。ほかの指標を読み終えた後の別の段階で:

1. 第1段階で見えると判定した要素の一覧を持っておく（可視判定・面積は第1段階の値を使う）。
2. `#ui-review-stabilize` があれば `disabled = true` にし、キャッシュを使わずに各要素の `animationName` / `animationDuration` / `transitionProperty` / `transitionDuration` を読む。
3. 読み終えたらすぐ `disabled = false` に戻し、`document.getAnimations()` を `stabilize.js` と同じ方法で終わらせ（`finish()`、できなければ `pause()`）、2フレーム待つ。戻した結果を `motion.restored`（停止 CSS が有効で、実行中のアニメーションが0）として出す。
4. animation は長さが0より大きく名前が `none` でないものを名前ごとに数える。transition は長さのどれかが0より大きいものを数え、そのうちプロパティに `all` を含むものを `transitionAll` に数える。

- 第2段階では不透明度や位置を読まない。停止を外した瞬間に登場アニメーションが始めの状態（`opacity: 0`）に戻りうるので、可視判定を第1段階で済ませておく必要がある。
- `#ui-review-stabilize` が無い（安定化せずに計測した）ときは外す処理をせずにそのまま読み、`motion.stabilizeStyle: false` を出す。
- 代替案: (a) 安定化の前に計測する → 撮影手順の順序を変えることになり、登場アニメーションの途中で可視判定・面積がぶれる。(b) CSSOM から元の長さを推定する → 詳細度やカスケードを自前で解くことになり不正確。(c) 名前とプロパティだけで数える → 既定値の `all 0s` と区別できない。

### 3. hover の transform は CSSOM の `:hover` ルールから数える

- `document.styleSheets` を、`@media` / `@supports` / `@layer` の入れ子も含めてたどり、セレクタに `:hover` を含み、`transform` / `translate` / `scale` のどれかを `none` 以外に指定する規則を集める（Tailwind v4 は `translate` プロパティを使う）。
- セレクタから `:hover` を外したものを `querySelectorAll` し、第1段階で見えると判定した要素に当たったものを重複なく数える（`motion.hoverTransform.count`）。外したセレクタが不正なら、その規則は数えない。
- `cssRules` を読めない（別オリジン）スタイルシートは `motion.cssUnreadable` に数える。閾値は無く、1以上なら A2 が過小になりうるとレポートで触れる。
- `box-shadow` だけが強くなる hover は A2 に数えない（影はグラデ・影の G2 で見る）。

### 4. 層「テーマ」を最上流に足す

- 定義: UI ライブラリのテーマ設定（MUI の `createTheme`、shadcn の `components.json` と、それが生成した `globals.css` の CSS 変数、Chakra の `extendTheme`、Tailwind のプリセット・プラグインの既定値など）。自前のデザイントークンは今どおり「トークン」。
- 並び: テーマ → トークン → 共通部品 → 画面固有。tasks.md の見出しは `【テーマ】`。
- カテゴリとは独立。角丸・色など既存カテゴリの指摘でも、原因がライブラリの既定テーマなら層は「テーマ」。カテゴリ「ライブラリ既定値」は、症状が複数カテゴリにまたがる「既定テーマのまま」そのものを1件にまとめるときに使う（例: 主色・角丸・フォントが全部 shadcn の初期値）。1つのカテゴリの症状だけなら、そのカテゴリで層を「テーマ」にする。
- テーマ設定が存在しない（既定値をそのまま使っている）ときの原因箇所は、設定を置くべき場所（例: `app/layout.tsx` の `ThemeProvider`）と「ライブラリ既定値を使っている」旨にする。

### 5. 文言・ライブラリ既定値の「計測の目安」

- 文言: 兆候は日英の例（「シームレスに」「簡単に〜できます」「〜を次のレベルへ」「まだ何もありません」/ Seamlessly, Effortlessly, Unlock, Supercharge, Get started, No items yet）。目安は「同じ型の文が画面で2か所以上」または「見出し・空状態・ボタンのような目立つ場所にある」。例のリストと一致しただけでは指摘しない（具体的な機能名や件数を伴う文は除く）。根拠はスクショの文字とコードの文字列（grep で場所が分かる）。
- ライブラリ既定値: 目安は `package.json` の依存（`@mui/material`、`components.json` の有無、`@radix-ui/*`、`@chakra-ui/react` など）と、テーマ設定の有無・値を既定値と比べること。主な既定値（MUI の主色 `#1976d2` と Roboto、shadcn の `--radius` と `baseColor` の初期値）を例として挙げる。
- どちらも確信度は「中」まで。

### 6. アニメーションの根拠とプレビュー

- 症状の根拠はスクショの代わりに `motion.*` の値（キー名付き）とコード。プレビューは CSS 注入で撮っても止まった画しか写らないので常に「画像なし」とし、未撮影には数えない。
- 置き換えの方向: 動きは状態の変化を伝えるもの（開閉、追加・削除、並べ替え）に限り、一覧の各行の登場や全カードの hover 浮き上がりはやめる。`transition` は変える性質を明示する。`prefers-reduced-motion` で止まるようにする。
- 既存の 3（グラデ・影）の兆候のうち「hover で浮き上がる（`transform: translateY`）」はアニメーションへ移し、3 には「動きは 7 を見る」と書く。hover で影が強くなることは 3 に残す（影の問題として）。

### 7. 文言の案

- 例文は画面とコードの事実だけで書き、分からない部分は `<〇〇>`。指摘の「案」の各項目（参考元、症状ごとの変化、プレビューの文字版）は他カテゴリと同じ形。

### 8. 見本の更新

- AI 版（`sample-app`）: 既にある `rise`（`.card, .item`）で A1 を満たす。足すもの: 本文と数字のフォントを Inter（太字サブセットは既にある）にし、本文も 600 にして Y1・Y2 を超えさせる。見出しを `letter-spacing: -0.025em` で揃える（Y3）。カードに `transition: all .2s` と `:hover { transform: translateY(-4px) }`（A2・A3）。空状態とヒーローに決まり文句（文言）。Inter のサブセットに無い字形はフォールバックで描かれるが、computed の先頭ファミリは Inter なので計測には影響しない。
- 丁寧版（`careful-app`）: 罠を足す。T11 見出しだけ字間をわずかに詰める（`letter-spacing: -0.01em` を数字の大見出し1つに。Y3 の「2つ以上」を満たさない）、T12 下書き保存のトースト・行の削除だけに動き（状態の変化を伝える動き、A1〜A3 を超えない）、T13 具体的な空状態の文言（「今月の固定費はまだ登録されていません。家賃や通信費を『支出を追加』から登録できます」— 決まり文句に似た出だしだが、機能名と次の操作がある）。表と理由を README に足す。
- ライブラリ既定値は見本では確かめない（Non-Goals）。

### 9. テスト

- `judge.test.mjs`: 表と `THRESHOLDS` の一致（既存の仕組みに Y・A を足すだけで通る形にする）、Y1〜Y3・A1〜A3 の超え・手前・対象外の判定。
- `metrics.test.mjs`: `INDICATORS` に新キーを足し、VERSION 1 と 2 の diff で新キーが「—」になり警告が出ること。
- `measure.js` はブラウザでしか動かないので、自動テストは無い。`sample-app` / `careful-app` を実際に計測して、出力キーと judge の結果を確かめる（tasks の確認）。

## Risks / Trade-offs

- [停止 CSS を外した瞬間にアニメーションが再生され、その後の撮影がずれる] → 第2段階の直後に停止 CSS を戻し、アニメーションを終わらせて2フレーム待つ。`motion.restored` を出し、`false` なら ui-reviewer は stabilize.js をもう一度実行してから撮る。2回撮りの `same` でも検出できる。
- [`:hover` を外したセレクタが本来より広く当たる（`a:hover > .icon` など）] → 当たった要素の数を数えるだけで、A2 の閾値は3以上。過大になるケースは見送りの目安（ボタン1種だけ等）で扱う。
- [別オリジンの CSS（CDN のライブラリ CSS）の hover を数えられない] → `motion.cssUnreadable` を出し、コードで確かめるよう anti-patterns.md に書く。
- [Y1 の既定リストが偏る（Geist 以外の新しい既定フォント）] → リストは anti-patterns.md の表と `metrics.mjs` で一致を守り、足すときは両方を変える。
- [文言カテゴリが好みの指摘になる] → 確信度は中まで、例のリストとの一致だけでは出さない、反証の問い(1)(2)を通す。
- [measure.js の VERSION が上がり、既存 change の Before と比べられない指標が出る] → 既存の diff の警告で扱う。旧指標の数え方は変えないので、既存のキーはそのまま比べられる。
