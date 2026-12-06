# Tasks

## 1. 確信度の上限の仕組み

- [x] 1.1 `tests/ui-review-metrics/judge.test.mjs` に、`confidenceCap` を持つ閾値が「超え」のとき judge の出力に `確信度の上限: <ID>（中）` の行と、超えた閾値の一覧に上限の併記が出るケース、上限を持つ閾値が無ければその行が出ないケース、`anti-patterns.md` の「確信度の上限がある閾値」の一覧と `THRESHOLDS` の `confidenceCap` が一致するテストを足す。`node --test "tests/ui-review-metrics/judge.test.mjs"` で新しいケースが落ちることを確かめる
- [x] 1.2 `plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs` の judge に design.md Decision 5 の出力を足す（表の列は変えない）。この時点ではどの閾値にも `confidenceCap` を付けない。1.1 のテストと既存の judge のテストが通ることを確かめる（上限の表示はテスト内で閾値の一覧を差し替えるか、関数に閾値を渡せるようにして確かめる）
- [x] 1.3 `plugins/de-ai-ui/skills/ui-review/anti-patterns.md` の「### 確信度」に「確信度の上限がある閾値」の小見出しと、上限のある閾値だけが根拠の指摘はその上限を超えないことを書く（一覧は「なし」）。`plugins/de-ai-ui/agents/ui-reviewer.md` の閾値の判定の手順に、judge の「確信度の上限」の行を見て確信度を決めることを足す。`node --test "tests/ui-review-metrics/*.test.mjs"` と `claude plugin validate plugins/de-ai-ui` が通ることを確かめる

## 2. 集計スクリプト（rates.mjs）

- [x] 2.1 `tests/ui-review-metrics/rates.test.mjs` を作り、合成の計測値（良い群・AI 群の数画面×mobile/desktop）で次を確かめるテストを書く: mobile・desktop・両方の超え率、手前以上率、対象外の画面が分母から除かれ件数が出ること、差（ポイント）、`62% (8/13)` の書式、基準1・2・3に当たる閾値の一覧、measure.js のバージョンが混ざったときの警告、同じ入力で同じ出力。テストが落ちることを確かめる
- [x] 2.2 `calibration/rates.mjs` を design.md Decision 4 の通りに作る（`THRESHOLDS` を import、集計と Markdown 化の関数を export、CLI は `--data` のフォルダを読むだけ、Node.js の標準モジュールだけ）。2.1 のテストが通ることを確かめる

## 3. 画面一覧と計測スクリプト（collect.mjs）

- [x] 3.1 `calibration/package.json`（playwright を版固定で devDependencies、`"type": "module"`）を作り、`.gitignore` に `calibration/node_modules/` を足す。`cd calibration && npm install` と `npx playwright install chromium` が通ることを確かめる
- [x] 3.2 `calibration/screens.json` を design.md Decision 2 の通りに作る（良い群 13 の URL、AI 群 12 の id・種類・生成元の枠）。AI 群の6種類のプロンプト（見た目の指示なし、単一 HTML・外部読み込みなし）を決め、各 `ai-screens/<id>/prompt.md` に本文を書く。JSON が読めることを `node -e` で確かめる
- [x] 3.3 `calibration/collect.mjs` を design.md Decision 3 の通りに作る（`buildUiReviewInitScript` を使う、stabilize → measure、`source`・`measuredAt`・`viewport` を足して保存、失敗は続行して最後に件数で終了コード、`--group` と `--id` で絞り込み）。良い群の1画面だけを `--id` で計測し、mobile と desktop の JSON ができて judge にかけられることを確かめる（小さな確認。全画面はまだ測らない）

## 4. AI 群の画面を作る

- [x] 4.1 Claude の6画面を、デザインの文脈を持たない新しいサブエージェント（general-purpose、指示は prompt.md の本文だけ）に生成させ、`ai-screens/claude-<種類>/index.html` に置き、prompt.md に生成元（モデル名・生成日）を書く。外部読み込み（`http` で始まる `src`・`href`・`@import`・`url()`）が無いことを grep で確かめる。生成の前に、サブエージェント6回分の費用の目安をユーザーに伝えて承認を得る
- [x] 4.2 外部の生成ツールが使えないため（ユーザー確認済み）、同じプロンプトを haiku の新しいサブエージェント6回に渡して残りの6画面を生成させ、`ai-screens/haiku-<種類>/index.html` に置き、prompt.md に生成元（モデル名・生成日）を書く。生成の前に費用の目安（出力合計約 4 万トークン）を伝えて承認を得た
- [x] 4.3 4.2 の6画面に外部読み込みが残っていないことを grep で確かめ、残っていれば取り除いて prompt.md にその旨を書く。`calibration/screens.json` の AI 群が12画面そろい、各 file が存在することを確かめる

## 5. 計測と変更前の表

- [x] 5.1 `node calibration/collect.mjs` で全25画面を mobile と desktop で計測する。開けなかったサイトは同じ種類の別サイトに差し替えて screens.json を直し、計測し直す。`data/good/` と `data/ai/` に各10画面以上×2幅の JSON があり、ページ自体（HTML・画像）が入っていないことを確かめる
- [x] 5.2 `calibration/README.md` を作り、目的、フォルダ構成、計測と集計のコマンド、画面一覧（生成元の内訳を含む）、判断の基準（spec の1〜3）、限界（画面数による揺れ、同じデータへの合わせ込み、PBI-27 で別の見本を確かめること）を書く。`node calibration/rates.mjs` の出力を「変更前の表」として貼る。README のコマンドが書いた通りに動くことを確かめる

## 6. 閾値の判断と変更

- [x] 6.1 変更前の表の基準に当たる閾値ごとに、計測値の分布を見て、条件の見直し案・確信度の上限・据え置きの理由のいずれかを作る。表と案をユーザーに見せて承認を得る（承認なしに閾値を変えない）
- [x] 6.2 承認された変更を `THRESHOLDS`（条件・手前・`confidenceCap`）と `anti-patterns.md`（閾値表、確信度の上限の一覧と根拠）に同時に入れ、変えた閾値の判定のテストを `judge.test.mjs` に足す・直す。`node --test "tests/ui-review-metrics/*.test.mjs"` がすべて通る（「落ち着いた画面では超え・手前が出ない」を含む）ことを確かめる
- [x] 6.3 `node calibration/rates.mjs` の出力を README の「変更後の表」に貼り、全19閾値について判断（変えた内容と理由、上限を付けた理由、変えなかった理由）を書く。良い群の両方超え率が 50% を超える閾値が残っていれば、それが anti-patterns.md の上限の一覧にあることを確かめる。貼った表がコマンドの出力と一致することを確かめる

## 7. 全体の確認

- [x] 7.1 `node --test "tests/ui-review-metrics/*.test.mjs"` がすべて通り、`claude plugin validate plugins/de-ai-ui` が通り、ネットワークを使わずに `node calibration/rates.mjs` が変更後の表を出すことを確かめる
- [x] 7.2 `openspec validate calibrate-ui-review-thresholds --strict` が通ることを確かめる
