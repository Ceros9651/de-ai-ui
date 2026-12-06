// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { DEFAULT_ISO, buildInitScript, readClock } from "../../plugins/de-ai-ui/mcp/clock.mjs";

const read = (path) => readFileSync(new URL(`../../plugins/de-ai-ui/skills/ui-review/${path}`, import.meta.url), "utf8");
const settings = (line) => `# 設定\r\n\r\n## 撮影の固定日時\r\n\r\n${line}\r\n- 変え方: この欄を書き換える。\r\n`;

test("値があればその日時を使う", () => {
  const r = readClock(settings("- 固定日時: `2026-03-10T09:30:00`（ローカル時刻）"));
  assert.deepEqual(r, { iso: "2026-03-10T09:30:00", warning: null });
});

test("バッククォートが無くても読む", () => {
  assert.equal(readClock(settings("- 固定日時: 2026-03-10T09:30:00（ローカル時刻）")).iso, "2026-03-10T09:30:00");
});

test("ファイル無し・行無しは既定値（警告なし）", () => {
  assert.deepEqual(readClock(null), { iso: DEFAULT_ISO, warning: null });
  assert.deepEqual(readClock("# 設定\n"), { iso: DEFAULT_ISO, warning: null });
});

test("ひな形のままは既定値（警告なし）", () => {
  assert.deepEqual(readClock(read("templates/project.md")), { iso: DEFAULT_ISO, warning: null });
});

test("日時として読めない値は既定値と警告", () => {
  for (const bad of ["2026-02-30T12:00:00", "2026-01-15T25:00:00", "2026-01-15", '"; alert(1); "']) {
    const r = readClock(settings(`- 固定日時: \`${bad}\``));
    assert.equal(r.iso, DEFAULT_ISO, bad);
    assert.ok(r.warning, bad);
  }
});

test("差し替えた init script は、その日時で時計を固定する", () => {
  const iso = "2026-03-10T09:30:00";
  const ctx = createContext({});
  ctx.window = ctx;
  runInContext(buildInitScript(read("fixtures/freeze-clock.js"), iso), ctx);
  assert.equal(runInContext("window.__uiReviewClock.iso", ctx), iso);
  assert.equal(runInContext("Date.now()", ctx), new Date(iso).getTime());
});

test("NOW の行が無ければエラー", () => {
  assert.throws(() => buildInitScript("(() => {})();", DEFAULT_ISO));
});
