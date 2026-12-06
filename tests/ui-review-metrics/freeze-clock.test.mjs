// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const src = readFileSync(
  new URL("../../plugins/de-ai-ui/skills/ui-review/fixtures/freeze-clock.js", import.meta.url),
  "utf8"
);

// ページの代わりに、空の文脈で freeze-clock.js を実行する
const load = () => {
  const ctx = createContext({});
  ctx.window = ctx;
  runInContext(src, ctx);
  return ctx;
};

const NOW_MS = new Date("2026-01-15T12:00:00").getTime();

test("new Date() と Date.now() は固定値を返す（時間が進まない）", async () => {
  const ctx = load();
  const a = runInContext("new Date().getTime()", ctx);
  await new Promise((r) => setTimeout(r, 20));
  const b = runInContext("new Date().getTime()", ctx);
  assert.equal(a, NOW_MS);
  assert.equal(b, NOW_MS);
  assert.equal(runInContext("Date.now()", ctx), NOW_MS);
});

test("引数ありの Date は元の Date と同じ結果", () => {
  const ctx = load();
  assert.equal(runInContext("new Date(0).getTime()", ctx), 0);
  assert.equal(runInContext("new Date(2020, 1, 29).getTime()", ctx), new Date(2020, 1, 29).getTime());
  assert.equal(runInContext("Date.parse('2024-05-06T07:08:09Z')", ctx), Date.parse("2024-05-06T07:08:09Z"));
  assert.equal(runInContext("Date.UTC(2000, 0, 1)", ctx), Date.UTC(2000, 0, 1));
});

test("new なしの Date() は文字列を返す", () => {
  const ctx = load();
  assert.equal(runInContext("typeof Date()", ctx), "string");
});

test("instanceof Date が保たれる", () => {
  const ctx = load();
  assert.equal(runInContext("new Date() instanceof Date", ctx), true);
  assert.equal(runInContext("new Date(0) instanceof Date", ctx), true);
});

test("__uiReviewClock に固定値が入り、書き換えられない", () => {
  const ctx = load();
  assert.equal(runInContext("window.__uiReviewClock.iso", ctx), "2026-01-15T12:00:00");
  assert.equal(runInContext("window.__uiReviewClock.now", ctx), NOW_MS);
  runInContext("window.__uiReviewClock = null", ctx); // 非 strict なので黙って無視される
  assert.equal(runInContext("window.__uiReviewClock.now", ctx), NOW_MS);
});
