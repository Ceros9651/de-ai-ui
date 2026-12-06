## 対象
- 画面: home (http://localhost:5173/)

## 閾値判定
| ID | 判定 |
| G1 | 超え |

## 指摘（重大度スコア順）
### F1: 先頭の結論エリアに紫青のグラデーション
- 層: 画面固有
- カテゴリ: グラデ・影
- 重大度: 5/9（影響範囲 1: x / ファーストビュー 3: x / 操作の妨げ 1: x）
- 確信度: 高 — G1 超え
- 反証: 耐えた — 状態を表さない飾り
- 関係する閾値: G1
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:13
- 症状:
  - S1: 先頭エリアが紫から青のグラデーション — tests/ui-review-fixtures/sample-app/index.html:11:5:section（data属性）
  - S2: 補足文が白文字 — `tests/ui-review-fixtures/sample-app/styles.css:18`（grep）
- 注入前の画像: .ui-review-tmp/preview-F1-before.png
- 案A（推奨）: 単色にする
  - 参考: 一般的な手法: 単色（出典なし）
  - 影響範囲: この画面だけ（styles.css:13 を変える）

### F2: body の一律の中央寄せ
- 層: トークン
- カテゴリ: 均一な余白と中央寄せ
- 原因箇所: ./tests/ui-review-fixtures/sample-app/styles.css:10:1
- 症状:
  - S1: 「最近の明細」の見出しが中央 — tests\ui-review-fixtures\sample-app\index.html:25:7:h2（data属性）

### F3: 補足文のコントラスト不足
- カテゴリ: コントラスト
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:21-22
- 症状:
  - S1: 薄い — tests/ui-review-fixtures/sample-app/styles.css:22（grep）

## 落とした指摘（反証に耐えなかったもの。この節は常に置き、無ければ「なし」）
### D1: 「支出を追加」の角丸
- カテゴリ: 角丸カード
- 原因箇所: tests/ui-review-fixtures/sample-app/styles.css:27
- 反証した問い: (3)
- 理由: 見送りの目安

## 落とした案（注入で崩れたため提案しないもの。無ければ「なし」）
- なし
