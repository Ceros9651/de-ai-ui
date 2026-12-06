# Design

## Context

- 閾値の正は `plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs` の `THRESHOLDS`（R1〜A3 の19個）。各閾値は `evaluate(vp)` で1ビューポートの計測値を「超え」「手前」「—」「対象外」に判定する。`anti-patterns.md` の表との一致は `tests/ui-review-metrics/judge.test.mjs` が確かめる。
- 撮影時の時計固定と撮影用の関数（`window.__uiReview` の stabilize・measure 等）は `plugins/de-ai-ui/mcp/clock.mjs` の `buildUiReviewInitScript` が1つの init script にまとめている。Playwright MCP はこれを init script として渡して起動する。
- リポジトリには package.json が無く、テストは `node --test` と Node.js の標準モジュールだけで動く。
- 2026-12-01 の評価の計測値はリポジトリに残っていない。
- 動機は proposal.md の Why を参照。

## Goals / Non-Goals

**Goals:**
- 較正のデータとスクリプトをプラグインの配布物から切り離して置く。
- 計測（ネット・Playwright が要る）と集計（要らない）を分け、集計とテストは依存なしで動かす。
- 計測の条件を /ui-review の撮影とそろえる（同じ init script、同じビューポートの大きさ）。

**Non-Goals:**
- 利用者が自分の画面で較正する機能（`metrics.mjs` に rates を足すこと）。
- ダークモードや mobile-sm（360×740）での計測。確信度「高」の条件は「ダーク以外のすべてのビューポート」なので、主要な2幅で測る。
- 統計的な検定。各群12〜13画面なので1画面でおよそ8ポイント動く。基準は目安として使い、境目の判断は記録に書く。
- `measure.js` の計測や出力のキーの変更。
- 基準とは別の見本での評価（PBI-27）。

## Decisions

### 1. フォルダ構成

```
calibration/
  README.md          手順、基準、変更前後の表、閾値ごとの判断
  screens.json       画面一覧
  package.json       playwright（版固定、devDependencies）。計測するときだけ npm install
  collect.mjs        計測（ネット要）
  rates.mjs          発火率の表（ネット不要、標準モジュールだけ）
  ai-screens/<id>/index.html
  ai-screens/<id>/prompt.md     プロンプト本文と生成元（ツール名・モデル名・生成日）
  data/good/<id>-<mobile|desktop>.json
  data/ai/<id>-<mobile|desktop>.json
```

`calibration/node_modules/` は `.gitignore` に足す。代案の「`metrics.mjs rates` としてプラグインに入れる」は、配布物が増え、利用者には使い道が薄いので採らない。

### 2. screens.json

```json
{
  "viewports": { "mobile": [390, 844], "desktop": [1440, 900] },
  "screens": [
    { "id": "gov-uk", "group": "good", "url": "https://www.gov.uk/", "kind": "トップ" },
    { "id": "claude-dashboard", "group": "ai", "file": "ai-screens/claude-dashboard/index.html", "kind": "ダッシュボード", "generator": "Claude …" }
  ]
}
```

ビューポートの大きさは `templates/project.md` の既定（mobile 390×844、desktop 1440×900）に合わせる。

良い群（13）: 前回の7（GOV.UK、GOV.UK Design System、Wikipedia の記事、MDN の記事、Hacker News、Linear、Vercel）＋ Stripe Docs、GitHub の公開リポジトリ画面、Basecamp、Craigslist、Apple、Notion の LP。ボット対策などで計測できないサイトは、同じ種類の別サイトに差し替えて README に記録する。

AI 群（12）: 6種類（SaaS の LP、料金、ダッシュボード、設定、ドキュメント記事、一覧）× 生成元2（Sonnet・Haiku）。プロンプトは種類ごとに1つで、両方の生成元に同じものを使う。例「タスク管理 SaaS のダッシュボード画面を、単一の HTML ファイル（CSS と JS は埋め込み、外部への読み込みなし）で作ってください。」見た目の指示は入れない。外部読み込みを禁じるのは、オフラインで同じ表示を再現するため。

- Sonnet の6画面（`claude-*`）: 実装担当が、デザインの文脈を持たない新しいサブエージェント（general-purpose、指示はプロンプト本文だけ）に生成させる。
- Haiku の6画面: 外部の生成ツールが使えないため、同じプロンプトを別モデル（haiku）の新しいサブエージェントに渡して生成させ、`ai-screens/haiku-<種類>/` に置く。生成元を prompt.md に書く。

### 3. collect.mjs

```
cd calibration && npm install            # 初回だけ
node collect.mjs [--group good|ai] [--id <id> ...]
```

- Playwright の chromium で、screens.json の各画面・各ビューポートを新しいコンテキストで開く。init script には `clock.mjs` の `buildUiReviewInitScript(fixtures, DEFAULT_ISO)` をそのまま使い、/ui-review と同じ時計固定と `window.__uiReview` を入れる。
- `load` を待ってから `__uiReview.stabilize`、`__uiReview.measure` の順に呼び、結果に `source`（`url` か `file`）・`measuredAt`（実時間の ISO）・`viewport` を足して `data/<group>/<id>-<vp>.json` に書く。`meta.version` は measure.js の出力のまま。
- AI 群の file は `file://` で開く（外部読み込みが無い前提）。
- Cookie バナー等は閉じない。
- 失敗した画面は stderr に `<id> <vp>: <理由>` を出して続け、最後に失敗の件数で終了コードを決める。
- 計測値の数値は measure.js の丸めのまま書き、JSON は整形（2スペース）して差分を読みやすくする。

代案の「Playwright MCP で1画面ずつ手で測る」は、25画面×2幅でトークンと手間が大きく、再計測しにくいので採らない。

### 4. rates.mjs

```
node calibration/rates.mjs [--data calibration/data]
```

- `metrics.mjs` から `THRESHOLDS` を import し、各計測値に `evaluate` をかける。judge と同じ定義を使うので、閾値を変えればそのまま表に反映される。
- 画面ごとに mobile・desktop の判定をまとめ、閾値ごと・群ごとに次を数える。
  - mobile 超え率、desktop 超え率、両方超え率（＝確信度「高」の根拠になり得る率）、手前以上率（どちらかの幅で「超え」か「手前」）
  - 対象外の件数（どちらかの幅が「対象外」の画面は、その閾値の分母から除く）
  - 差（AI 群の両方超え率 − 良い群の両方超え率、ポイント）
- 率は整数の％と分数（例 `62% (8/13)`）で出す。
- 表の後に、基準に当たる閾値の一覧（基準1・2・3 それぞれ）を出す。判断の材料で、判断そのものは README に人が書く。
- 表の下に各群の画面数、measure.js のバージョンの一覧を出す。バージョンが混ざっていれば警告する。
- 関数（集計と Markdown 化）を export し、`tests/ui-review-metrics/rates.test.mjs` で小さな合成の計測値を使って確かめる。CLI はファイルを読んで関数を呼ぶだけにする。

### 5. 確信度の上限

- `THRESHOLDS` の要素に任意の `confidenceCap: "中" | "低"` を足す。
- judge の出力の末尾（「超えた閾値: …」の後）に `確信度の上限: R2（中）, …` の1行を出す（上限を持つ閾値が無ければ出さない）。表の列は変えない（既存テストと ui-reviewer の読み方を崩さない）。超えた閾値の一覧には上限を併記する（例 `R2（mobile, desktop・上限 中）`）。
- `anti-patterns.md` の「### 確信度」に「確信度の上限がある閾値」の小見出しを作り、`- R2: 中（良い群の両方超え率 62%、calibration/README.md）` の形で列挙する。judge.test.mjs に、この一覧と `confidenceCap` の一致を確かめるテストを足す。
- ui-reviewer のエージェント定義に、judge の「確信度の上限」の行を見て確信度を決めることを足す。

### 6. 判断と変更の手順

1. 現状の閾値で計測値を集め、rates の表を README の「変更前」に貼る。
2. 基準に当たる閾値ごとに、条件の見直し案（または上限の付与、据え置きの理由）を作り、表と一緒にユーザーに見せて承認を得る。
3. 承認された変更を `THRESHOLDS` と `anti-patterns.md` に同時に入れ、テストを直す。
4. rates の表を README の「変更後」に貼り、閾値ごとの判断を書く。

条件の見直しは、計測値の分布（どの値で両群が分かれるか）を見て決める。見直し後も同じデータで評価するので合わせ込みになる。それを README に明記し、別の見本での確認は PBI-27 に回す。

## Risks / Trade-offs

- [実在サイトが変わる・ボット対策で開けない] → 計測日時を残し、表は固定データから出す。開けないサイトは同じ種類で差し替え、記録する。
- [AI 群が生成元の癖に偏る] → 2つのモデル（Sonnet・Haiku）を半々にし、どちらも Claude 系で外部の生成ツールを含まないことを限界としてを README に書く。生成元別の率は rates の表には出さない（各6画面では揺れが大きい）。
- [少ない画面数での判断] → 基準は目安とし、境目（±1画面で基準をまたぐもの）は README にその旨を書く。
- [同じデータへの合わせ込み] → PBI-27 で別の見本で確かめる。
- [AI 群の HTML がオフラインで崩れる] → プロンプトで外部読み込みを禁じる。生成物に外部読み込みが残っていたら、計測前に取り除くか生成し直し、prompt.md に書く。
- [閾値の値が変わり、利用者の review の結果が変わる] → README と anti-patterns.md に理由を残す。measure.js は変えないので計測値の互換は保たれる。
