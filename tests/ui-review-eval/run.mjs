// 評価の実行: 見本ごとに ui-reviewer を N 回当て、レポートを results/<ラベル>/ に保存して集計する
//   node tests/ui-review-eval/run.mjs --label <名前> [--runs 3] [--model <モデル>] [--fixture <見本>]... [--max-budget-usd <額>] [--clean-tmp]
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { runEval } from "./lib/run.mjs";
import { scoreLabel, formatSummary } from "./lib/score.mjs";

const USAGE = "使い方: run.mjs --label <名前> [--runs <n>] [--model <モデル>] [--fixture <見本>]... [--max-budget-usd <額>] [--clean-tmp]";

export function parseArgs(argv) {
  const o = { label: null, runs: 3, model: null, only: [], maxBudgetUsd: null, cleanTmp: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--label") o.label = argv[++i];
    else if (a === "--runs") o.runs = Number(argv[++i]);
    else if (a === "--model") o.model = argv[++i];
    else if (a === "--fixture") o.only.push(argv[++i]);
    else if (a === "--max-budget-usd") o.maxBudgetUsd = Number(argv[++i]);
    else if (a === "--clean-tmp") o.cleanTmp = true;
    else throw new Error(`知らない引数: ${a}\n${USAGE}`);
  }
  if (!o.label) throw new Error(USAGE);
  return o;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const o = parseArgs(process.argv.slice(2));
    await runEval(o);
    console.log("\n" + formatSummary(scoreLabel(o.label)));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
