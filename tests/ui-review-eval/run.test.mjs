import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runEval, buildPrompt, TMP_DIR } from "./lib/run.mjs";
import { parseArgs } from "./run.mjs";
import { scoreLabel } from "./lib/score.mjs";

const REPORT = readFileSync(new URL("./testdata/report-ai.md", import.meta.url), "utf8");

function env() {
  const root = mkdtempSync(join(tmpdir(), "run-"));
  mkdirSync(join(root, "plugins/de-ai-ui/agents"), { recursive: true });
  mkdirSync(join(root, "plugins/de-ai-ui/skills/ui-review"), { recursive: true });
  writeFileSync(join(root, "plugins/de-ai-ui/agents/ui-reviewer.md"), "a");
  writeFileSync(join(root, "plugins/de-ai-ui/skills/ui-review/anti-patterns.md"), "b");
  mkdirSync(join(root, "plugins/de-ai-ui/skills/ui-review/reviewer"), { recursive: true });
  writeFileSync(join(root, "plugins/de-ai-ui/skills/ui-review/reviewer/review.md"), "c");
  writeFileSync(join(root, "plugins/de-ai-ui/skills/ui-review/spec-requirements.md"), "d");
  return { root, resultsDir: join(root, "results") };
}
const fakeServer = () => ({ url: "http://localhost:1/", stop() { this.stopped = true; } });

test("2回目の失敗を記録して3回目を続ける。レポートは run-<n>.md、失敗は run-<n>.error.txt", async () => {
  const { root, resultsDir } = env();
  const calls = [];
  const servers = [];
  const deps = {
    startServer: async () => { const s = fakeServer(); servers.push(s); return s; },
    spawnClaude: async (o) => { calls.push(o); return calls.length === 2 ? { ok: false, error: "budget exceeded\nmore" } : { ok: true, text: REPORT, costUsd: 0.5 }; },
    now: () => new Date("2026-12-06T00:00:00Z"),
  };
  const logs = [];
  const { meta } = await runEval({ label: "t", runs: 3, model: "m1", only: ["sample-app"], resultsDir, root, deps, log: (m) => logs.push(m) });
  const dir = join(resultsDir, "t", "sample-app");
  assert.deepEqual(readdirSync(dir).sort(), ["run-1.md", "run-2.error.txt", "run-3.md"]);
  assert.match(readFileSync(join(dir, "run-2.error.txt"), "utf8"), /budget exceeded/);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].model, "m1");
  assert.equal(servers[0].stopped, true);
  assert.deepEqual(meta.fixtures["sample-app"].map((r) => r.ok), [true, false, true]);
  const saved = JSON.parse(readFileSync(join(resultsDir, "t", "meta.json"), "utf8"));
  assert.equal(saved.model, "m1");
  assert.equal(saved.runs, 3);
  assert.equal(saved.startedAt, "2026-12-06T00:00:00.000Z");
  for (const f of ["agents/ui-reviewer.md", "skills/ui-review/anti-patterns.md", "skills/ui-review/reviewer/review.md", "skills/ui-review/spec-requirements.md"]) {
    assert.match(saved.hashes[`plugins/de-ai-ui/${f}`], /^[0-9a-f]{64}$/, f);
  }
  // 集計につながる: 失敗の回は回数に含めない
  const s = scoreLabel("t", { resultsDir, only: ["sample-app"] });
  assert.equal(s.fixtures["sample-app"].runsOk, 2);
  assert.equal(s.fixtures["sample-app"].runsTotal, 3);
});

test("プロンプトに、プレビュー撮影の省略と答えを読まない指示、URL・画面名が入る", () => {
  const p = buildPrompt({ key: { screen: "home", files: ["a.html"] }, url: "http://localhost:5173/", pluginRoot: "C:/r/plugins/de-ai-ui" });
  assert.match(p, /mode: review/);
  assert.match(p, /home \(http:\/\/localhost:5173\/\)/);
  assert.match(p, /手順9.*省略/);
  assert.ok(p.includes("C:/r/plugins/de-ai-ui"));
  assert.match(p, /README\.md.*answer-key\.json/);
});

test("プロンプトで、calibration/ の主なファイル以外（生成の記録・群の対応）を読ませない", () => {
  const p = buildPrompt({ key: { screen: "pricing-2", files: ["calibration/screens/pricing-2/index.html"] }, url: "http://localhost:5173/", pluginRoot: "C:/r/plugins/de-ai-ui" });
  assert.match(p, /calibration\/ 以下は、上の「主なファイル」に書いたもの以外を読まない/);
  assert.ok(p.includes("主なファイル: calibration/screens/pricing-2/index.html"));
});

test("既存のラベルは上書きせず止まる", async () => {
  const { root, resultsDir } = env();
  mkdirSync(join(resultsDir, "t"), { recursive: true });
  await assert.rejects(runEval({ label: "t", resultsDir, root, deps: {} }), /既にある/);
});

test(".ui-review-tmp/ に中身があれば --clean-tmp なしで止まり、あれば各回の前に空にする", async () => {
  const { root, resultsDir } = env();
  mkdirSync(join(root, TMP_DIR), { recursive: true });
  writeFileSync(join(root, TMP_DIR, "x.png"), "x");
  const deps = { startServer: async () => fakeServer(), spawnClaude: async () => ({ ok: true, text: REPORT }) };
  await assert.rejects(runEval({ label: "t", only: ["sample-app"], resultsDir, root, deps }), /--clean-tmp/);
  assert.equal(existsSync(join(root, TMP_DIR, "x.png")), true);
  await runEval({ label: "t2", runs: 1, only: ["sample-app"], cleanTmp: true, resultsDir, root, deps, log() {} });
  assert.equal(existsSync(join(root, TMP_DIR, "x.png")), false);
});

test("サーバーを起動できない見本は、全回を失敗として記録して次の見本へ進む", async () => {
  const { root, resultsDir } = env();
  const deps = {
    startServer: async (k) => { if (k.screen === "home") throw new Error("port"); return fakeServer(); },
    spawnClaude: async () => ({ ok: true, text: REPORT }),
  };
  await runEval({ label: "t", runs: 2, resultsDir, root, deps, log() {} });
  assert.deepEqual(readdirSync(join(resultsDir, "t", "sample-app")).sort(), ["run-1.error.txt", "run-2.error.txt"]);
  assert.deepEqual(readdirSync(join(resultsDir, "t", "careful-app")).sort(), ["run-1.md", "run-2.md"]);
});

test("引数: --label 必須、--fixture は繰り返せる", () => {
  assert.throws(() => parseArgs([]), /使い方/);
  assert.throws(() => parseArgs(["--label", "a", "--bogus"]), /知らない引数/);
  const o = parseArgs(["--label", "a", "--runs", "5", "--model", "m", "--fixture", "x", "--fixture", "y", "--max-budget-usd", "2", "--clean-tmp"]);
  assert.deepEqual(o, { label: "a", runs: 5, model: "m", only: ["x", "y"], maxBudgetUsd: 2, cleanTmp: true });
});
