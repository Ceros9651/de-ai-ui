// node --test "tests/ui-review-metrics/*.test.mjs"
// measure.js は自己完結の関数式で、Node では DOM ごと動かせない。
// そこで measure.js の本文から、目印コメントで囲んだ判定のブロック（countedGradient / countedShadow）を取り出して評価し、
// getComputedStyle が返す形の文字列に当てて確かめる。目印コメントを変えたときは、ここの取り出しも合わせて直す。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const measureSrc = readFileSync(join(root, "plugins/de-ai-ui/skills/ui-review/fixtures/measure.js"), "utf8");

const block = measureSrc.match(/\/\/ ---- BEGIN counted-style ----\r?\n([\s\S]*?)\/\/ ---- END counted-style ----/);

test("measure.js に判定のブロック（BEGIN/END counted-style）がある", () => {
  assert.ok(block, "measure.js の `// ---- BEGIN counted-style ----` 〜 `// ---- END counted-style ----` が見つからない");
});

const fns = block
  ? new Function(`${block[1]}\nreturn { countedGradient, countedShadow };`)()
  : { countedGradient: () => { throw new Error("ブロックが無い"); }, countedShadow: () => { throw new Error("ブロックが無い"); } };

test("停止点がすべて透明なグラデーションは数えない", () => {
  assert.equal(fns.countedGradient("linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))"), false);
  assert.equal(fns.countedGradient("linear-gradient(to right, transparent, transparent)"), false);
});

test("色の付いたグラデーションは数える", () => {
  assert.equal(fns.countedGradient("linear-gradient(135deg, rgb(109, 40, 217), rgb(37, 99, 235))"), true);
  assert.equal(fns.countedGradient("linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.6))"), true);
  assert.equal(fns.countedGradient("radial-gradient(circle at 50% 50%, rgb(255, 0, 0) 0%, rgba(255, 0, 0, 0) 100%)"), true);
});

test("複数の層は、数えるグラデーションが1つでもあれば数える", () => {
  assert.equal(fns.countedGradient('url("a.png"), linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))'), false);
  assert.equal(fns.countedGradient('url("a.png"), linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6))'), true);
  assert.equal(
    fns.countedGradient("linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0)), linear-gradient(rgb(1, 2, 3), rgb(4, 5, 6))"),
    true
  );
});

test("グラデーションの無い背景は数えない", () => {
  assert.equal(fns.countedGradient("none"), false);
  assert.equal(fns.countedGradient('url("a.png")'), false);
  assert.equal(fns.countedGradient(""), false);
});

test("読めない色を含むグラデーションは数える", () => {
  assert.equal(fns.countedGradient("linear-gradient(oklab(0.5 0.1 0.1 / 0), oklab(0.6 0.1 0.1))"), true);
  assert.equal(fns.countedGradient("linear-gradient(color(srgb 1 0 0), color(srgb 0 0 1))"), true);
});

test("ぼかしの無い影は数えない", () => {
  assert.equal(fns.countedShadow("rgb(0, 0, 0) 0px 2px 0px 0px"), false);
  assert.equal(fns.countedShadow("rgb(0, 0, 0) 0px 2px 0px 0px, rgb(255, 0, 0) 0px 4px 0px 0px"), false);
});

test("ぼかしのある影は数える", () => {
  assert.equal(fns.countedShadow("rgba(0, 0, 0, 0.1) 0px 4px 12px 0px"), true);
  assert.equal(fns.countedShadow("rgba(0, 0, 0, 0.2) 0px 2px 8px 0px"), true);
});

test("inset の影は数えない", () => {
  assert.equal(fns.countedShadow("rgba(0, 0, 0, 0.2) 0px 1px 4px 0px inset"), false);
  assert.equal(fns.countedShadow("inset 0px 1px 4px 0px rgba(0, 0, 0, 0.2)"), false);
});

test("透明な影は数えない", () => {
  assert.equal(fns.countedShadow("rgba(0, 0, 0, 0) 0px 4px 12px 0px"), false);
});

test("複数の影は、数える影が1つでもあれば数える", () => {
  assert.equal(fns.countedShadow("rgb(0, 0, 0) 0px 2px 0px 0px, rgba(0, 0, 0, 0.1) 0px 4px 12px 0px"), true);
  assert.equal(fns.countedShadow("rgba(0, 0, 0, 0.1) 0px 4px 12px 0px, rgb(0, 0, 0) 0px 2px 0px 0px"), true);
});

test("影の無い要素と、読めない色の影", () => {
  assert.equal(fns.countedShadow("none"), false);
  assert.equal(fns.countedShadow(""), false);
  assert.equal(fns.countedShadow("oklab(0.5 0.1 0.1 / 0.3) 0px 4px 12px 0px"), true);
});
