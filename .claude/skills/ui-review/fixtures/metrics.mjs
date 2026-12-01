#!/usr/bin/env node
// /ui-review の計測結果（measure.js の出力）をまとめ、Before/After の差分表を出す。
// Node.js の標準モジュールだけで動く。
//
//   node metrics.mjs merge <before|after> <dir>
//     <dir>/<prefix>-metrics-<ビューポート名>.json を集めて <dir>/<prefix>-metrics.json に書く。
//   node metrics.mjs diff <before.json> <after.json>
//     指標ごと・ビューポートごとの Before / After / 増減 を Markdown で標準出力に出す。
//   node metrics.mjs judge <before|after> <dir>
//     <dir>/<prefix>-metrics-*.json をメモリ上でまとめ、閾値ごと・ビューポートごとの判定を Markdown で出す。
//   node metrics.mjs judge <metrics.json>
//     merge 済みのファイルを同じように判定する。
//   node metrics.mjs breakage <inject.json> <metrics.json> <baseline.json>
//     inject-preview.js の出力、注入後に実行した measure.js の出力、注入前の before-metrics-<VP>.json を比べ、
//     崩れの信号ごとの表と「崩れ候補: あり／なし」の行を Markdown で出す。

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

// ---- judge（閾値の判定） ----
//
// 閾値の正はここ。anti-patterns.md の各カテゴリの閾値表に、同じ ID・条件・手前の文字列を書く
// （tests/ui-review-metrics/judge.test.mjs が一致を確かめる）。
// 判定: "超え" / "手前"（確信度 低の根拠）/ "—"（超えていない）/ "対象外"（判定に必要な値が無い）

const OVER = "超え";
const NEAR = "手前";
const NONE = "—";
const NA = "対象外";

const num = (obj, path) => {
  const v = pick(obj, path);
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
};
const r3 = (v) => Math.round(v * 1000) / 1000;
const sumOf = (dist, key) =>
  dist && dist.values && typeof dist.values === "object"
    ? Object.values(dist.values).reduce((s, x) => s + (typeof x[key] === "number" ? x[key] : 0), 0)
    : undefined;

// 部分条件: { result, value }。value は表に出す文字列。
// atLeast: value >= t で超え、near が true なら value >= 0.8t で手前。
const atLeast = (label, v, t, near = true) => {
  if (v === undefined) return { result: NA, value: `${label} ?` };
  const shown = `${label} ${r3(v)}`;
  if (v >= t) return { result: OVER, value: shown };
  if (near && v >= t * 0.8) return { result: NEAR, value: shown };
  return { result: NONE, value: shown };
};
// atMost: value <= t で超え、value === t + 1 で手前。
const atMost = (label, v, t) => {
  if (v === undefined) return { result: NA, value: `${label} ?` };
  const shown = `${label} ${v}`;
  if (v <= t) return { result: OVER, value: shown };
  if (v === t + 1) return { result: NEAR, value: shown };
  return { result: NONE, value: shown };
};
const notApplicable = (value) => ({ result: NA, value });

// かつ: 全部が超えなら超え、全部が超えか手前なら手前。どれかが対象外なら対象外。
const all = (...parts) => {
  const value = parts.map((p) => p.value).join(", ");
  if (parts.some((p) => p.result === NA)) return { result: NA, value };
  if (parts.every((p) => p.result === OVER)) return { result: OVER, value };
  if (parts.every((p) => p.result === OVER || p.result === NEAR)) return { result: NEAR, value };
  return { result: NONE, value };
};
// または: どれかが超えなら超え、どれかが手前なら手前。全部が対象外なら対象外。
const any = (...parts) => {
  const value = parts.map((p) => p.value).join(", ");
  if (parts.some((p) => p.result === OVER)) return { result: OVER, value };
  if (parts.some((p) => p.result === NEAR)) return { result: NEAR, value };
  if (parts.every((p) => p.result === NA)) return { result: NA, value };
  return { result: NONE, value };
};
// 0/1 の判定（手前なし）
const present = (label, v) => atLeast(label, v, 1, false);

export const THRESHOLDS = [
  {
    id: "R1",
    category: "角丸カード",
    condition: "`borderRadius.ge8.areaRatio >= 0.30`",
    near: "0.24 以上",
    evaluate: (vp) => atLeast("areaRatio", num(vp, "borderRadius.ge8.areaRatio"), 0.3),
  },
  {
    id: "R2",
    category: "角丸カード",
    condition: "`borderRadius.distribution.kinds <= 2` かつ `borderRadius.any.count >= 4`",
    near: "`kinds` が 3（`any.count >= 4` は満たす）",
    evaluate: (vp) =>
      all(
        atMost("kinds", num(vp, "borderRadius.distribution.kinds"), 2),
        atLeast("count", num(vp, "borderRadius.any.count"), 4, false)
      ),
  },
  {
    id: "I1",
    category: "飾りアイコン",
    condition: "`icons.emoji.chars >= 1`",
    near: "なし",
    evaluate: (vp) => present("chars", num(vp, "icons.emoji.chars")),
  },
  {
    id: "I2",
    category: "飾りアイコン",
    condition:
      "`icons.svg.count >= 10` かつ `icons.svg.count / textAlignCenter.textElements.count >= 0.20`",
    near: "割合が 0.16 以上（`count >= 10` は満たす）",
    evaluate: (vp) => {
      const svg = num(vp, "icons.svg.count");
      const text = num(vp, "textAlignCenter.textElements.count");
      const ratio = svg === undefined || !text ? undefined : svg / text;
      return all(atLeast("count", svg, 10, false), atLeast("割合", ratio, 0.2));
    },
  },
  {
    id: "G1",
    category: "グラデ・影",
    condition: "`gradient.count >= 1`",
    near: "なし",
    evaluate: (vp) => present("count", num(vp, "gradient.count")),
  },
  {
    id: "G2",
    category: "グラデ・影",
    condition: "`boxShadow.count >= 5` または `boxShadow.areaRatio >= 0.30`",
    near: "`count` が 4、または `areaRatio` が 0.24 以上",
    evaluate: (vp) =>
      any(
        atLeast("count", num(vp, "boxShadow.count"), 5),
        atLeast("areaRatio", num(vp, "boxShadow.areaRatio"), 0.3)
      ),
  },
  {
    id: "G3",
    category: "グラデ・影",
    condition: "`backdropFilter.count >= 1`",
    near: "なし",
    evaluate: (vp) => present("count", num(vp, "backdropFilter.count")),
  },
  {
    id: "G4",
    category: "グラデ・影",
    condition: "`contrast.failing.count >= 1`",
    near: "なし",
    evaluate: (vp) => present("count", num(vp, "contrast.failing.count")),
  },
  {
    id: "S1",
    category: "余白・中央寄せ",
    condition:
      "`spacing.padding.kinds <= 2`（`spacing.padding.values` の count の合計が 3 以上のとき）、または `spacing.gap.kinds <= 1`（`spacing.gap.values` の count の合計が 3 以上のとき）",
    near: "`kinds` が上限+1",
    evaluate: (vp) => {
      const part = (label, path, max) => {
        const d = vp && vp.spacing && vp.spacing[path];
        const used = sumOf(d, "count");
        if (used === undefined) return notApplicable(`${label} ?`);
        if (used < 3) return notApplicable(`${label} 使用 ${used}`);
        return atMost(`${label}.kinds`, num(d, "kinds"), max);
      };
      return any(part("padding", "padding", 2), part("gap", "gap", 1));
    },
  },
  {
    id: "S2",
    category: "余白・中央寄せ",
    condition: "`spacing.padding.values` の最大の `areaRatio` ÷ `areaRatio` の合計 `>= 0.60`",
    near: "0.48 以上",
    evaluate: (vp) => {
      const d = vp && vp.spacing && vp.spacing.padding;
      const total = sumOf(d, "areaRatio");
      if (!total) return notApplicable("集中 ?");
      const max = Math.max(...Object.values(d.values).map((x) => x.areaRatio || 0));
      return atLeast("集中", max / total, 0.6);
    },
  },
  {
    id: "S3",
    category: "余白・中央寄せ",
    condition:
      "`textAlignCenter.center.areaRatio / textAlignCenter.textElements.areaRatio >= 0.50`",
    near: "0.40 以上",
    evaluate: (vp) => {
      const c = num(vp, "textAlignCenter.center.areaRatio");
      const t = num(vp, "textAlignCenter.textElements.areaRatio");
      return atLeast("中央", c === undefined || !t ? undefined : c / t, 0.5);
    },
  },
  {
    id: "S4",
    category: "余白・中央寄せ",
    condition: "`typography.fontSize.kinds <= 3`（`textAlignCenter.textElements.count >= 1` のとき）",
    near: "`kinds` が 4",
    evaluate: (vp) => {
      const text = num(vp, "textAlignCenter.textElements.count");
      if (!text) return notApplicable("文字要素 0");
      return atMost("kinds", num(vp, "typography.fontSize.kinds"), 3);
    },
  },
  {
    id: "S5",
    category: "余白・中央寄せ",
    condition: "`firstView.items` に h1 / h2 があり、そのどれも `inFirstView` でない",
    near: "なし",
    evaluate: (vp) => {
      const items = vp && vp.firstView && Array.isArray(vp.firstView.items) ? vp.firstView.items : null;
      if (!items) return notApplicable("firstView ?");
      const hs = items.filter((i) => i.tag === "h1" || i.tag === "h2");
      if (hs.length === 0) return notApplicable("h1/h2 なし");
      const inView = hs.filter((i) => i.inFirstView).length;
      return { result: inView === 0 ? OVER : NONE, value: `h1/h2 ${hs.length} 件中 見える範囲 ${inView}` };
    },
  },
];

const versionWarning = (viewports) => {
  const versions = new Set(Object.values(viewports).map((x) => String(x.meta && x.meta.version)));
  return versions.size > 1
    ? `> 警告: measure.js のバージョンが揃っていない（${Array.from(versions).sort().join(", ")}）。数え方が違うため、判定は参考値として扱う。`
    : null;
};

// merge 済みの { viewports } を判定し、Markdown を返す。
export function judge(metrics) {
  const vps = (metrics && metrics.viewports) || {};
  const names = Object.keys(vps).sort();
  if (names.length === 0) throw new Error("ビューポートの計測値が無い");

  const lines = [];
  const warn = versionWarning(vps);
  if (warn) lines.push(warn, "");

  lines.push(
    `| 閾値 | カテゴリ | ${names.join(" | ")} |`,
    `| --- | --- | ${names.map(() => "---").join(" | ")} |`
  );
  const over = [];
  for (const t of THRESHOLDS) {
    const cells = [];
    const hit = [];
    for (const name of names) {
      const { result, value } = t.evaluate(vps[name]);
      cells.push(result === NA ? `${NA}（${value}）` : `${result}（${value}）`);
      if (result === OVER) hit.push(name);
    }
    lines.push(`| ${t.id} | ${t.category} | ${cells.join(" | ")} |`);
    if (hit.length) over.push(`${t.id}（${hit.join(", ")}）`);
  }
  lines.push("", `超えた閾値: ${over.length ? over.join(", ") : "なし"}`);
  return lines.join("\n");
}

// ---- breakage ----

// inject-preview.js の VERSION と揃える。
export const INJECT_VERSION = "1";

// 注入前後の配置の信号とコントラストを比べ、崩れ候補を Markdown で返す。
// inject: inject-preview.js の出力 / metrics: 注入後の measure.js の出力 / baseline: 注入前の measure.js の出力
export function breakage(inject, metrics, baseline) {
  if (!inject || !inject.meta || !inject.before || !inject.after) {
    throw new Error("inject-preview.js の出力の形ではない");
  }
  if (String(inject.meta.version) !== INJECT_VERSION) {
    throw new Error(
      `inject-preview.js のバージョンが合わない（${inject.meta.version}、期待 ${INJECT_VERSION}）`
    );
  }
  const failing = (m, label) => {
    const v = m && m.contrast && m.contrast.failing && m.contrast.failing.count;
    if (typeof v !== "number") throw new Error(`${label}: measure.js の出力の形ではない（contrast.failing.count が無い）`);
    return v;
  };
  const rows = [
    {
      name: "overflowX",
      before: inject.before.overflowX,
      after: inject.after.overflowX,
      hit: (b, a) => a > 1 && a > b,
    },
    {
      name: "clippedText",
      before: inject.before.clippedText,
      after: inject.after.clippedText,
      hit: (b, a) => a > b,
    },
    {
      name: "overlappingText",
      before: inject.before.overlappingText,
      after: inject.after.overlappingText,
      hit: (b, a) => a > b,
    },
    {
      name: "contrast.failing.count",
      before: failing(baseline, "baseline"),
      after: failing(metrics, "metrics"),
      hit: (b, a) => a > b,
    },
  ];
  for (const r of rows) {
    if (typeof r.before !== "number" || typeof r.after !== "number") {
      throw new Error(`${r.name} の値が数値ではない`);
    }
  }
  const lines = ["| 信号 | 注入前 | 注入後 | 判定 |", "| --- | --- | --- | --- |"];
  const hits = [];
  for (const r of rows) {
    const h = r.hit(r.before, r.after);
    if (h) hits.push(r.name);
    lines.push(`| ${r.name} | ${r.before} | ${r.after} | ${h ? "増" : "—"} |`);
  }
  lines.push("", `崩れ候補: ${hits.length ? `あり（${hits.join(", ")}）` : "なし"}`);
  return lines.join("\n");
}

const readJson = (path) => {
  try {
    return parseLenient(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(`${path}: ${e.message}`);
  }
};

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
  if (cmd === "judge" && args.length === 2) {
    // merge 前の一時ファイルをメモリ上でまとめて判定する（ファイルは書かない）
    const [prefix, dir] = args;
    process.stdout.write(judge(merge(dir, prefix)) + "\n");
    return;
  }
  if (cmd === "judge" && args.length === 1) {
    process.stdout.write(judge(parseLenient(readFileSync(args[0], "utf8"))) + "\n");
    return;
  }
  if (cmd === "breakage" && args.length === 3) {
    const [inject, metrics, baseline] = args.map(readJson);
    process.stdout.write(breakage(inject, metrics, baseline) + "\n");
    return;
  }
  process.stderr.write(
    "使い方:\n  node metrics.mjs merge <before|after> <dir>\n  node metrics.mjs diff <before.json> <after.json>\n  node metrics.mjs judge <before|after> <dir>\n  node metrics.mjs judge <metrics.json>\n  node metrics.mjs breakage <inject.json> <metrics.json> <baseline.json>\n"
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
