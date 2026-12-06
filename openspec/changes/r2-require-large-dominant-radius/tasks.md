# Tasks

## 1. R2 の判定を直す

- [x] 1.1 `tests/ui-review-metrics/judge.test.mjs` の R2 のテストを、`borderRadius.distribution.values` を持つ計測値に書き換え、次のケースを足す: 2px だけ・4個以上で「—」、20px だけ・4個以上で「超え」かつ値に「最多 20」、2px と 20px が同数で「—」、kinds 3・最多 8 以上で「手前」、kinds 3・最多 8 未満で「—」、`values` が空で「—」、`values` が無いと「対象外」。`node --test "tests/ui-review-metrics/judge.test.mjs"` で新しいケースが落ちることを確かめる
- [x] 1.2 `plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs` の `THRESHOLDS` の R2 に「`count` が最大の角丸の値（同数なら小さい方）`>= 8`」の部分条件を手前なしで足し、condition / near の文字列を design.md の案Aにする。1.1 の R2 のテストが通ることを確かめる
- [x] 1.3 `plugins/de-ai-ui/skills/ui-review/anti-patterns.md` の R2 の行を `THRESHOLDS` と同じ文字列にし、共通の「手前」の定義に「各表の「手前」列に書いた範囲だけが手前になる（「なし」や「満たす」と書いた部分条件には手前が無い）」を足す。「anti-patterns.md の閾値表が THRESHOLDS と一致する」テストが通ることを確かめる

## 2. 全体の確認

- [x] 2.1 `node --test "tests/ui-review-metrics/*.test.mjs"` がすべて通り（「落ち着いた画面では超え・手前が出ない」を含む）、`claude plugin validate plugins/de-ai-ui` が通ることを確かめる
- [x] 2.2 `openspec validate r2-require-large-dominant-radius --strict` が通ることを確かめる
