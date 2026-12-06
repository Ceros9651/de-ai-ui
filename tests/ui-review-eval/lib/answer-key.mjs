// 見本の正解リスト（answer-key.json）の探索・読み込み・検査
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const FIXTURES_DIR = join(ROOT, "tests", "ui-review-fixtures");
export const KEY_FILE = "answer-key.json";
export const CATEGORIES = [
  "角丸カード", "飾りアイコン", "グラデ・影", "均一な余白と中央寄せ", "タイポグラフィ",
  "文言", "アニメーション", "ライブラリ既定値", "方針違反", "コントラスト",
];

// 正解リストのあるディレクトリを名前順に返す: [{ name, dir, keyPath }]
export function discoverFixtures(fixturesDir = FIXTURES_DIR) {
  if (!existsSync(fixturesDir)) return [];
  return readdirSync(fixturesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(fixturesDir, d.name, KEY_FILE)))
    .map((d) => ({ name: d.name, dir: join(fixturesDir, d.name), keyPath: join(fixturesDir, d.name, KEY_FILE) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function countLines(path) {
  const text = readFileSync(path, "utf8");
  return text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
}

// 検査して誤りの一覧を返す（空なら正しい）
export function validateKey(key, { fixture, root = ROOT } = {}) {
  const errs = [];
  const at = (where, msg) => errs.push(`${fixture ?? "?"}: ${where}: ${msg}`);
  if (!key || typeof key !== "object") return [`${fixture ?? "?"}: 正解リストがオブジェクトではない`];
  if (key.schemaVersion !== 1) at("schemaVersion", "1 でなければならない");
  if (typeof key.screen !== "string" || !key.screen) at("screen", "画面名が無い");
  if (!Array.isArray(key.files) || key.files.length === 0 || key.files.some((f) => typeof f !== "string")) at("files", "主なファイルの配列が無い");
  if (!key.serve || !Array.isArray(key.serve.args)) at("serve.args", "配信の引数の配列が無い");
  for (const list of ["expected", "traps"]) {
    if (!Array.isArray(key[list])) { at(list, "配列が無い"); continue; }
  }
  const ids = new Set();
  for (const list of ["expected", "traps"]) {
    for (const [i, item] of (Array.isArray(key[list]) ? key[list] : []).entries()) {
      const w = `${list}[${i}]${item && item.id ? ` (${item.id})` : ""}`;
      if (!item || typeof item.id !== "string" || !item.id) { at(w, "ID が無い"); continue; }
      if (ids.has(item.id)) at(w, `ID ${item.id} が重複している`);
      ids.add(item.id);
      if (!CATEGORIES.includes(item.category)) at(w, `カテゴリ「${item.category}」は不正（${CATEGORIES.join(" / ")}）`);
      if (typeof item.title !== "string" || !item.title) at(w, "title が無い");
      if (!Array.isArray(item.locations) || item.locations.length === 0) { at(w, "locations（ソースの位置）が1つも無い"); continue; }
      for (const [j, loc] of item.locations.entries()) {
        const lw = `${w}.locations[${j}]`;
        if (!loc || typeof loc.file !== "string" || !Array.isArray(loc.lines) || loc.lines.length !== 2 ||
            !loc.lines.every((n) => Number.isInteger(n) && n >= 1) || loc.lines[0] > loc.lines[1]) { at(lw, "{ file, lines: [開始, 終了] } の形（1始まり、開始 ≤ 終了）でない"); continue; }
        const p = join(root, loc.file);
        if (!existsSync(p) || !statSync(p).isFile()) { at(lw, `ファイル ${loc.file} が無い`); continue; }
        const n = countLines(p);
        if (loc.lines[1] > n) at(lw, `${loc.file} は ${n} 行しか無いが、範囲が ${loc.lines[0]}-${loc.lines[1]}`);
      }
    }
  }
  return errs;
}

// すべての見本を読み込む。誤りがあれば、全件の誤りをまとめて投げる
export function loadKeys({ fixturesDir = FIXTURES_DIR, root = ROOT, only } = {}) {
  const found = discoverFixtures(fixturesDir).filter((f) => !only || only.length === 0 || only.includes(f.name));
  const keys = [];
  const errs = [];
  for (const f of found) {
    let key;
    try { key = JSON.parse(readFileSync(f.keyPath, "utf8")); }
    catch (e) { errs.push(`${f.name}: JSON として読めない（${e.message}）`); continue; }
    const e = validateKey(key, { fixture: f.name, root });
    if (e.length) errs.push(...e); else keys.push({ ...f, key });
  }
  if (errs.length) throw new Error("正解リストの誤り:\n" + errs.map((e) => "  - " + e).join("\n"));
  return keys;
}

// 同じ位置（file と行）が複数の項目の範囲に入る組を返す（意図した重なりか確かめる用）
export function findOverlaps(key) {
  const items = [...key.expected, ...key.traps];
  const out = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    for (const a of items[i].locations) for (const b of items[j].locations) {
      if (a.file === b.file && a.lines[0] <= b.lines[1] && b.lines[0] <= a.lines[1]) {
        out.push({ a: items[i].id, b: items[j].id, file: a.file, lines: [Math.max(a.lines[0], b.lines[0]), Math.min(a.lines[1], b.lines[1])] });
      }
    }
  }
  return out;
}
