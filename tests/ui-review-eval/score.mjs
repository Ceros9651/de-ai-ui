// 評価の集計。保存したレポートと正解リストだけを読む（LLM は使わない）
//   node tests/ui-review-eval/score.mjs score <ラベル> [--fixture <名前>]...
//   node tests/ui-review-eval/score.mjs compare <ラベルA> <ラベルB>
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { scoreLabel, formatSummary, compareSummaries, RESULTS_DIR } from "./lib/score.mjs";

const USAGE = "使い方: score.mjs score <ラベル> [--fixture <名前>]... [--results-dir <dir>] [--json]\n        score.mjs compare <ラベルA> <ラベルB> [--results-dir <dir>]";

function parseArgs(argv) {
  const pos = [], fixture = [];
  let resultsDir = RESULTS_DIR, json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--fixture") fixture.push(argv[++i]);
    else if (a === "--results-dir") resultsDir = argv[++i];
    else if (a === "--json") json = true;
    else pos.push(a);
  }
  return { pos, fixture, resultsDir, json };
}

export function main(argv, io = { log: console.log, error: console.error }) {
  const { pos, fixture, resultsDir, json } = parseArgs(argv);
  const [cmd, ...rest] = pos;
  try {
    if (cmd === "score" && rest.length === 1) {
      const s = scoreLabel(rest[0], { resultsDir, only: fixture });
      io.log(json ? JSON.stringify(s, null, 2) : formatSummary(s));
      return 0;
    }
    if (cmd === "compare" && rest.length === 2) {
      // 比較は、各ラベルの結果から再集計する（summary.json が古くても現在の正解リストで揃う）
      const [a, b] = rest.map((l) => scoreLabel(l, { resultsDir, write: false }));
      const { text } = compareSummaries(a, b);
      io.log(text);
      return 0;
    }
    io.error(USAGE);
    return 2;
  } catch (e) {
    io.error(e.message);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
