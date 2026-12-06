// ui-reviewer の review レポート（Markdown）から、指摘 F / 落とした指摘 D のカテゴリと位置を取り出す
import { ROOT } from "./answer-key.mjs";

// path:line / path:line:col / path:line-line。パスは拡張子付きで、空白・カンマ・括弧・引用符・バッククォートを含まない
const LOC_RE = /((?:[A-Za-z]:[\\/])?[^\s,、()（）`'"“”:<>|]+\.[A-Za-z][A-Za-z0-9]*):(\d+)(?:-(\d+))?(?::\d+)?/g;

export function normalizePath(p, root = ROOT) {
  let s = p.replace(/\\/g, "/");
  const r = root.replace(/\\/g, "/").replace(/\/$/, "");
  if (s.toLowerCase().startsWith(r.toLowerCase() + "/")) s = s.slice(r.length + 1);
  s = s.replace(/^(\.\/)+/, "").replace(/^\/+/, "");
  return s;
}

export function extractLocations(text, root = ROOT) {
  const out = [];
  for (const m of text.matchAll(LOC_RE)) {
    const a = Number(m[2]);
    const b = m[3] ? Number(m[3]) : a;
    out.push({ file: normalizePath(m[1], root), lines: [Math.min(a, b), Math.max(a, b)] });
  }
  return out;
}

// 戻り値: { ok: true, findings: [...], dropped: [...] } か { ok: false, reason }
// 各ブロック: { id, title, category, locations: [{ file, lines: [開始, 終了] }] }
export function parseReport(markdown, { root = ROOT } = {}) {
  const lines = String(markdown ?? "").replace(/\r\n/g, "\n").split("\n");
  let section = null; // "findings" | "dropped" | other
  let seenFindings = false;
  let seenDropped = false;
  const findings = [];
  const dropped = [];
  let cur = null;
  let inCauseOrSymptom = false;

  for (const line of lines) {
    const h2 = /^##\s+(.*)$/.exec(line);
    if (h2 && !line.startsWith("###")) {
      cur = null;
      const title = h2[1];
      if (/^指摘(?!.*落とした)/.test(title)) { section = "findings"; seenFindings = true; }
      else if (/^落とした指摘/.test(title)) { section = "dropped"; seenDropped = true; }
      else section = "other";
      continue;
    }
    const h3 = /^###\s+([FD])(\d+)\s*[:：]\s*(.*)$/.exec(line);
    if (h3) {
      if ((h3[1] === "F" && section !== "findings") || (h3[1] === "D" && section !== "dropped")) { cur = null; continue; }
      cur = { id: h3[1] + h3[2], title: h3[3].trim(), category: null, locations: [] };
      (h3[1] === "F" ? findings : dropped).push(cur);
      inCauseOrSymptom = false;
      continue;
    }
    if (!cur) continue;
    let m;
    if ((m = /^-\s*カテゴリ\s*[:：]\s*(.*)$/.exec(line))) { cur.category = m[1].trim(); inCauseOrSymptom = false; continue; }
    if ((m = /^-\s*原因箇所\s*[:：]\s*(.*)$/.exec(line))) { cur.locations.push(...extractLocations(m[1], root)); inCauseOrSymptom = false; continue; }
    if (/^-\s*症状\s*[:：]/.test(line)) { inCauseOrSymptom = true; continue; }
    if (/^-\s+\S/.test(line)) { inCauseOrSymptom = false; continue; } // 同じ階層の別の項目
    if (inCauseOrSymptom && /^\s+-\s*S\d+\s*[:：]/.test(line)) cur.locations.push(...extractLocations(line, root));
  }

  if (!seenFindings && !seenDropped) return { ok: false, reason: "「## 指摘」「## 落とした指摘」の節が読めない" };
  if (!seenFindings) return { ok: false, reason: "「## 指摘」の節が読めない" };
  return { ok: true, findings, dropped };
}
