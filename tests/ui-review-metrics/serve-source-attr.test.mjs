// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addSourceAttr, SOURCE_ATTR } from "../ui-review-fixtures/sample-app/serve.mjs";

const REL = "tests/ui-review-fixtures/sample-app/index.html";
const original = readFileSync(new URL("../ui-review-fixtures/sample-app/index.html", import.meta.url), "utf8");
const lines = original.split(/\r?\n/);
const attrRe = new RegExp(`${SOURCE_ATTR}="([^"]+):(\\d+):(\\d+):([^"]*)"`, "g");

test("付けた属性の行・列に、同じタグの開始タグがある", () => {
  const out = addSourceAttr(original, REL);
  const found = [...out.matchAll(attrRe)];
  assert.ok(found.length > 20, `属性の数: ${found.length}`);
  for (const [, file, line, col, tag] of found) {
    assert.equal(file, REL);
    const at = lines[Number(line) - 1].slice(Number(col) - 1);
    assert.ok(at.toLowerCase().startsWith(`<${tag}`), `${line}:${col} は <${tag} ではない: ${at.slice(0, 20)}`);
  }
});

test("<body より前のタグには付かない", () => {
  const out = addSourceAttr(original, REL);
  const head = out.slice(0, out.search(/<body[\s>]/i));
  assert.ok(!head.includes(SOURCE_ATTR));
  assert.equal(head, original.slice(0, original.search(/<body[\s>]/i)));
});

test("元の開始タグの数だけ属性が付く（script・style の中身は触らない）", () => {
  const html = '<html><body>\n<p>a</p><!-- <b> -->\n<script>if (a<b) { x = "<i>"; }</script></body></html>';
  const out = addSourceAttr(html, "x.html");
  assert.equal([...out.matchAll(attrRe)].length, 3); // body, p, script
  assert.ok(out.includes('if (a<b) { x = "<i>"; }'));
  assert.ok(out.includes("<!-- <b> -->"));
  assert.match(out, /<p data-insp-path="x\.html:2:1:p">/);
});

test("属性を取り除くと元の HTML と同一になる", () => {
  const out = addSourceAttr(original, REL);
  assert.equal(out.replace(new RegExp(` ${SOURCE_ATTR}="[^"]*"`, "g"), ""), original);
});
