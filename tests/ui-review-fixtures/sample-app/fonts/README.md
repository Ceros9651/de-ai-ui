# フォント（sample-app 用）

- `Inter-Bold-subset.woff2`: Inter 4.1（https://github.com/rsms/inter/releases/tag/v4.1 の `web/Inter-Bold.woff2`）を、印字できる ASCII（U+0020〜007E）と ¥（U+00A5）の 96 文字にサブセット化したもの（subset-font 2.10.0、114,840 → 19,244 バイト）。金額の表示に使う太字。
- `OFL.txt`: 配布元の `LICENSE.txt`（SIL Open Font License 1.1）。

`serve.mjs` は `/fonts/` への応答を約1.5秒遅らせる。読み込み前に撮ると、代替フォントで描かれた状態を再現できる。
