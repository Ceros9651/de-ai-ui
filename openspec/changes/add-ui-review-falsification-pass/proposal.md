# Proposal

## Why

今の `ui-reviewer` は、anti-patterns.md の兆候に当てはまったものを、そのまま採点・案作成・プレビュー撮影へ進める。「実在の良いアプリでも普通にやっていること」（下部タブのアイコン＋文字、浮くメニューの影など）や「消すと使いにくくなるもの」まで指摘になり、丁寧に作られた画面でも誤検出が出る（PBI-8）。指摘を出す前に自分で反証する手順が無く、落とした理由も残らないので、利用者は誤検出かどうかを1問ずつ自分で見極めるしかない。

## What Changes

- `ui-reviewer` の mode: review で、検出（原因でまとめた後）と採点の間に**反証**の手順を足す。各指摘について次の3つを問う:
  1. 実在の良いアプリでも普通にやっていないか
  2. 消す（置き換える）と使いにくくならないか
  3. anti-patterns.md の各カテゴリの「見送りの目安」に当たらないか
- 3つのどれか1つでも根拠を示して反証できた指摘は**落とす**。落とした指摘は採点・案作成・プレビュー撮影をしない。反証が部分的、または判断が分かれる指摘は残し、確信度を「低」にする。
- 反証の問いと落とす基準は、anti-patterns.md に新しい節として置く。
- review の返却レポートに「落とした指摘」節を常に置く（無ければ「なし」）。各項目に D 番号、タイトル、カテゴリ、原因箇所、関係する閾値、どの問いで反証されたか、理由（問1なら実在アプリ名と箇所）を書く。
- 残した指摘にも「反証:」の1行（なぜ良いアプリでは普通でないか、消しても使いやすさが保たれる理由）を付ける。
- 閾値判定の「超えの扱い」に「<ID>: 落とした指摘 D<n>」を足す（指摘にしなかった「見送り」とは区別する）。
- `/ui-review`（SKILL.md）は、指摘の質問の前に、落とした指摘の一覧（件数・タイトル・理由）を本文で短く伝える。選択肢には出さず、起票にも入れない。
- 評価用に、丁寧に作った見本アプリ（丁寧版）`tests/ui-review-fixtures/careful-app/` を足す。題材は既存の sample-app と同じ家計簿で、AIっぽい兆候に表面上は似ているが正当な要素（罠）を含める。`project.md` の画面一覧に `home-careful` を足す。
- 反証パスの導入前後で、丁寧版と既存の AI 版 sample-app を `ui-reviewer` で review し、誤検出が増えていないこと（導入前に0件なら0件を保つこと）、AI 版の本物の指摘が落ちていないことを記録する。※ 実装中に、導入前の `ui-reviewer` でも丁寧版の罠への誤検出が0件だと分かったため、「減る」ではなく「増やさない」を合格ラインにした（design.md の Decision 6）。

## Capabilities

### New Capabilities

- `ui-review-falsification`: `/ui-review` の review で、指摘を出す前に反証し、反証に耐えなかった指摘を理由付きで「落とした指摘」として報告する振る舞い。丁寧版見本アプリでの誤検出の評価を含む。

### Modified Capabilities

（なし）— 根本原因でまとめる（`ui-review-findings`）、採点（`ui-review-scoring`）、プレビュー（`ui-review-preview`）の要件は変わらない。反証は採点の前に指摘の集合を絞るだけで、残った指摘の扱いは今のまま。

## Impact

- 変更: `.claude/agents/ui-reviewer.md`（mode: review の手順、返却フォーマット）、`.claude/skills/ui-review/anti-patterns.md`（反証の節）、`.claude/skills/ui-review/SKILL.md`（レビューフロー手順2の前置き）、`.claude/skills/ui-review/project.md`（画面一覧）、`tests/ui-review-fixtures/sample-app/serve.mjs`（配信するディレクトリを引数で選べるようにする）、`README.md` / `README.en.md`
- 追加: `tests/ui-review-fixtures/careful-app/`（index.html / styles.css / README.md）、この change の `evaluation.md`（前後比較の記録）
- 変わらないもの: 計測（`measure.js` / `metrics.mjs`）と閾値、重大度・確信度の採点基準、プレビュー撮影の手順、verify のフロー、指摘件数に上限を設けない方針（反証は件数で絞るものではない）
- 自動テストは無い（プロンプトの変更）。受入確認は `ui-reviewer` を前後で実行した比較で行う。`node --test "tests/ui-review-metrics/*.test.mjs"` は引き続き通ること。
