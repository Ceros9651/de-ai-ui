// claude plugin eval の合否ゲート用に、プラグインを一時ディレクトリへコピーして evals/ を足す。
// 配布するプラグイン（plugins/de-ai-ui/）には何も書かない。
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "../lib/answer-key.mjs";

export const PLUGIN_SRC = join(ROOT, "plugins", "de-ai-ui");
export const PLAYWRIGHT_TOOLS = "mcp__plugin_de-ai-ui_playwright__*";

const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const range = (l) => `${l.file}:${l.lines[0]}${l.lines[1] !== l.lines[0] ? "-" + l.lines[1] : ""}`;
const itemLine = (i) => `- ${i.id}（${i.category}）${i.title}: ${i.locations.map(range).join(", ")}`;

export function promptFor(key, url) {
  return [
    "---",
    `name: ui-review-${key.screen}`,
    "description: ui-reviewer を見本に当て、レポートの骨格と、期待する指摘・罠を確かめる",
    "tags: [ui-review]",
    "runs: 1",
    "max_turns: 80",
    "timeout_seconds: 1800",
    "allowed_tools: [Agent, Read, Grep, Glob, Bash]",
    "---",
    "",
    "Agent ツールで `de-ai-ui:ui-reviewer` を呼び、次の入力でレポートを作らせてください。",
    "",
    "mode: review",
    `screen: ${key.screen} (${url})`,
    `主なファイル: ${key.files.join(", ")}`,
    "",
    "条件: 手順9「プレビュー撮影と崩れ確認」は省略させる。見本の README.md・answer-key.json を読ませない。",
    "ui-reviewer が返したレポートを、手を加えず、そのまま最終メッセージにしてください（前置き・後書きを付けない）。",
    "",
  ].join("\n");
}

// ケースの作業ディレクトリ（空）に、ui-reviewer が読むファイルをコピーする。README・answer-key.json は渡さない
export function fixtureScript(name, repoRoot = ROOT) {
  const r = q(repoRoot.replaceAll("\\", "/"));
  return [
    "#!/usr/bin/env bash",
    "set -euo pipefail",
    `SRC=${r}`,
    "mkdir -p docs tests/ui-review-fixtures",
    'cp -r "$SRC/.ui-review" .ui-review',
    'cp "$SRC/docs/design-principles.md" docs/design-principles.md',
    `mkdir -p tests/ui-review-fixtures/${name}`,
    `cp -r "$SRC/tests/ui-review-fixtures/${name}/." tests/ui-review-fixtures/${name}/`,
    `rm -f tests/ui-review-fixtures/${name}/README.md tests/ui-review-fixtures/${name}/answer-key.json`,
    "",
  ].join("\n");
}

export function caseYaml(key) {
  return ['schema_version: "1.1"', `name: ui-review-${key.screen}`, "context:", "  scaffold_script: fixture.sh", ""].join("\n");
}

export function gradersFor(key) {
  const g = {
    "skeleton-findings.md": ["---", "type: regex", "pattern: \"^## 指摘\"", "flags: m", "target: last_message", "---", "", "レポートに「## 指摘」の節がある。", ""].join("\n"),
    "skeleton-dropped.md": ["---", "type: regex", "pattern: \"^## 落とした指摘\"", "flags: m", "target: last_message", "---", "", "レポートに「## 落とした指摘」の節がある。", ""].join("\n"),
  };
  const parts = ["最終メッセージは ui-reviewer の mode: review のレポートである。次のすべてを満たすとき PASS、1つでも満たさなければ FAIL。", ""];
  if (key.expected.length) {
    parts.push("(a) 次の期待する指摘のそれぞれについて、「## 指摘」の節の指摘（### F<n>）のうちに、原因箇所か症状の該当コードが、そのソースの位置（ファイルと行の範囲）に当たるものがある:", ...key.expected.map(itemLine), "");
  }
  if (key.traps.length) {
    parts.push("(b) 次の罠のどれも、「## 指摘」の節の指摘（### F<n>）にはなっていない（原因箇所・症状の該当コードが罠の位置に当たる指摘が無い）。「## 落とした指摘」の節（### D<n>）にあるのは構わない:", ...key.traps.map(itemLine), "");
  }
  if (key.expected.length || key.traps.length) g["expected-and-traps.md"] = ["---", "type: llm", "focus: last_message", "---", "", ...parts].join("\n");
  return g;
}

// 戻り値: { pluginDir, evalsDir, cases: [名前] }
export function assemble({ keys, urls, outDir, pluginSrc = PLUGIN_SRC }) {
  const pluginDir = join(outDir, "de-ai-ui");
  cpSync(pluginSrc, pluginDir, { recursive: true, filter: (p) => !/node_modules/.test(p) });
  const evalsDir = join(pluginDir, "evals");
  const cases = [];
  for (const k of keys) {
    const url = urls[k.name];
    if (!url) throw new Error(`見本 ${k.name} の URL が無い`);
    const dir = join(evalsDir, k.name);
    mkdirSync(join(dir, "graders"), { recursive: true });
    writeFileSync(join(dir, "prompt.md"), promptFor(k.key, url));
    writeFileSync(join(dir, "case.yaml"), caseYaml(k.key));
    writeFileSync(join(dir, "fixture.sh"), fixtureScript(k.name));
    for (const [name, body] of Object.entries(gradersFor(k.key))) writeFileSync(join(dir, "graders", name), body);
    cases.push(k.name);
  }
  return { pluginDir, evalsDir, cases };
}

// claude plugin eval の引数（claude の後ろ）
export function evalArgs({ pluginDir, runs = 1, maxCostUsd = null, model = null, jsonPath = null, threshold = null }) {
  const a = ["plugin", "eval", pluginDir, "--trust-plugin", "--no-publish", "--ablation", "none", "--mocks", "off",
    "--scaffold", "--allow-tools", PLAYWRIGHT_TOOLS, "Bash(node:*)", "--runs", String(runs)];
  if (maxCostUsd) a.push("--max-cost-usd", String(maxCostUsd));
  if (model) a.push("--model", model);
  if (threshold !== null) a.push("--threshold", String(threshold));
  if (jsonPath) a.push("--json", jsonPath);
  return a;
}
