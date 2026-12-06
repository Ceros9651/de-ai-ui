# Proposal

## Why

撮影中に「データを変えるボタンは押さない」という約束は、ui-reviewer のプロンプトのルールにしか無い。dev サーバーが共有 API や本番 API に繋がっていると、ルールの取りこぼし 1 回でデータを壊す。撮影を始める前に、接続先を確かめて止める仕組みと、安全な推奨構成が要る（PBI-20）。

## What Changes

- `project.md` のひな形に節「撮影時の API 接続先」を足す。項目は「種別」（モック / ローカル専用 / 共有 / 本番 / なし）と「接続先 URL」。
- `/ui-review` の準備（dev サーバー確認の後、撮影の前）で種別を読む。共有・本番なら警告して中断し、利用者が承知のうえで続行を選んだときだけ進む。`--verify` の撮影の前にも同じ確認をする。
- 節が無い・ひな形のまま・読めない値の既存 `project.md` は「接続先不明」として種別を聞き、節を追記する（既存の内容は上書きしない）。
- 初回のプロジェクト設定で、`.env` や dev サーバーの proxy 設定から種別を推定して下書きし、利用者に確認する。
- README.md と README.en.md に、モック API で dev サーバーを起動する推奨構成を書く。
- ui-reviewer の「データを変えるボタンは押さない」に、`project.md` の節への言及を足す。
- 対象外: Playwright での非 GET 通信の遮断、モック API 自体の提供（導入手順は例示のみ）。

## Capabilities

### New Capabilities
- `ui-review-capture-safety`: 撮影前に API 接続先の種別を確かめ、共有・本番なら警告して止める。推奨構成（モック API）を案内する。

### Modified Capabilities

## Impact

- `plugins/de-ai-ui/skills/ui-review/templates/project.md`（節の追加）
- `plugins/de-ai-ui/skills/ui-review/SKILL.md`（準備・プロジェクト設定・検証フロー）
- `plugins/de-ai-ui/agents/ui-reviewer.md`（一文の追記）
- `README.md`、`README.en.md`
- 依存関係・起動スクリプトは変えない。
