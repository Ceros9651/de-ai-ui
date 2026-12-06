// claude plugin eval の合否ゲート（補助）。見本ごとにサーバーを起動し、プラグインの一時コピーに evals/ を足して実行する。
//   node tests/ui-review-eval/plugin-eval/run.mjs [--fixture <見本>]... [--runs 1] [--max-cost-usd <額>] [--model <m>] [--threshold 0.8] [--out <dir>] [--validate-only]
// Linux（CI）で動かす。ネイティブ Windows は Bash を許可した実行が拒否される。--validate-only は組み立てと claude plugin validate だけ行う。
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadKeys } from "../lib/answer-key.mjs";
import { startServer } from "../lib/run.mjs";
import { assemble, evalArgs } from "./assemble.mjs";

function parse(argv) {
  const o = { only: [], runs: 1, maxCostUsd: null, model: null, threshold: null, out: null, validateOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--fixture") o.only.push(argv[++i]);
    else if (a === "--runs") o.runs = Number(argv[++i]);
    else if (a === "--max-cost-usd") o.maxCostUsd = Number(argv[++i]);
    else if (a === "--model") o.model = argv[++i];
    else if (a === "--threshold") o.threshold = Number(argv[++i]);
    else if (a === "--out") o.out = argv[++i];
    else if (a === "--validate-only") o.validateOnly = true;
    else throw new Error(`知らない引数: ${a}`);
  }
  return o;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const servers = [];
  try {
    const o = parse(process.argv.slice(2));
    const keys = loadKeys({ only: o.only });
    const outDir = o.out ? resolve(o.out) : mkdtempSync(join(tmpdir(), "ui-review-plugin-eval-"));
    mkdirSync(outDir, { recursive: true });
    const urls = {};
    for (const k of keys) { const s = await startServer(k.key); servers.push(s); urls[k.name] = s.url; }
    const { pluginDir, cases } = assemble({ keys, urls, outDir });
    console.log(`組み立て: ${pluginDir}（ケース: ${cases.join(", ")}）`);
    const run = (args) => spawnSync("claude", args, { stdio: "inherit", shell: process.platform === "win32" }).status ?? 1;
    let status = run(["plugin", "validate", pluginDir]);
    if (status === 0 && !o.validateOnly) status = run(evalArgs({ pluginDir, runs: o.runs, maxCostUsd: o.maxCostUsd, model: o.model, threshold: o.threshold, jsonPath: join(outDir, "plugin-eval-result.json") }));
    process.exitCode = status;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally { for (const s of servers) s.stop(); }
}
