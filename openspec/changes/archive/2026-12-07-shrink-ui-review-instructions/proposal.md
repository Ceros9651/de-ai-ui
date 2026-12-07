# Proposal

## Why

`/ui-review` の1回の実行では、指示ファイル（`skills/ui-review/SKILL.md` 約58KB、`agents/ui-reviewer.md` 約56KB、`skills/ui-review/anti-patterns.md` 約33KB、計約147KB）が毎回コンテキストに入り、AI クレジットの消費の大きな原因になっている（PBI-28 の調査）。PBI-29 で撮影用スクリプトの書き出しはなくしたが、指示ファイルの大きさには手を付けていない（PBI-29 の対象外）。SKILL.md はスキル起動時に全文、ui-reviewer.md はサブエージェントのシステムプロンプトとして全文が入るため、その場面で使わない手順（初回設定、起票、`--verify`、他の mode の手順と返却書式）も毎回読まれている。

## What Changes

- **SKILL.md を場面別に分ける**: SKILL.md には毎回使う準備とレビューフロー（相談まで）、場面の振り分けだけを残す。初回だけの手順（旧導入の引き継ぎ・ひな形から作る・プロジェクト設定・参考リスト初期化）、起票（書式のひな形を含む）、検証フロー（`--verify` と仮ルールの確定）を `skills/ui-review/` 配下の別ファイルに移し、その場面に入ったときだけ Read させる。
- **ui-reviewer.md を mode 別に分ける**: 本体には全 mode 共通の部分（最初に読むファイル、絶対ルール、入力、データの準備、撮影の安定化、スクショの保存、計測、閾値の判定）を残す。各 mode（review・verify・capture・seed-references）の手順と、その mode の返却フォーマットを `skills/ui-review/reviewer/<mode>.md` に移し、最初に自分の mode のファイルだけを Read させる。
- **重複をまとめる**: 撮影・計測・判定の手順とレポートの書式は ui-reviewer 側だけに書き、SKILL 側はレポートの節名で参照する。利用者とのやり取り・ファイル作成・起票の書式は SKILL 側だけに書く。
- **anti-patterns.md を削る**: 閾値の表・計測の目安・見送りの目安・反証・重大度と確信度（確信度の上限とその根拠を含む）は内容を変えない。冒頭の背景と「閾値の使い方」の説明を短くし、各カテゴリの「兆候」は要点の箇条書きに、「置き換えの方向」は1〜2行に詰める（節の見出しは残す）。
- **読み込み漏れを防ぐ**: 指示ファイルに書かれた分割先のファイルが存在することを `node --test` で確かめる。評価ハーネス（`tests/ui-review-eval/lib/run.mjs`）が記録する指示ファイルのハッシュに、分割先のファイルを加える。
- **測定と記録**: 目安は「1回の review（相談まで）で読む指示が約147KB の半分以下」（必須ではない。届かない場合は、削ると結果が変わりそうなため残した部分と理由を記録する）。3ファイルの合計と、経路（review・起票・`--verify`）ごとに読む指示のバイト数を変更前後で記録する。【ユーザー】軽量版の見本（`sample-app` の home）で、実装前と実装後にそれぞれ review → 起票 → `--verify` を通しで実行し、消費（CLI 表示の費用と `ui-reviewer` のトークン数）と結果を change の `evaluation.md` に記録する。

## Capabilities

### New Capabilities

- `ui-review-instruction-loading`: `/ui-review` の指示を場面別・mode 別のファイルに分け、その場面でだけ読むこと。分割先のファイルの存在をテストで確かめ、評価の記録のハッシュに含めること。

### Modified Capabilities

なし（`anti-patterns.md` の閾値表・計測の目安・見送りの目安・確信度の上限は内容を変えず、`ui-review-scoring` の要件（「兆候」「計測の目安」「置き換えの方向」の節があること等）は満たしたままにする）

## Impact

- `plugins/de-ai-ui/skills/ui-review/SKILL.md`（縮小）と、新しい場面別ファイル（初回設定・起票・検証）
- `plugins/de-ai-ui/agents/ui-reviewer.md`（縮小）と、新しい `plugins/de-ai-ui/skills/ui-review/reviewer/<mode>.md`
- `plugins/de-ai-ui/skills/ui-review/anti-patterns.md`（縮小）
- `tests/`（分割先の存在の確認）、`tests/ui-review-eval/lib/run.mjs`（ハッシュ対象）
- 利用者への影響: 手順・結果は変えない。プラグインの更新だけで済む（Playwright MCP の起動スクリプトは変えないので再起動は不要）。

## 対象外

- 指摘・計測・判定・起票の書式・`--verify` の判定の中身の変更。
- 閾値の値や `metrics.mjs`・`fixtures/*.js` の変更。
- 見本（`sample-app`・`careful-app`）の変更。
- `.ui-review/` の利用者ファイル（project.md・references.md）のひな形の変更。
