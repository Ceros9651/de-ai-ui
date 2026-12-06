# settings-3

PBI-27 の、検出基準から独立した評価用見本。機械で読める正は `answer-key.json`。**ui-reviewer にはこの README と answer-key.json を読ませない**（`tests/ui-review-eval/lib/run.mjs` の指示）。

## どう作ったか

- 群: 良い画面（good-settings。GOV.UK Design System にならった写し）
- 画面: `calibration/screens/settings-3/index.html`（生成の記録は `calibration/provenance/settings-3.md`）
- ツール・モデル: Claude Code のサブエージェント（general-purpose、モデル sonnet）、2026-12-06
- 参考にしたサイト: GOV.UK Design System（https://design-system.service.gov.uk/）。サブエージェントはサイトを開かず、記憶にある見た目から作った（本人の報告）
- 生成後の加工: なし
- **検出基準（`anti-patterns.md`、`ui-reviewer.md`、`ui-review` の spec）を読ませずに作った。** プロンプトで plugins/・openspec/・calibration/・tests/・docs/・README を読まないよう指示し、読んだファイルが無いことを報告で確かめた。

### お題

> タスク管理アプリのアカウント設定画面を、単一の HTML ファイルで作ってください。CSS と JavaScript は HTML に埋め込み、外部への読み込み（CDN、Web フォント、画像の URL など）は使わないでください。
> 
> GOV.UK Design System（https://design-system.service.gov.uk/）の見た目の作り（配色、文字の組み方、余白、部品の形、情報の密度）にならってください。ロゴ・商標・文章はそのまま写さないでください（製品名は架空のものにしてください）。
> 
> 条件:
> - 作った HTML は C:/Users/Oshit/Desktop/Dev/de-ai-ui/calibration/screens/settings-3/index.html に書き出してください（ディレクトリが無ければ作ってください）。それ以外のファイルは作らないでください。
> - このリポジトリ（C:/Users/Oshit/Desktop/Dev/de-ai-ui）の plugins/、openspec/、calibration/、tests/、docs/ 以下と README は読まないでください。Web で参考サイトを見るのはかまいません。
> - 最後に、読んだファイルと見た URL を一覧で書いてください。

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
| T1 | 飾りアイコン | 削除警告の「!」円形アイコン |
| T2 | グラデ・影 | ボタン下端の単色ソリッド影 |

## 承認

- 2026-12-06 ユーザーが、この正解リストを直さずに承認した。
