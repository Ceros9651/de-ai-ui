// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { breakage } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

const SCRIPT = fileURLToPath(new URL("../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs", import.meta.url));

const sig = (overflowX = 0, clippedText = 0, overlappingText = 0, contrastFailing = 0) => ({
  overflowX,
  clippedText,
  overlappingText,
  contrastFailing,
});
const inject = (before, after, version = "2") => ({ meta: { version }, before, after });
const last = (md) => md.trim().split("\n").pop();

test("すべて同値なら崩れ候補なし（元からある問題は差し引く）", () => {
  const out = breakage(inject(sig(40, 1, 3, 6), sig(40, 1, 3, 6)));
  assert.equal(last(out), "崩れ候補: なし");
});

test("overflowX が 1px を超えて増えたら あり", () => {
  assert.equal(last(breakage(inject(sig(0), sig(300)))), "崩れ候補: あり（overflowX）");
});

test("overflowX が 1px 以下の増加なら なし", () => {
  assert.equal(last(breakage(inject(sig(0), sig(1)))), "崩れ候補: なし");
});

test("clippedText が増えたら あり", () => {
  assert.equal(last(breakage(inject(sig(0, 0), sig(0, 2)))), "崩れ候補: あり（clippedText）");
});

test("overlappingText が増えたら あり", () => {
  assert.equal(last(breakage(inject(sig(0, 0, 0), sig(0, 0, 3)))), "崩れ候補: あり（overlappingText）");
});

test("contrastFailing が増えたら あり。減るのは なし", () => {
  assert.equal(last(breakage(inject(sig(0, 0, 0, 1), sig(0, 0, 0, 3)))), "崩れ候補: あり（contrastFailing）");
  assert.equal(last(breakage(inject(sig(0, 0, 0, 3), sig(0, 0, 0, 1)))), "崩れ候補: なし");
});

test("複数の信号をまとめて挙げる", () => {
  assert.equal(
    last(breakage(inject(sig(0, 0, 0), sig(100, 1, 0)))),
    "崩れ候補: あり（overflowX, clippedText）"
  );
});

test("注入スクリプトのバージョンが違うとエラー", () => {
  assert.throws(() => breakage(inject(sig(), sig(), "1")), /バージョン/);
});

test("信号が欠けていたらエラー", () => {
  assert.throws(() => breakage(inject({ overflowX: 0 }, sig())), /数値/);
});

test("CLI: 引数なしは usage を出して終了コード2", () => {
  const r = spawnSync(process.execPath, [SCRIPT, "breakage"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /breakage/);
});

test("CLI: JSON を比べて出力する／読めないファイルは名前入りで失敗する", () => {
  const dir = mkdtempSync(join(tmpdir(), "breakage-"));
  try {
    const a = join(dir, "inject.json");
    writeFileSync(a, JSON.stringify(inject(sig(0), sig(200))));
    const ok = spawnSync(process.execPath, [SCRIPT, "breakage", a], { encoding: "utf8" });
    assert.equal(ok.status, 0);
    assert.match(ok.stdout, /崩れ候補: あり（overflowX）/);

    const bad = spawnSync(process.execPath, [SCRIPT, "breakage", join(dir, "none.json")], { encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /none\.json/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
