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
//   node metrics.mjs breakage <inject.json>
//     inject-preview.js の出力、注入後に実行した measure.js の出力、注入前の before-metrics-<VP>.json を比べ、
//     崩れの信号ごとの表と「崩れ候補: あり／なし」の行を Markdown で出す。
//   node metrics.mjs same <a.png> <b.png>
//     2つの PNG を画素単位で比べ、「差分なし」か「差分 <n> 画素（範囲 …）」を1行で出す（撮影の安定性の確認）。
//   node metrics.mjs source <source-locations.json> --format "<書式>" [--base "<パスの基準>"]
//     locate-source.js の出力を project.md の書式とパスの基準で解釈し、症状ごとの file:line と由来を Markdown で出す。
//   node metrics.mjs round <change のディレクトリ>
//     verify の回数 n を1行で出す。<dir>/screenshots/after-<n>-* と <dir>/verify-<n>.md の n の最大＋1（無ければ 1）。
//     番号の無い after-* は数えない。

import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, resolve, relative, isAbsolute, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";

// ---- PNG の画素比較（撮影の安定性の確認用） ----
// 対応: ビット深度 8、カラータイプ 2（RGB）と 6（RGBA）、インターレースなし（Playwright のスクショの形式）。

const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];

export function decodePng(buf) {
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== PNG_SIG[i]) throw new Error("PNG ではありません");
  }
  let pos = 8;
  let ihdr = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("latin1", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        interlace: data[12],
      };
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len; // 長さ4 + 型4 + データ + CRC4
  }
  if (!ihdr) throw new Error("IHDR が無い");
  if (ihdr.bitDepth !== 8 || (ihdr.colorType !== 2 && ihdr.colorType !== 6) || ihdr.interlace !== 0) {
    throw new Error(
      `未対応の PNG（bitDepth=${ihdr.bitDepth}, colorType=${ihdr.colorType}, interlace=${ihdr.interlace}）。対応は 8bit の RGB / RGBA、インターレースなし`
    );
  }
  const { width, height, colorType } = ihdr;
  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    const row = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const v = raw[rp++];
      const a = x >= channels ? row[x - channels] : 0; // 左
      const b = prev[x]; // 上
      const c = x >= channels ? prev[x - channels] : 0; // 左上
      let r;
      switch (filter) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + Math.floor((a + b) / 2); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          r = v + pred;
          break;
        }
        default: throw new Error(`未知のフィルタ ${filter}`);
      }
      row[x] = r & 0xff;
    }
    prev = row;
  }
  return { width, height, channels, pixels: out };
}

// 2つの PNG の画素を比べる。戻り値は1行の文字列。
export function samePng(aBuf, bBuf) {
  const a = decodePng(aBuf);
  const b = decodePng(bBuf);
  if (a.width !== b.width || a.height !== b.height) {
    return `サイズ違い: ${a.width}x${a.height} / ${b.width}x${b.height}`;
  }
  let count = 0;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      const ai = (y * a.width + x) * a.channels;
      const bi = (y * b.width + x) * b.channels;
      let diff = false;
      for (let k = 0; k < 3; k++) {
        if (a.pixels[ai + k] !== b.pixels[bi + k]) diff = true;
      }
      if (a.channels === 4 && b.channels === 4 && a.pixels[ai + 3] !== b.pixels[bi + 3]) diff = true;
      if (diff) {
        count++;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  if (count === 0) return "差分なし";
  return `差分 ${count} 画素（範囲 x=${x0}, y=${y0}, w=${x1 - x0 + 1}, h=${y1 - y0 + 1}）`;
}

// ---- ソース位置（locate-source.js の出力の解釈） ----

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 書式（例 "{file}:{line}:{col}:{tag}"）を正規表現に直す。{file} は貪欲、{line} {col} は数字、{tag} はコロン以外。
export function formatToRegex(format) {
  const parts = String(format || "").split(/(\{file\}|\{line\}|\{col\}|\{tag\})/);
  let src = "";
  const fields = [];
  for (const part of parts) {
    if (part === "{file}") { src += "(.+)"; fields.push("file"); }
    else if (part === "{line}") { src += "(\\d+)"; fields.push("line"); }
    else if (part === "{col}") { src += "(\\d+)"; fields.push("col"); }
    else if (part === "{tag}") { src += "([^:]*)"; fields.push("tag"); }
    else src += escapeRe(part);
  }
  if (!fields.includes("file") || !fields.includes("line")) throw new Error("書式には {file} と {line} が要る");
  return { re: new RegExp(`^${src}$`), fields };
}

// 属性値のファイルを、cwd からの相対パス（区切りは /）に直す。cwd の外ならエラー。
// 絶対パス（Windows のドライブ付き、または cwd 配下の / 始まり）はそのまま、それ以外の / 始まりは root 相対としてパスの基準を前置する。
export function resolveSourcePath(file, { base = "", cwd = process.cwd() } = {}) {
  const f = file.trim().replace(/\\/g, "/");
  const baseDir = base.replace(/\\/g, "/").replace(/\/+$/, "");
  const cwdFwd = resolve(cwd).split(sep).join("/");
  const inCwd = f.toLowerCase().startsWith(cwdFwd.toLowerCase() + "/");
  let abs;
  if (/^[A-Za-z]:\//.test(f) || inCwd) abs = resolve(f);
  else abs = resolve(cwd, baseDir, f.replace(/^\/+/, ""));
  const rel = relative(resolve(cwd), abs);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("リポジトリの外のファイル");
  return rel.split(sep).join("/");
}

// 1件の属性値を { file, line } に解釈する。解釈できなければ理由を message に持つ Error。
export function parseSourceValue(value, format, { base = "", cwd = process.cwd() } = {}) {
  const { re, fields } = formatToRegex(format);
  const m = re.exec(String(value).trim());
  if (!m) throw new Error("書式に合わない");
  const get = (name) => m[fields.indexOf(name) + 1];
  const line = Number(get("line"));
  const file = resolveSourcePath(get("file"), { base, cwd });
  const abs = resolve(cwd, file);
  if (!existsSync(abs) || !statSync(abs).isFile()) throw new Error("ファイルが無い");
  const lineCount = readFileSync(abs, "utf8").split(/\r?\n/).length;
  if (line < 1 || line > lineCount) throw new Error("行が範囲外");
  return { file, line };
}

// locate-source.js の出力を症状ごとに解釈し、Markdown の表と集計の1行を返す。
export function locateSources(data, { format, base = "", cwd = process.cwd() }) {
  const results = (data && data.results) || {};
  const pageCount = Number(data && data.pageCount) || 0;
  const rows = [];
  let direct = 0;
  let ancestor = 0;
  let grep = 0;
  for (const [key, r] of Object.entries(results)) {
    let loc = "—";
    let origin = "grep が必要";
    let reason = "";
    if (!r || r.found === false) reason = (r && r.reason) || "要素なし";
    else if (r.value === null || r.value === undefined || r.value === "") reason = "属性なし";
    else {
      try {
        const p = parseSourceValue(r.value, format, { base, cwd });
        loc = `${p.file}:${p.line}`;
        origin = r.depth > 0 ? `data属性・祖先（${r.depth}段上）` : "data属性";
      } catch (e) {
        reason = e.message;
      }
    }
    if (origin === "data属性") direct++;
    else if (origin === "grep が必要") grep++;
    else ancestor++;
    rows.push(`| ${key} | ${loc} | ${origin} | ${reason || "—"} |`);
  }
  const lines = [];
  if (pageCount === 0) lines.push("ページに属性が1件も無い（本番ビルドか、プラグインが dev サーバーで無効かもしれない）", "");
  lines.push("| 症状 | 位置 | 由来 | 理由 |", "| --- | --- | --- | --- |", ...rows);
  lines.push("", `ソース位置: data属性 ${direct} / data属性・祖先 ${ancestor} / grep ${grep}（ページの属性 ${pageCount} 件）`);
  return lines.join("\n");
}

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
  ["typography.fontFamily.kinds", "typography.fontFamily.kinds"],
  ["typography.heavy.areaRatio", "typography.heavy.areaRatio"],
  ["typography.headingLetterSpacing.kinds", "typography.headingLetterSpacing.kinds"],
  ["motion.animation.kinds", "motion.animation.kinds"],
  ["motion.transition.count", "motion.transition.count"],
  ["motion.transitionAll.count", "motion.transitionAll.count"],
  ["motion.hoverTransform.count", "motion.hoverTransform.count"],
  ["motion.cssUnreadable", "motion.cssUnreadable"],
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
// 整数の件数で「超え（t 以上）」と「手前（t-1）」を置く判定（atLeast の 8 割では整数の手前が作れないため）
const countAtLeast = (label, v, t) => {
  if (v === undefined) return { result: NA, value: `${label} ?` };
  if (v >= t) return { result: OVER, value: `${label} ${v}` };
  if (v === t - 1) return { result: NEAR, value: `${label} ${v}` };
  return { result: NONE, value: `${label} ${v}` };
};
// 角丸の値ごとの内訳のうち、要素数（count）が最も多い値（同数なら小さい方）を { px, count } で返す。
// 内訳が無いときは undefined、内訳が空（角丸が1つも無い）のときは null。呼び出し側で先に分けて扱う。
const dominantRadius = (dist) => {
  if (!dist || !dist.values || typeof dist.values !== "object") return undefined;
  let best = null;
  for (const [key, x] of Object.entries(dist.values)) {
    const count = typeof x.count === "number" ? x.count : 0;
    const px = parseFloat(key);
    if (best === null || count > best.count || (count === best.count && px < best.px)) best = { px, count };
  }
  return best;
};
const maxCount = (dist) =>
  dist && dist.values && typeof dist.values === "object"
    ? Math.max(0, ...Object.values(dist.values).map((x) => (typeof x.count === "number" ? x.count : 0)))
    : undefined;

// タイポグラフィの既定フォント（先頭ファミリ名・小文字）。anti-patterns.md の Y1 の説明と揃える。
const DEFAULT_FONTS = ["inter", "roboto", "geist", "poppins"];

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
    condition:
      "`borderRadius.distribution.kinds <= 2` かつ `borderRadius.any.count >= 4` かつ `borderRadius.distribution.values` で `count` が最大の値（同数なら小さい方）`>= 8`",
    near: "`kinds` が 3（ほかの2つは満たす）",
    evaluate: (vp) => {
      const dist = vp && vp.borderRadius && vp.borderRadius.distribution;
      let dominant;
      if (!dist || !dist.values || typeof dist.values !== "object") {
        dominant = notApplicable("最多 ?");
      } else if (Object.keys(dist.values).length === 0) {
        dominant = { result: NONE, value: "最多 なし" };
      } else {
        dominant = atLeast("最多", dominantRadius(dist).px, 8, false);
      }
      return all(
        atMost("kinds", num(vp, "borderRadius.distribution.kinds"), 2),
        atLeast("count", num(vp, "borderRadius.any.count"), 4, false),
        dominant
      );
    },
  },
  {
    id: "I1",
    confidenceCap: "中",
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
    confidenceCap: "中",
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
    confidenceCap: "中",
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
    confidenceCap: "中",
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
    confidenceCap: "中",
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
  {
    id: "Y1",
    category: "タイポグラフィ",
    condition:
      "`typography.fontFamily` で面積割合が最大のファミリが `Inter` / `Roboto` / `Geist` / `Poppins` のいずれかで、その `areaRatio / textAlignCenter.textElements.areaRatio >= 0.80`",
    near: "0.64 以上",
    evaluate: (vp) => {
      const d = vp && vp.typography && vp.typography.fontFamily;
      if (!d || !d.values) return notApplicable("フォント ?");
      const entries = Object.entries(d.values);
      if (entries.length === 0) return notApplicable("フォント 0");
      const [name, top] = entries.reduce((a, b) => (b[1].areaRatio > a[1].areaRatio ? b : a));
      if (!DEFAULT_FONTS.includes(name)) return { result: NONE, value: `最大のファミリ ${name}（既定リストに無い）` };
      const text = num(vp, "textAlignCenter.textElements.areaRatio");
      return atLeast(`${name} の割合`, text ? top.areaRatio / text : undefined, 0.8);
    },
  },
  {
    id: "Y2",
    category: "タイポグラフィ",
    condition: "`typography.heavy.areaRatio / textAlignCenter.textElements.areaRatio >= 0.50`",
    near: "0.40 以上",
    evaluate: (vp) => {
      const h = num(vp, "typography.heavy.areaRatio");
      const t = num(vp, "textAlignCenter.textElements.areaRatio");
      return atLeast("太字の割合", h === undefined || !t ? undefined : h / t, 0.5);
    },
  },
  {
    id: "Y3",
    category: "タイポグラフィ",
    condition:
      "`typography.headingLetterSpacing` の `count` 合計が 2 以上、かつ `kinds == 1`、かつその値が負",
    near: "なし",
    evaluate: (vp) => {
      const d = vp && vp.typography && vp.typography.headingLetterSpacing;
      if (!d || !d.values) return notApplicable("見出し ?");
      const used = sumOf(d, "count");
      if (used < 2) return notApplicable(`見出し ${used}`);
      const keys = Object.keys(d.values);
      if (keys.length !== 1) return { result: NONE, value: `見出しの字間 ${keys.length} 種類` };
      return { result: parseFloat(keys[0]) < 0 ? OVER : NONE, value: `見出しの字間 ${keys[0]}` };
    },
  },
  {
    id: "A1",
    category: "アニメーション",
    condition: "`motion.animation.values` の最大の `count >= 3`",
    near: "`count` が 2",
    evaluate: (vp) => {
      const d = vp && vp.motion && vp.motion.animation;
      if (!d || !d.values) return notApplicable("アニメーション ?");
      return countAtLeast("同じ名前の最大", maxCount(d), 3);
    },
  },
  {
    id: "A2",
    confidenceCap: "中",
    category: "アニメーション",
    condition: "`motion.hoverTransform.count >= 3`",
    near: "`count` が 2",
    evaluate: (vp) => countAtLeast("hover で動く", num(vp, "motion.hoverTransform.count"), 3),
  },
  {
    id: "A3",
    category: "アニメーション",
    condition:
      "`motion.transition.count >= 5` かつ `motion.transitionAll.count / motion.transition.count >= 0.50`",
    near: "割合が 0.40 以上（`count >= 5` は満たす）",
    evaluate: (vp) => {
      const n = num(vp, "motion.transition.count");
      const a = num(vp, "motion.transitionAll.count");
      return all(
        atLeast("count", n, 5, false),
        atLeast("割合", a === undefined || !n ? undefined : a / n, 0.5)
      );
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
export function judge(metrics, thresholds = THRESHOLDS) {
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
  for (const t of thresholds) {
    const cells = [];
    const hit = [];
    for (const name of names) {
      const { result, value } = t.evaluate(vps[name]);
      cells.push(result === NA ? `${NA}（${value}）` : `${result}（${value}）`);
      if (result === OVER) hit.push(name);
    }
    lines.push(`| ${t.id} | ${t.category} | ${cells.join(" | ")} |`);
    if (hit.length) over.push(`${t.id}（${hit.join(", ")}${t.confidenceCap ? `・上限 ${t.confidenceCap}` : ""}）`);
  }
  lines.push("", `超えた閾値: ${over.length ? over.join(", ") : "なし"}`);
  const capped = thresholds.filter((t) => t.confidenceCap);
  if (capped.length) lines.push(`確信度の上限: ${capped.map((t) => `${t.id}（${t.confidenceCap}）`).join(", ")}`);
  return lines.join("\n");
}

// ---- breakage ----

// inject-preview.js の VERSION と揃える。
export const INJECT_VERSION = "2";

// 注入前後の信号（inject-preview.js が同じ画面・同じスクロール位置で取った値）を比べ、崩れ候補を Markdown で返す。
// 元からある問題（注入前の値）は差し引くので、増えた分だけが候補になる。
export function breakage(inject) {
  if (!inject || !inject.meta || !inject.before || !inject.after) {
    throw new Error("inject-preview.js の出力の形ではない");
  }
  if (String(inject.meta.version) !== INJECT_VERSION) {
    throw new Error(
      `inject-preview.js のバージョンが合わない（${inject.meta.version}、期待 ${INJECT_VERSION}）`
    );
  }
  const rows = [
    { name: "overflowX", hit: (b, a) => a > 1 && a > b },
    { name: "clippedText", hit: (b, a) => a > b },
    { name: "overlappingText", hit: (b, a) => a > b },
    { name: "contrastFailing", hit: (b, a) => a > b },
  ];
  const lines = ["| 信号 | 注入前 | 注入後 | 判定 |", "| --- | --- | --- | --- |"];
  const hits = [];
  for (const r of rows) {
    const b = inject.before[r.name];
    const a = inject.after[r.name];
    if (typeof b !== "number" || typeof a !== "number") throw new Error(`${r.name} の値が数値ではない`);
    const h = r.hit(b, a);
    if (h) hits.push(r.name);
    lines.push(`| ${r.name} | ${b} | ${a} | ${h ? "増" : "—"} |`);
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

// ---- verify の回数 n（change のディレクトリの after-<n>-* と verify-<n>.md から決める） ----

export function roundNumber(changeDir) {
  let max = 0;
  const shots = join(changeDir, "screenshots");
  if (existsSync(shots)) {
    for (const name of readdirSync(shots)) {
      const m = /^after-(\d+)-/.exec(name);
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  if (existsSync(changeDir)) {
    for (const name of readdirSync(changeDir)) {
      const m = /^verify-(\d+)\.md$/.exec(name);
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  return max + 1;
}

function main(argv) {
  const [cmd, ...args] = argv;
  if (cmd === "round" && args.length === 1) {
    process.stdout.write(String(roundNumber(args[0])) + "\n");
    return;
  }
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
  if (cmd === "breakage" && args.length === 1) {
    process.stdout.write(breakage(readJson(args[0])) + "\n");
    return;
  }
  if (cmd === "same" && args.length === 2) {
    // 差分の有無では終了コードを変えない（結果は標準出力の1行）
    const a = readFileSync(args[0]);
    const b = readFileSync(args[1]);
    process.stdout.write(samePng(a, b) + "\n");
    return;
  }
  if (cmd === "source" && args.length >= 3) {
    const opt = (name) => {
      const i = args.indexOf(name);
      return i === -1 ? undefined : args[i + 1];
    };
    const format = opt("--format");
    if (!format) throw new Error("--format が要る");
    process.stdout.write(locateSources(readJson(args[0]), { format, base: opt("--base") || "" }) + "\n");
    return;
  }
  process.stderr.write(
    "使い方:\n  node metrics.mjs merge <before|after> <dir>\n  node metrics.mjs diff <before.json> <after.json>\n  node metrics.mjs judge <before|after> <dir>\n  node metrics.mjs judge <metrics.json>\n  node metrics.mjs breakage <inject.json>\n  node metrics.mjs same <a.png> <b.png>\n  node metrics.mjs source <source-locations.json> --format \"<書式>\" [--base \"<基準>\"]\n  node metrics.mjs round <change のディレクトリ>\n"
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
