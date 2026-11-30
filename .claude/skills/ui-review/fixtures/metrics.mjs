#!/usr/bin/env node
// /ui-review の計測結果（measure.js の出力）をまとめ、Before/After の差分表を出す。
// Node.js の標準モジュールだけで動く。
//
//   node metrics.mjs merge <before|after> <dir>
//     <dir>/<prefix>-metrics-<ビューポート名>.json を集めて <dir>/<prefix>-metrics.json に書く。
//   node metrics.mjs diff <before.json> <after.json>
//     指標ごと・ビューポートごとの Before / After / 増減 を Markdown で標準出力に出す。

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// ---- 読み込み（MCP の保存形式の揺れに寛容に） ----

export function parseLenient(text) {
  const tryParse = (s) => {
    let v = JSON.parse(s);
    if (typeof v === "string") v = JSON.parse(v);
    return v;
  };
  try {
    const v = tryParse(text);
    if (v && typeof v === "object") return v;
  } catch {
    // 下で取り出しを試す
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("JSON オブジェクトが見つからない");
  const v = tryParse(text.slice(start, end + 1));
  if (!v || typeof v !== "object") throw new Error("JSON オブジェクトではない");
  return v;
}

// ---- merge ----

export function merge(dir, prefix) {
  if (prefix !== "before" && prefix !== "after") {
    throw new Error(`prefix は before か after: ${prefix}`);
  }
  const pattern = new RegExp(`^${prefix}-metrics-(.+)\\.json$`);
  const files = readdirSync(dir)
    .filter((f) => pattern.test(f))
    .sort();
  if (files.length === 0) throw new Error(`${dir} に ${prefix}-metrics-*.json が無い`);

  const viewports = {};
  const versions = new Set();
  const errors = [];
  for (const f of files) {
    const name = pattern.exec(f)[1];
    try {
      const data = parseLenient(readFileSync(join(dir, f), "utf8"));
      if (!data.meta || !data.elements) throw new Error("measure.js の出力の形ではない");
      viewports[name] = data;
      versions.add(String(data.meta.version));
    } catch (e) {
      errors.push(`${f}: ${e.message}`);
    }
  }
  if (errors.length) throw new Error("読めないファイルがある:\n  " + errors.join("\n  "));

  return {
    kind: prefix,
    versions: Array.from(versions).sort(),
    viewports, // files を名前順に読んだので、キーも名前順
  };
}

// ---- diff ----

const firstViewCount = (vp) =>
  vp.firstView && Array.isArray(vp.firstView.items)
    ? vp.firstView.items.filter((i) => i.inFirstView).length
    : undefined;

// [表示名, 取り出し方]。キー名は measure.js の出力に合わせる。
export const INDICATORS = [
  ["elements.count", "elements.count"],
  ["borderRadius.any.count", "borderRadius.any.count"],
  ["borderRadius.ge8.count", "borderRadius.ge8.count"],
  ["borderRadius.ge8.areaRatio", "borderRadius.ge8.areaRatio"],
  ["borderRadius.distribution.kinds", "borderRadius.distribution.kinds"],
  ["boxShadow.count", "boxShadow.count"],
  ["boxShadow.areaRatio", "boxShadow.areaRatio"],
  ["gradient.count", "gradient.count"],
  ["gradient.areaRatio", "gradient.areaRatio"],
  ["backdropFilter.count", "backdropFilter.count"],
  ["spacing.padding.kinds", "spacing.padding.kinds"],
  ["spacing.margin.kinds", "spacing.margin.kinds"],
  ["spacing.gap.kinds", "spacing.gap.kinds"],
  ["textAlignCenter.center.count", "textAlignCenter.center.count"],
  ["textAlignCenter.center.areaRatio", "textAlignCenter.center.areaRatio"],
  ["typography.fontSize.kinds", "typography.fontSize.kinds"],
  ["typography.fontWeight.kinds", "typography.fontWeight.kinds"],
  ["icons.svg.count", "icons.svg.count"],
  ["icons.emoji.chars", "icons.emoji.chars"],
  ["firstView（見える範囲の見出し・ランドマーク数）", firstViewCount],
  ["contrast.failing.count", "contrast.failing.count"],
  ["contrast.failing.areaRatio", "contrast.failing.areaRatio"],
  ["contrast.minRatio", "contrast.minRatio"],
  ["contrast.undetermined.count", "contrast.undetermined.count"],
];

const pick = (obj, getter) => {
  if (!obj) return undefined;
  if (typeof getter === "function") return getter(obj);
  let cur = obj;
  for (const k of getter.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  return typeof cur === "number" ? cur : undefined;
};

const fmt = (v) => (v === undefined || v === null ? "—" : String(v));
const fmtDelta = (b, a) => {
  if (typeof b !== "number" || typeof a !== "number") return "—";
  const d = Math.round((a - b) * 1000) / 1000;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : String(d);
};

export function diff(before, after) {
  const lines = [];
  const bv = (before && before.viewports) || {};
  const av = (after && after.viewports) || {};

  const versionsOf = (v) =>
    new Set(Object.values(v).map((x) => String(x.meta && x.meta.version)));
  const allVersions = new Set([...versionsOf(bv), ...versionsOf(av)]);
  if (allVersions.size > 1) {
    lines.push(
      `> 警告: measure.js のバージョンが揃っていない（${Array.from(allVersions).sort().join(", ")}）。数え方が違うため、差分は参考値として扱う。`,
      ""
    );
  }

  const names = Array.from(new Set([...Object.keys(bv), ...Object.keys(av)])).sort();
  for (const name of names) {
    const b = bv[name];
    const a = av[name];
    lines.push(`### ${name}`, "");
    if (!b) lines.push("（Before にこのビューポートの計測値が無い）", "");
    if (!a) lines.push("（After にこのビューポートの計測値が無い）", "");
    lines.push("| 指標 | Before | After | 増減 |", "| --- | ---: | ---: | ---: |");
    for (const [label, getter] of INDICATORS) {
      const x = pick(b, getter);
      const y = pick(a, getter);
      lines.push(`| ${label} | ${fmt(x)} | ${fmt(y)} | ${fmtDelta(x, y)} |`);
    }
    lines.push("");

    const failing =
      a && a.contrast && Array.isArray(a.contrast.worst)
        ? a.contrast.worst.filter((w) => w.ratio < w.threshold)
        : [];
    if (failing.length) {
      lines.push("After でコントラストが基準未満の要素:", "");
      for (const w of failing) {
        lines.push(
          `- \`${w.selector}\` — ${w.ratio}（基準 ${w.threshold}、${w.fontSize}px / ${w.fontWeight}、文字 ${w.color} / 背景 ${w.background}）`
        );
      }
      lines.push("");
    }
  }
  return lines.join("\n");
}

// ---- CLI ----

function main(argv) {
  const [cmd, ...args] = argv;
  if (cmd === "merge" && args.length === 2) {
    const [prefix, dir] = args;
    const merged = merge(dir, prefix);
    const out = join(dir, `${prefix}-metrics.json`);
    writeFileSync(out, JSON.stringify(merged, null, 2) + "\n", "utf8");
    process.stdout.write(`${out} に ${Object.keys(merged.viewports).join(", ")} をまとめた\n`);
    return;
  }
  if (cmd === "diff" && args.length === 2) {
    const before = parseLenient(readFileSync(args[0], "utf8"));
    const after = parseLenient(readFileSync(args[1], "utf8"));
    process.stdout.write(diff(before, after) + "\n");
    return;
  }
  process.stderr.write(
    "使い方:\n  node metrics.mjs merge <before|after> <dir>\n  node metrics.mjs diff <before.json> <after.json>\n"
  );
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`エラー: ${e.message}\n`);
    process.exitCode = 1;
  }
}
