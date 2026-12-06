# Tasks

## 1. project.md のひな形と初回設定

- [ ] 1.1 `plugins/de-ai-ui/skills/ui-review/templates/project.md` に節「撮影時の API 接続先」（種別 5 値と接続先 URL、モック推奨の説明）を足し、`grep` で節と 5 値が入っていることを確かめる
- [ ] 1.2 `SKILL.md` の「プロジェクト設定」に、`.env` と dev サーバーの proxy 設定から種別を推定して下書きし、利用者に確認する手順を足し、手順の文面が spec の Scenario「初回設定で接続先を推定する」と合うことを読み合わせる

## 2. 撮影前の確認

- [ ] 2.1 `SKILL.md` の「0. 準備」に、dev サーバー確認の後・Playwright MCP 確認の前の接続先の確認（共有・本番の警告、「中断する（推奨）」「承知のうえで続行」、中断時に自分で起動した dev サーバーを止める）を足し、spec の各 Scenario と突き合わせる
- [ ] 2.2 `SKILL.md` に、節が無い・ひな形のまま・読めない値の場合の「接続先不明」の扱い（種別を聞き、節を追記し、既存内容は上書きしない）を足す。`--verify` の撮影前にも効くことを検証フローの記述で確かめる
- [ ] 2.3 `plugins/de-ai-ui/agents/ui-reviewer.md` の「データを変えるボタンは押さない」に `project.md` の節への言及を足し、`claude plugin validate` が通ることを確かめる

## 3. README

- [ ] 3.1 `README.md` に、モック API で dev サーバーを起動する推奨構成、節の書き方、共有・本番での警告、通信は遮断しないことを書き、記述が spec の「推奨構成の案内」を満たすことを読み合わせる
- [ ] 3.2 `README.en.md` に同じ内容を書き、日本語版と節の構成が揃っていることを見出しの突き合わせで確かめる

## 4. 最終確認

- [ ] 4.1 `openspec validate capture-api-safety-guard --strict` が通り、`node --test` が通ることを確かめる（`/ui-review` の通し実行はしない。AI クレジットの消費が大きいため、実行する場合は【ユーザー】が費用の目安を確認してから行う）
