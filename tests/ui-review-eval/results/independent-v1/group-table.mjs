// PBI-27 の独立した見本の結果を、群ごとの表にする（読むだけ。LLM は使わない）。
//   node tests/ui-review-eval/results/independent-v1/group-table.mjs
// 照合は score.mjs と同じ lib/ を使い、群の値は群の中の全項目を合わせて数える。
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadKeys, ROOT, CATEGORIES } from "../../lib/answer-key.mjs";
import { parseReport } from "../../lib/parse-report.mjs";
import { matchReport } from "../../lib/match.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = 3;

const screens = JSON.parse(readFileSync(join(ROOT, "calibration", "screens.json"), "utf8")).screens
  .filter((s) => s.file?.startsWith("screens/"))
  .map((s) => ({ fixture: s.file.split("/")[1], source: s.id, group: s.group === "ai" ? "AI" : "良い画面" }));
const keys = new Map(loadKeys({ only: screens.map((s) => s.fixture) }).map((k) => [k.name, k.key]));

const data = screens.map((s) => {
  const key = keys.get(s.fixture);
  const runs = [];
  for (let n = 1; n <= RUNS; n++) {
    const p = join(here, s.fixture, `run-${n}.md`);
    if (!existsSync(p)) throw new Error(`${p} が無い`);
    const parsed = parseReport(readFileSync(p, "utf8"));
    if (!parsed.ok) throw new Error(`${p}: パース失敗 ${parsed.reason}`);
    const match = matchReport(parsed, key);
    // 参考: 当たった指摘 F のカテゴリが、項目のカテゴリで始まるものだけを数える
    const items = [...key.expected, ...key.traps];
    const sameCategory = new Set(parsed.findings.flatMap((f) => match.blocks[f.id].filter((id) => String(f.category).startsWith(items.find((i) => i.id === id).category))));
    runs.push({ match, sameCategory, findings: parsed.findings.length });
  }
  return { ...s, key, runs };
});

const GROUPS = {
  AI: (s) => s.group === "AI",
  "うち Sonnet 生成": (s) => s.source.startsWith("claude-"),
  "うち Haiku 生成": (s) => s.source.startsWith("haiku-"),
  良い画面: (s) => s.group === "良い画面",
};

const pct = (v) => `${Math.round(v * 100)}%`;
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const spread = (a) => (a.length ? `${pct(mean(a))}（${pct(Math.min(...a))}〜${pct(Math.max(...a))}）` : "—");

// kind: "expected" | "traps"。項目ごとの当たった回（指摘 F）と、落とした指摘 D にだけ出た回
function itemsOf(list, kind, category) {
  return list.flatMap((s) =>
    s.key[kind]
      .filter((it) => !category || it.category === category)
      .map((it) => ({
        fixture: s.fixture,
        id: it.id,
        hits: s.runs.map((r) => (r.match.hitsF.includes(it.id) ? 1 : 0)),
        strict: s.runs.map((r) => (r.sameCategory.has(it.id) ? 1 : 0)),
        dropped: s.runs.map((r) => (r.match.hitsD.includes(it.id) ? 1 : 0)),
      }))
  );
}
const rates = (items) => (items.length ? Array.from({ length: RUNS }, (_, r) => mean(items.map((i) => i.hits[r]))) : []);
const total = (a) => a.reduce((x, y) => x + y, 0);
const stability = (items) => {
  const once = items.filter((i) => total(i.hits) > 0);
  if (!once.length) return "—";
  const all = once.filter((i) => total(i.hits) === RUNS).length;
  return `${pct(all / once.length)}（${all}/${once.length}）`;
};

const out = [];
out.push("## 群ごと・カテゴリ別（3 回の平均（最小〜最大））", "");
for (const [name, pick] of Object.entries(GROUPS)) {
  const list = data.filter(pick);
  out.push(`### ${name}（${list.length} 画面）`, "");
  out.push("| カテゴリ | expected | 再現率 | 再現のぶれ | 罠 | 誤検出率 | 誤検出のぶれ |", "| --- | --- | --- | --- | --- | --- | --- |");
  for (const c of [...CATEGORIES, null]) {
    const e = itemsOf(list, "expected", c);
    const t = itemsOf(list, "traps", c);
    if (!e.length && !t.length) continue;
    out.push(`| ${c ?? "**全体**"} | ${e.length} | ${spread(rates(e))} | ${stability(e)} | ${t.length} | ${spread(rates(t))} | ${stability(t)} |`);
  }
  out.push("");
}

out.push("「ぶれ」は、1 回以上当たった項目のうち 3 回とも当たった項目の割合（高いほど安定）。", "");

out.push("## 参考: 指摘のカテゴリも項目と同じ当たりだけを数えた場合", "", "照合の公式の定義（行の重なり）ではない。別の理由の指摘が同じ行に重なった当たりを除いた目安で、レポートのカテゴリの付け方が揺れるので、正しい当たりを落とすこともある。", "", "| 群 | 再現率（公式 → 参考） | 誤検出率（公式 → 参考） |", "| --- | --- | --- |");
for (const [name, pick] of Object.entries(GROUPS)) {
  const list = data.filter(pick);
  const strict = (items) => rates(items.map((i) => ({ ...i, hits: i.strict })));
  const e = itemsOf(list, "expected");
  const t = itemsOf(list, "traps");
  out.push(`| ${name} | ${spread(rates(e))} → ${spread(strict(e))} | ${spread(rates(t))} → ${spread(strict(t))} |`);
}
out.push("");

out.push("## 当たった回数の分布（指摘 F に出た回数ごとの項目数）", "", "| 群 | 種類 | 0 回 | 1 回 | 2 回 | 3 回 | 0 回のうち D には出た |", "| --- | --- | --- | --- | --- | --- | --- |");
for (const name of ["AI", "良い画面"]) {
  for (const [kind, label] of [["expected", "expected"], ["traps", "罠"]]) {
    const items = itemsOf(data.filter(GROUPS[name]), kind);
    const dist = [0, 1, 2, 3].map((n) => items.filter((i) => total(i.hits) === n).length);
    const droppedOnly = items.filter((i) => total(i.hits) === 0 && total(i.dropped) > 0).length;
    out.push(`| ${name} | ${label} | ${dist.join(" | ")} | ${droppedOnly} |`);
  }
}

out.push("", "## 画面ごとの指摘 F の数（参考の値）", "", "| 見本 | 元 | 群 | run-1 | run-2 | run-3 | 平均 | うち未分類（平均） |", "| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const s of [...data].sort((a, b) => a.group.localeCompare(b.group) || a.source.localeCompare(b.source))) {
  const f = s.runs.map((r) => r.findings);
  out.push(`| ${s.fixture} | ${s.source} | ${s.group} | ${f.join(" | ")} | ${mean(f).toFixed(1)} | ${mean(s.runs.map((r) => r.match.unclassified.length)).toFixed(1)} |`);
}
out.push("", "| 群 | 画面あたりの F（平均） | うち未分類 |", "| --- | --- | --- |");
for (const [name, pick] of Object.entries(GROUPS)) {
  const list = data.filter(pick);
  out.push(`| ${name} | ${mean(list.flatMap((s) => s.runs.map((r) => r.findings))).toFixed(1)} | ${mean(list.flatMap((s) => s.runs.map((r) => r.match.unclassified.length))).toFixed(1)} |`);
}

out.push("", "## 項目ごとの回数", "", "| 群 | 見本 | ID | カテゴリ | 指摘 F | D のみ | 説明 |", "| --- | --- | --- | --- | --- | --- | --- |");
for (const s of [...data].sort((a, b) => a.fixture.localeCompare(b.fixture))) {
  for (const it of [...s.key.expected, ...s.key.traps]) {
    const f = s.runs.filter((r) => r.match.hitsF.includes(it.id)).length;
    const d = s.runs.filter((r) => r.match.hitsD.includes(it.id)).length;
    out.push(`| ${s.group} | ${s.fixture} | ${it.id} | ${it.category} | ${f}/3 | ${d}/3 | ${it.title.replaceAll("|", "\\|")} |`);
  }
}

console.log(out.join("\n"));
