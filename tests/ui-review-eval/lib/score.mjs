// results/<ラベル>/ を読んで集計し、summary.json の内容と表示用の文字列を作る
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { parseReport } from "./parse-report.mjs";
import { matchReport } from "./match.mjs";
import { aggregate, ALL } from "./metrics.mjs";
import { loadKeys, ROOT } from "./answer-key.mjs";

export const RESULTS_DIR = join(ROOT, "tests", "ui-review-eval", "results");

export function keyHash(key) {
  return createHash("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 12);
}

function readMeta(labelDir) {
  const p = join(labelDir, "meta.json");
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
}

// 見本ごとの回: run-<n>.md（レポート）と run-<n>.error.txt（失敗）から回の一覧を作る
function readRuns(fixtureDir, key) {
  const nums = new Set();
  for (const f of readdirSync(fixtureDir)) {
    const m = /^run-(\d+)\.(md|error\.txt)$/.exec(f);
    if (m) nums.add(Number(m[1]));
  }
  return [...nums].sort((a, b) => a - b).map((n) => {
    const md = join(fixtureDir, `run-${n}.md`);
    const err = join(fixtureDir, `run-${n}.error.txt`);
    if (!existsSync(md)) return { ok: false, reason: `実行の失敗: ${readFileSync(err, "utf8").trim().split("\n")[0]}` };
    const parsed = parseReport(readFileSync(md, "utf8"));
    if (!parsed.ok) return { ok: false, reason: `パース失敗: ${parsed.reason}` };
    return { ok: true, match: matchReport(parsed, key) };
  });
}

export function scoreLabel(label, { resultsDir = RESULTS_DIR, fixturesDir, root, only, write = true } = {}) {
  const labelDir = join(resultsDir, label);
  if (!existsSync(labelDir)) throw new Error(`ラベル ${label} の結果が無い（${labelDir}）`);
  const keys = loadKeys({ ...(fixturesDir ? { fixturesDir } : {}), ...(root ? { root } : {}), only });
  const meta = readMeta(labelDir);
  const fixtures = {};
  for (const k of keys) {
    const dir = join(labelDir, k.name);
    if (!existsSync(dir)) continue; // このラベルで実行していない見本
    fixtures[k.name] = { answerKeyHash: keyHash(k.key), ...aggregate(readRuns(dir, k.key), k.key) };
  }
  if (Object.keys(fixtures).length === 0) throw new Error(`ラベル ${label} に、対象の見本のレポートが無い`);
  const summary = {
    schemaVersion: 1,
    label,
    model: meta?.model ?? null,
    commit: meta?.commit ?? null,
    runs: meta?.runs ?? null,
    fixtures,
  };
  if (write && !only?.length) writeFileSync(join(labelDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
  return summary;
}

const pct = (v) => (v === null || v === undefined ? "—" : `${Math.round(v * 100)}%`);
const rng = (s) => (s === null ? "—" : s.min === s.max ? pct(s.mean) : `${pct(s.mean)} (${pct(s.min)}-${pct(s.max)})`);
const pad = (s, n) => { let w = 0; for (const c of s) w += /[　-鿿＀-￯]/.test(c) ? 2 : 1; return s + " ".repeat(Math.max(0, n - w)); };
const table = (rows) => {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => [...String(r[i])].reduce((w, c) => w + (/[　-鿿＀-￯]/.test(c) ? 2 : 1), 0))));
  return rows.map((r) => "  " + r.map((c, i) => pad(String(c), widths[i])).join("  ").trimEnd()).join("\n");
};

export function formatSummary(s) {
  const out = [`ラベル: ${s.label}${s.model ? `（モデル ${s.model}）` : ""}`];
  for (const [name, f] of Object.entries(s.fixtures)) {
    out.push("", `■ ${name}（成功 ${f.runsOk}/${f.runsTotal} 回）`);
    for (const x of f.failed) out.push(`  失敗: run-${x.run}: ${x.reason}`);
    const rows = [["カテゴリ", "再現率", "誤検出率", "expected", "罠"]];
    for (const [cat, c] of Object.entries(f.categories)) rows.push([cat, rng(c.recall), rng(c.fpRate), c.expected, c.traps]);
    out.push(table(rows));
    const hit = f.items.filter((i) => i.hits > 0 || i.droppedOnly > 0);
    out.push(`  ぶれ: 1回以上当たった ${f.stability.everHit} 項目のうち全回で当たったのは ${f.stability.everyRun}（${pct(f.stability.everyRunRate)}）`);
    if (hit.length) out.push(table([["項目", "種別", "カテゴリ", "指摘に出た回数", "落としたのみ"], ...hit.map((i) => [i.id, i.kind === "expected" ? "期待" : "罠", i.category, `${i.hits}/${i.runs}`, `${i.droppedOnly}/${i.runs}`])]));
    if (f.unclassified.length) {
      out.push(`  未分類の指摘（${f.unclassified.length} 件。率には入れていない。正解リストの範囲の取りこぼしなら locations を直す）:`);
      for (const u of f.unclassified) out.push(`    run-${u.run} ${u.id} [${u.category ?? "?"}] ${u.title} — ${u.locations.map((l) => `${l.file}:${l.lines[0]}${l.lines[1] !== l.lines[0] ? "-" + l.lines[1] : ""}`).join(", ") || "位置なし"}`);
    } else out.push("  未分類の指摘: なし");
  }
  return out.join("\n");
}

const signed = (a, b) => {
  if (a === null || b === null) return "—";
  const d = Math.round((b - a) * 100);
  return d > 0 ? `+${d}pt` : d === 0 ? "±0" : `${d}pt`;
};

export function compareSummaries(a, b) {
  const warnings = [];
  if (a.model !== b.model) warnings.push(`モデルが違う: ${a.label}=${a.model ?? "不明"} / ${b.label}=${b.model ?? "不明"}`);
  if (a.runs !== b.runs) warnings.push(`回数が違う: ${a.label}=${a.runs ?? "不明"} / ${b.label}=${b.runs ?? "不明"}`);
  const out = [];
  for (const name of Object.keys(a.fixtures)) {
    const fa = a.fixtures[name], fb = b.fixtures[name];
    if (!fb) { warnings.push(`見本 ${name} は ${b.label} に無い（比較しない）`); continue; }
    if (fa.answerKeyHash !== fb.answerKeyHash) warnings.push(`見本 ${name} の正解リストの内容が違う（${a.label}=${fa.answerKeyHash} / ${b.label}=${fb.answerKeyHash}）`);
    if (fa.runsOk !== fb.runsOk) warnings.push(`見本 ${name} の成功した回数が違う: ${a.label}=${fa.runsOk} / ${b.label}=${fb.runsOk}`);
    out.push("", `■ ${name}`);
    const rows = [["カテゴリ", `再現率 ${a.label}`, b.label, "差", `誤検出率 ${a.label}`, b.label, "差"]];
    for (const cat of Object.keys(fa.categories)) {
      const ca = fa.categories[cat], cb = fb.categories[cat];
      if (!cb) continue;
      rows.push([cat, pct(ca.recall?.mean ?? null), pct(cb.recall?.mean ?? null), signed(ca.recall?.mean ?? null, cb.recall?.mean ?? null),
        pct(ca.fpRate?.mean ?? null), pct(cb.fpRate?.mean ?? null), signed(ca.fpRate?.mean ?? null, cb.fpRate?.mean ?? null)]);
    }
    out.push(table(rows));
    out.push(`  ぶれ（全回で当たった割合）: ${pct(fa.stability.everyRunRate)} → ${pct(fb.stability.everyRunRate)}`);
  }
  for (const name of Object.keys(b.fixtures)) if (!a.fixtures[name]) warnings.push(`見本 ${name} は ${a.label} に無い（比較しない）`);
  const head = warnings.length ? ["警告:", ...warnings.map((w) => "  ! " + w), ""] : [];
  return { warnings, text: [...head, `${a.label} → ${b.label}`, ...out].join("\n") };
}

export { ALL };
