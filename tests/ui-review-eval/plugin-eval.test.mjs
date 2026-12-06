import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { loadKeys, ROOT } from "./lib/answer-key.mjs";
import { assemble, evalArgs, gradersFor, fixtureScript, PLUGIN_SRC } from "./plugin-eval/assemble.mjs";

const gitStatus = () => execFileSync("git", ["status", "--porcelain", "--", "plugins"], { cwd: ROOT, encoding: "utf8" });

test("assemble: 見本ごとのケースと grader を一時コピーに作り、配布するプラグインには何も書かない", () => {
  const before = gitStatus();
  // PBI-27 の見本が増えても、このテストは元の2見本だけで確かめる
  const keys = loadKeys({ only: ["sample-app", "careful-app"] });
  const out = mkdtempSync(join(tmpdir(), "pe-"));
  const urls = { "sample-app": "http://localhost:1/", "careful-app": "http://localhost:2/" };
  const { pluginDir, evalsDir, cases } = assemble({ keys, urls, outDir: out });
  assert.deepEqual(cases, ["careful-app", "sample-app"]);
  assert.equal(existsSync(join(pluginDir, ".claude-plugin", "plugin.json")), true);
  assert.equal(existsSync(join(PLUGIN_SRC, "evals")), false);
  assert.equal(gitStatus(), before);
  assert.deepEqual(readdirSync(join(evalsDir, "sample-app", "graders")).sort(), ["expected-and-traps.md", "skeleton-dropped.md", "skeleton-findings.md"]);
  const prompt = readFileSync(join(evalsDir, "sample-app", "prompt.md"), "utf8");
  assert.match(prompt, /de-ai-ui:ui-reviewer/);
  assert.match(readFileSync(join(evalsDir, "sample-app", "case.yaml"), "utf8"), /scaffold_script: fixture\.sh/);
  const sh = readFileSync(join(evalsDir, "sample-app", "fixture.sh"), "utf8");
  assert.match(sh, /tests\/ui-review-fixtures\/sample-app/);
  assert.match(sh, /rm -f .*README\.md .*answer-key\.json/); // 答えは渡さない
  assert.match(prompt, /screen: home \(http:\/\/localhost:1\/\)/);
});

test("grader は answer-key.json から生成され、正解リストと食い違わない", () => {
  const keys = Object.fromEntries(loadKeys().map((k) => [k.name, k.key]));
  const ai = gradersFor(keys["sample-app"])["expected-and-traps.md"];
  assert.match(ai, /type: llm/);
  assert.match(ai, /E1（グラデ・影）/);
  assert.match(ai, /E2（均一な余白と中央寄せ）/);
  assert.doesNotMatch(ai, /\(b\)/); // 罠が無い見本には (b) を書かない
  const careful = gradersFor(keys["careful-app"])["expected-and-traps.md"];
  for (const t of keys["careful-app"].traps) assert.ok(careful.includes(`${t.id}（${t.category}）`), t.id);
  assert.doesNotMatch(careful, /\(a\)/);
  assert.match(gradersFor(keys["careful-app"])["skeleton-findings.md"], /type: regex/);
});

test("evalArgs: CI 用の引数（trust・publish しない・baseline なし・実サーバー・費用の上限）", () => {
  const a = evalArgs({ pluginDir: "/p", runs: 2, maxCostUsd: 5, model: "m", jsonPath: "/o.json", threshold: 0.8 });
  assert.deepEqual(a.slice(0, 4), ["plugin", "eval", "/p", "--trust-plugin"]);
  for (const f of ["--scaffold", "--no-publish", "--ablation", "none", "--mocks", "off", "mcp__plugin_de-ai-ui_playwright__*"]) assert.ok(a.includes(f), f);
  assert.equal(a[a.indexOf("--max-cost-usd") + 1], "5");
  assert.equal(a[a.indexOf("--runs") + 1], "2");
  assert.equal(a[a.indexOf("--threshold") + 1], "0.8");
  assert.ok(!evalArgs({ pluginDir: "/p" }).includes("--max-cost-usd"));
});
