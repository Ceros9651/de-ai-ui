// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { roundNumber } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

// 一時ディレクトリに change の形を作って fn に渡す
const withChange = (setup, fn) => {
  const dir = mkdtempSync(join(tmpdir(), "ui-review-round-"));
  try {
    setup(dir);
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const shots = (dir) => {
  const s = join(dir, "screenshots");
  mkdirSync(s, { recursive: true });
  return s;
};

test("空の change ディレクトリは 1", () => {
  withChange(() => {}, (dir) => assert.equal(roundNumber(dir), 1));
});

test("screenshots が無ければ 1", () => {
  withChange((dir) => writeFileSync(join(dir, "tasks.md"), ""), (dir) => assert.equal(roundNumber(dir), 1));
});

test("番号なしの after-mobile.png だけなら 1（数えない）", () => {
  withChange(
    (dir) => writeFileSync(join(shots(dir), "after-mobile.png"), ""),
    (dir) => assert.equal(roundNumber(dir), 1)
  );
});

test("after-1-* があれば 2", () => {
  withChange(
    (dir) => writeFileSync(join(shots(dir), "after-1-mobile.png"), ""),
    (dir) => assert.equal(roundNumber(dir), 2)
  );
});

test("after-1-* と verify-2.md があれば 3", () => {
  withChange(
    (dir) => {
      writeFileSync(join(shots(dir), "after-1-mobile.png"), "");
      writeFileSync(join(dir, "verify-2.md"), "");
    },
    (dir) => assert.equal(roundNumber(dir), 3)
  );
});

test("after-2-* だけ（1 が欠けている）なら 3", () => {
  withChange(
    (dir) => writeFileSync(join(shots(dir), "after-2-mobile.png"), ""),
    (dir) => assert.equal(roundNumber(dir), 3)
  );
});
