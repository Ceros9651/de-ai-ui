# Proposal

## Why

`/ui-review --verify` は、共通部品やトークンを変えた change で proposal.md の Impact に挙がった他画面の After（`after-<画面名>-<ビューポート名>.png`）を撮るが、review では対象画面しか撮らないため、比べる Before が無い。そのため他画面の見た目が修正でどう変わったか（副作用か、意図どおりか）を Before/After で判定できず、After だけを見て判断している（PBI-12）。

## What Changes

- review の相談と矛盾の解消が終わった後、採用した案のうち【他画面にも影響】の案があれば、その影響範囲に挙がった他画面の Before を撮る。撮影は `ui-reviewer` の新しい `mode: capture` で行い、その画面のレビュー（指摘・計測・閾値判定・プレビュー）はしない。
- 撮るのは `project.md` の画面一覧にある画面だけ。各ビューポートで見える範囲 `before-<画面名>-<ビューポート名>.png` とフルページ `before-full-<画面名>-<ビューポート名>.png` を撮る。`<画面名>` は画面一覧の英字の名前（例: `home-careful`）。データの準備と撮影の安定化は対象画面と同じ手順で行い、ダークモード・2回撮り・計測はしない。
- 画面一覧に無い画面や、dev サーバーを起動しても撮れなかった画面は「未撮影（<理由>）」として記録し、起票は止めない。影響画面の URL が別の dev サーバーの場合は、準備の4と同じ手順で起動を試みる（自分で起動したものは最後に止める）。
- 撮った画像は対象画面の Before と一緒に change の `screenshots/` へ移す。proposal.md の Impact の「影響する他画面」に、画面ごとに Before の画像か「未撮影（<理由>）」を併記する。
- verify は、Impact の影響画面ごとに Before と同じ組（全ビューポートの見える範囲とフルページ）の After を `after-<画面名>-<ビューポート名>.png` / `after-full-<画面名>-<ビューポート名>.png` で撮り、Before があれば Before/After で副作用を判定する。Before が無い影響画面（この変更より前に起票された change、未撮影の画面）は従来どおり After だけで判定し、「Before なし」と書く。
- 採用案に【他画面にも影響】が無い review では、何も変わらない。

## Capabilities

### New Capabilities

- `ui-review-impact-capture`: 共通部品・トークン・テーマに波及する採用案があるとき、影響する他画面の Before を review 時に撮って change に残し、verify で同じ組の After と比べる。

### Modified Capabilities

（なし）

## Impact

- 変更: `.claude/agents/ui-reviewer.md`（入力の mode に `capture`、`## mode: capture` の節、スクショの保存のファイル名、mode: verify の手順5、返却フォーマットに capture と verify の影響画面の欄）、`.claude/skills/ui-review/SKILL.md`（レビューフローに影響画面の撮影の手順、起票の `screenshots/` と proposal.md の Impact のひな形、検証フローで影響画面の dev サーバーを起動する手順）、`README.md`、`README.en.md`
- 変わらないもの: 計測・撮影・プレビューのスクリプト（`fixtures/` 配下）、`metrics.mjs`、`anti-patterns.md`、対象画面の撮影の組と命名
- 影響: 【他画面にも影響】の案を採用した review では `ui-reviewer` の呼び出しが1回増え、撮影の時間が影響画面の数に比例して延びる。
