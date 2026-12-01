// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { breakage } from "../../.claude/skills/ui-review/fixtures/metrics.mjs";

const SCRIPT = new URL("../../.claude/skills/ui-review/fixtures/metrics.mjs", import.meta.url).pathname.replace(
  /^\/([A-Za-z]:)/,
  "$1"
);

const sig = (overflowX = 0, clippedText = 0, overlappingText = 0) => ({ overflowX, clippedText, overlappingText });
const inject = (before, after, version = "1") => ({ meta: { version }, before, after });
const metrics = (failing) => ({ contrast: { failing: { count: failing } } });

const last = (md) => md.trim().split("\n").pop();

test("すべて同値なら崩れ候補なし", () => {
  const out = breakage(inject(sig(0, 1, 2), sig(0, 1, 2)), metrics(1), metrics(1));
  assert.equal(last(out), "崩れ候補: なし");
});

test("overflowX が 1px を超えて増えたら あり", () => {
  const out = breakage(inject(sig(0), sig(300)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: あり（overflowX）");
});

test("overflowX が 1px 以下の増加なら なし", () => {
  const out = breakage(inject(sig(0), sig(1)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: なし");
});

test("もともとはみ出している画面で悪化しなければ なし", () => {
  const out = breakage(inject(sig(40), sig(40)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: なし");
});

test("clippedText が増えたら あり", () => {
  const out = breakage(inject(sig(0, 0), sig(0, 2)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: あり（clippedText）");
});

test("overlappingText が増えたら あり", () => {
  const out = breakage(inject(sig(0, 0, 0), sig(0, 0, 3)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: あり（overlappingText）");
});

test("コントラスト基準未満が増えたら あり", () => {
  const out = breakage(inject(sig(), sig()), metrics(3), metrics(1));
  assert.equal(last(out), "崩れ候補: あり（contrast.failing.count）");
});

test("複数の信号をまとめて挙げる", () => {
  const out = breakage(inject(sig(0, 0, 0), sig(100, 1, 0)), metrics(0), metrics(0));
  assert.equal(last(out), "崩れ候補: あり（overflowX, clippedText）");
});

test("注入スクリプトのバージョンが違うとエラー", () => {
  assert.throws(() => breakage(inject(sig(), sig(), "2"), metrics(0), metrics(0)), /バージョン/);
});

test("measure.js の出力の形でなければエラー", () => {
  assert.throws(() => breakage(inject(sig(), sig()), {}, metrics(0)), /metrics/);
});

test("CLI: 引数なしは usage を出して終了コード2", () => {
  const r = spawnSync(process.execPath, [SCRIPT, "breakage"], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /breakage/);
});

test("CLI: 3つの JSON を比べて出力する／読めないファイルは名前入りで失敗する", () => {
  const dir = mkdtempSync(join(tmpdir(), "breakage-"));
  try {
    const a = join(dir, "inject.json");
    const b = join(dir, "metrics.json");
    const c = join(dir, "baseline.json");
    writeFileSync(a, JSON.stringify(inject(sig(0), sig(200))));
    writeFileSync(b, JSON.stringify(metrics(0)));
    writeFileSync(c, JSON.stringify(metrics(0)));
    const ok = spawnSync(process.execPath, [SCRIPT, "breakage", a, b, c], { encoding: "utf8" });
    assert.equal(ok.status, 0);
    assert.match(ok.stdout, /崩れ候補: あり（overflowX）/);

    const bad = spawnSync(process.execPath, [SCRIPT, "breakage", a, join(dir, "none.json"), c], {
      encoding: "utf8",
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /none\.json/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
