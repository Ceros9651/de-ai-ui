// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { DEFAULT_ISO, buildInitScript, buildUiReviewInitScript, readClock, readVersion } from "../../plugins/de-ai-ui/mcp/clock.mjs";

const read = (path) => readFileSync(new URL(`../../plugins/de-ai-ui/skills/ui-review/${path}`, import.meta.url), "utf8");
const settings = (line) => `# 設定\r\n\r\n## 撮影の固定日時\r\n\r\n${line}\r\n- 変え方: この欄を書き換える。\r\n`;

test("値があればその日時を使う", () => {
  const r = readClock(settings("- 固定日時: `2026-03-10T09:30:00`（ローカル時刻）"));
  assert.deepEqual(r, { iso: "2026-03-10T09:30:00", warning: null });
});

test("バッククォートが無くても読む", () => {
  assert.equal(readClock(settings("- 固定日時: 2026-03-10T09:30:00（ローカル時刻）")).iso, "2026-03-10T09:30:00");
});

test("ファイル無し・行無しは既定値（警告なし）", () => {
  assert.deepEqual(readClock(null), { iso: DEFAULT_ISO, warning: null });
  assert.deepEqual(readClock("# 設定\n"), { iso: DEFAULT_ISO, warning: null });
});

test("ひな形のままは既定値（警告なし）", () => {
  assert.deepEqual(readClock(read("templates/project.md")), { iso: DEFAULT_ISO, warning: null });
});

test("日時として読めない値は既定値と警告", () => {
  for (const bad of ["2026-02-30T12:00:00", "2026-01-15T25:00:00", "2026-01-15", '"; alert(1); "']) {
    const r = readClock(settings(`- 固定日時: \`${bad}\``));
    assert.equal(r.iso, DEFAULT_ISO, bad);
    assert.ok(r.warning, bad);
  }
});

test("差し替えた init script は、その日時で時計を固定する", () => {
  const iso = "2026-03-10T09:30:00";
  const ctx = createContext({});
  ctx.window = ctx;
  runInContext(buildInitScript(read("fixtures/freeze-clock.js"), iso), ctx);
  assert.equal(runInContext("window.__uiReviewClock.iso", ctx), iso);
  assert.equal(runInContext("Date.now()", ctx), new Date(iso).getTime());
});

test("NOW の行が無ければエラー", () => {
  assert.throws(() => buildInitScript("(() => {})();", DEFAULT_ISO));
});

// ---- 撮影用の固定関数（window.__uiReview） ----

const fixtures = () => ({
  freezeClock: read("fixtures/freeze-clock.js"),
  stabilize: read("fixtures/stabilize.js"),
  measure: read("fixtures/measure.js"),
  injectPreview: read("fixtures/inject-preview.js"),
  locateSource: read("fixtures/locate-source.js"),
});

// 組み立てた init script を、ブラウザの window の代わりの空の環境で実行する
const runInit = (script, extra = {}) => {
  const ctx = createContext({ ...extra });
  ctx.window = ctx;
  runInContext(script, ctx);
  return ctx;
};

test("window.__uiReview に4関数と version が入る", () => {
  const f = fixtures();
  const ctx = runInit(buildUiReviewInitScript(f, DEFAULT_ISO));
  assert.equal(runInContext("typeof window.__uiReview.stabilize", ctx), "function");
  assert.equal(runInContext("typeof window.__uiReview.measure", ctx), "function");
  assert.equal(runInContext("typeof window.__uiReview.injectPreview", ctx), "function");
  assert.equal(runInContext("typeof window.__uiReview.locateSource", ctx), "function");
  const version = JSON.parse(JSON.stringify(runInContext("window.__uiReview.version", ctx)));
  assert.deepEqual(version, {
    stabilize: readVersion(f.stabilize, "stabilize"),
    measure: readVersion(f.measure, "measure"),
    injectPreview: readVersion(f.injectPreview, "injectPreview"),
    locateSource: readVersion(f.locateSource, "locateSource"),
  });
  assert.deepEqual(version, { stabilize: "1", measure: "3", injectPreview: "2", locateSource: "1" });
});

test("stabilize・measure の本文は原本のまま埋め込まれる", () => {
  const f = fixtures();
  const script = buildUiReviewInitScript(f, DEFAULT_ISO);
  assert.ok(script.includes(f.stabilize));
  assert.ok(script.includes(f.measure));
});

test("injectPreview・locateSource の本文は、プレースホルダの式以外は原本と一致する", () => {
  const f = fixtures();
  const script = buildUiReviewInitScript(f, DEFAULT_ISO);
  const body = (src) => src.replace(/String\.raw`\/\*__[A-Z_]+__\*\/`/g, "PLACEHOLDER");
  // 原本の残りの行が、そのまま埋め込まれていること
  for (const line of body(f.injectPreview).split("\n").filter((l) => !l.includes("PLACEHOLDER") && l.trim())) {
    assert.ok(script.includes(line), `原本の行が見つからない: ${line}`);
  }
  for (const line of body(f.locateSource).split("\n").filter((l) => !l.includes("PLACEHOLDER") && l.trim())) {
    assert.ok(script.includes(line), `原本の行が見つからない: ${line}`);
  }
});

test("プレースホルダの式が無い原本ではエラー", () => {
  const f = fixtures();
  f.injectPreview = f.injectPreview.replace("String.raw`/*__PREVIEW_CSS__*/`", '""');
  assert.throws(() => buildUiReviewInitScript(f, DEFAULT_ISO), /PREVIEW_CSS/);
});

test("VERSION が無い原本ではエラー", () => {
  const f = fixtures();
  f.measure = f.measure.replace('const VERSION = "3";', "");
  assert.throws(() => buildUiReviewInitScript(f, DEFAULT_ISO), /VERSION/);
});

test("window.__uiReview は上書きできない", () => {
  const ctx = runInit(buildUiReviewInitScript(fixtures(), DEFAULT_ISO));
  assert.equal(runInContext('Reflect.set(window, "__uiReview", {})', ctx), false);
  assert.equal(runInContext('Reflect.defineProperty(window, "__uiReview", { value: 1 })', ctx), false);
  assert.equal(typeof runInContext("window.__uiReview.measure", ctx), "function");
});

test("時計の固定は組み立てた init script でも働く", () => {
  const ctx = runInit(buildUiReviewInitScript(fixtures(), "2026-03-10T09:30:00"));
  assert.equal(runInContext("window.__uiReviewClock.iso", ctx), "2026-03-10T09:30:00");
});

test("injectPreview に CSS を渡すと、注入の処理にその CSS が届く。引数を省くと注入しない", async () => {
  const appended = [];
  const stubDoc = {
    fonts: undefined,
    head: { append: (el) => appended.push(el) },
    createElement: () => ({ id: "", textContent: "" }),
    getElementById: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    body: { querySelectorAll: () => [] },
    documentElement: {},
  };
  const ctx = runInit(buildUiReviewInitScript(fixtures(), DEFAULT_ISO), {
    document: stubDoc,
    requestAnimationFrame: (cb) => cb(),
    getComputedStyle: () => ({ getPropertyValue: () => "", position: "static" }),
    innerWidth: 390,
    innerHeight: 844,
    scrollX: 0,
    scrollY: 0,
    location: { href: "http://localhost/" },
  });
  await runInContext("window.__uiReview.injectPreview()", ctx);
  assert.equal(appended.length, 0, "引数なしで注入された");
  await runInContext('window.__uiReview.injectPreview({ css: "h1 { color: red; }" })', ctx);
  assert.equal(appended.length, 1);
  assert.equal(appended[0].textContent, "h1 { color: red; }");
});

test("locateSource は引数を省くと、属性なし・セレクタなしとして扱う", async () => {
  const ctx = runInit(buildUiReviewInitScript(fixtures(), DEFAULT_ISO), {
    document: { querySelectorAll: () => [], querySelector: () => null },
    location: { href: "http://localhost/" },
  });
  const result = await runInContext("window.__uiReview.locateSource()", ctx);
  assert.equal(result.meta.attr, "");
  assert.equal(result.pageCount, 0);
});
