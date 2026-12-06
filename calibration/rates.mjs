#!/usr/bin/env node
// 較正用の固定の計測値から、閾値ごと・群ごとの発火率の表を出す（ネットワーク不要）。
//
//   node calibration/rates.mjs [--data <計測値のフォルダ>]
//
// <data>/<good|ai>/<画面id>-<mobile|desktop>.json を読み、metrics.mjs の THRESHOLDS で判定する。
// 判定の基準（良い群 > 50%、差 < 20 ポイント、どちらも発火しない）は calibration/README.md を参照。
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { THRESHOLDS, parseLenient } from "../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

const OVER = "超え";
const NEAR = "手前";
const NA = "対象外";
const VPS = ["mobile", "desktop"];
const GROUPS = ["good", "ai"];

// screens: [{ id, group, viewports: { mobile, desktop } }] → { rows, counts, versions }
export function computeRates(screens, thresholds = THRESHOLDS) {
  const rows = thresholds.map((t) => {
    const row = { id: t.id, category: t.category };
    for (const group of GROUPS) {
      const c = { n: 0, na: 0, mobile: 0, desktop: 0, both: 0, nearOrOver: 0 };
      for (const s of screens.filter((x) => x.group === group)) {
        const res = VPS.map((v) => t.evaluate(s.viewports[v] || {}).result);
        if (res.includes(NA)) {
          c.na++;
          continue;
        }
        c.n++;
        if (res[0] === OVER) c.mobile++;
        if (res[1] === OVER) c.desktop++;
        if (res[0] === OVER && res[1] === OVER) c.both++;
        if (res.some((r) => r === OVER || r === NEAR)) c.nearOrOver++;
      }
      row[group] = c;
    }
    row.diff = row.good.n && row.ai.n ? Math.round(pct(row.ai.both, row.ai.n) - pct(row.good.both, row.good.n)) : undefined;
    return row;
  });
  const counts = Object.fromEntries(GROUPS.map((g) => [g, screens.filter((s) => s.group === g).length]));
  const versions = new Set();
  for (const s of screens) for (const v of VPS) if (s.viewports[v]) versions.add(String((s.viewports[v].meta || {}).version));
  return { rows, counts, versions: Array.from(versions).sort() };
}

const pct = (k, n) => (k / n) * 100;
const rate = (k, c) => (c.n ? `${Math.round(pct(k, c.n))}% (${k}/${c.n})` : "—");
const signed = (d) => (d === undefined ? "—" : d > 0 ? `+${d}` : String(d));

export function formatRates({ rows, counts, versions }) {
  const lines = [];
  if (versions.length > 1) {
    lines.push(`> 警告: measure.js のバージョンが揃っていない（${versions.join(", ")}）。数え方が違うため、率は参考値として扱う。`, "");
  }
  const head = ["閾値", "カテゴリ"];
  for (const [label] of [["良い"], ["AI"]]) head.push(...["mobile", "desktop", "両方", "手前以上", "対象外"].map((h) => `${label} ${h}`));
  head.push("差");
  lines.push(`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`);
  for (const r of rows) {
    const cells = [r.id, r.category];
    for (const g of GROUPS) {
      const c = r[g];
      cells.push(rate(c.mobile, c), rate(c.desktop, c), rate(c.both, c), rate(c.nearOrOver, c), String(c.na));
    }
    cells.push(signed(r.diff));
    lines.push(`| ${cells.join(" | ")} |`);
  }
  const ids = (pred) => {
    const hit = rows.filter(pred).map((r) => r.id);
    return hit.length ? hit.join(", ") : "なし";
  };
  const measured = (r) => r.good.n > 0 && r.ai.n > 0;
  lines.push(
    "",
    `基準1（良い群の両方超え率が 50% を超える）: ${ids((r) => r.good.n > 0 && r.good.both / r.good.n > 0.5)}`,
    `基準2（AI 群との差が 20 ポイント未満）: ${ids((r) => measured(r) && r.diff < 20 && r.good.both + r.ai.both > 0)}`,
    `基準3（どちらの群でも発火しない）: ${ids((r) => measured(r) && r.good.both + r.ai.both === 0)}`,
    "",
    `画面数: 良い ${counts.good} / AI ${counts.ai}`
  );
  return lines.join("\n");
}

// <data>/<group>/<id>-<vp>.json を読んで screens にまとめる。
export function loadScreens(dataDir) {
  const screens = [];
  for (const group of GROUPS) {
    const dir = join(dataDir, group);
    if (!existsSync(dir)) continue;
    const byId = new Map();
    for (const f of readdirSync(dir).sort()) {
      const m = /^(.+)-(mobile|desktop)\.json$/.exec(f);
      if (!m) continue;
      if (!byId.has(m[1])) byId.set(m[1], { id: m[1], group, viewports: {} });
      byId.get(m[1]).viewports[m[2]] = parseLenient(readFileSync(join(dir, f), "utf8"));
    }
    screens.push(...byId.values());
  }
  if (screens.length === 0) throw new Error(`${dataDir} に計測値が無い`);
  return screens;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const i = process.argv.indexOf("--data");
  const dataDir = i > 0 ? resolve(process.argv[i + 1]) : fileURLToPath(new URL("./data", import.meta.url));
  try {
    console.log(formatRates(computeRates(loadScreens(dataDir))));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
