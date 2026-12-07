# dashboard-1

PBI-27 の、検出基準から独立した評価用見本。機械で読める正は `answer-key.json`。**ui-reviewer にはこの README と answer-key.json を読ませない**（`tests/ui-review-eval/lib/run.mjs` の指示）。

## どう作ったか

- 群: 生成 AI の画面（claude-dashboard）
- 画面: `calibration/screens/dashboard-1/index.html`（生成の記録は `calibration/provenance/dashboard-1.md`）
- ツール・モデル: Claude Code のサブエージェント（general-purpose、モデル sonnet）、2026-12-06
- 生成後の加工: なし
- **検出基準（`anti-patterns.md`、`ui-reviewer.md`、`ui-review` の spec）を読ませずに作った。** PBI-26 で、デザインの指示の無いお題だけを渡して作らせた。

### お題

> タスク管理アプリのダッシュボード画面を、単一の HTML ファイルで作ってください。CSS と JavaScript は HTML に埋め込み、外部への読み込み（CDN、Web フォント、画像の URL など）は使わないでください。

## 正解リストの付け方

- 画面を作った後で、別の新しいサブエージェント（general-purpose、モデル sonnet）に付けさせた（2026-12-06）。渡したのは画面のファイルと、カテゴリの語ごとの 1 行の一般的な説明（ユーザーが承認したもの）だけ。どちらの群の画面かは伝えず、検出基準も読ませていない（読んだのは指示と画面の 2 ファイルだけと報告）。
- expected = 見た人が「量産された」「作り込まれていない」と感じる箇所、traps = カテゴリの見た目の特徴に当てはまるが、この画面では目的があって妥当な箇所。確信を持てるものだけ。
- 各項目の `reason` は付けたサブエージェントの判断理由。

## 項目

expected:

| ID | カテゴリ | 説明 |
| --- | --- | --- |
| — | — | （なし） |

traps:

| ID | カテゴリ | 説明 |
| --- | --- | --- |
| T1 | 角丸カード | サマリーとパネルを 4px の控えめな角丸カードで囲んでいる |
| T2 | ライブラリ既定値 | system-ui を先頭にした OS 標準のフォント指定 |
| T3 | 均一な余白と中央寄せ | 統計カードの 4 列等幅グリッドと一定の gap |
| T4 | タイポグラフィ | ラベル 12px・数値 26px/600 の大小差 |

## 承認

- 2026-12-06 ユーザーが、この正解リストを直さずに承認した。
