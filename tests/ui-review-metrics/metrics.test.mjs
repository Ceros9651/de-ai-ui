// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseLenient, merge, diff } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

const vp = (version, ge8Count, ge8Ratio, failing = []) => ({
  meta: { version, url: "http://localhost/", measuredAt: "2026-11-30T00:00:00.000Z" },
  elements: { count: 10, area: 1000, areaRatio: 1 },
  borderRadius: {
    any: { count: ge8Count, area: 0, areaRatio: 0 },
    ge8: { count: ge8Count, area: 0, areaRatio: ge8Ratio },
    distribution: { kinds: 1, values: {} },
  },
  firstView: { viewportHeight: 844, items: [{ inFirstView: true }, { inFirstView: false }] },
  contrast: {
    checked: { count: 3, area: 0, areaRatio: 0 },
    failing: { count: failing.length, area: 0, areaRatio: 0 },
    undetermined: { count: 0, area: 0, areaRatio: 0 },
    minRatio: 2.32,
    worst: failing,
  },
});

const withDir = (files, fn) => {
  const dir = mkdtempSync(join(tmpdir(), "ui-review-metrics-"));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("parseLenient: オブジェクト・文字列化 JSON・前後に文があるもの", () => {
  const obj = { meta: { version: "1" }, elements: {} };
  assert.deepEqual(parseLenient(JSON.stringify(obj)), obj);
  assert.deepEqual(parseLenient(JSON.stringify(JSON.stringify(obj))), obj);
  assert.deepEqual(parseLenient("Result:\n" + JSON.stringify(obj) + "\n"), obj);
  assert.throws(() => parseLenient("not json"));
});

test("merge: ビューポート名をキーに名前順でまとめる", () => {
  withDir(
    {
      "before-metrics-mobile.json": JSON.stringify(vp("1", 3, 0.5)),
      "before-metrics-dark-mobile.json": JSON.stringify(vp("1", 3, 0.5)),
      "before-metrics-desktop.json": JSON.stringify(JSON.stringify(vp("1", 2, 0.2))),
      "after-metrics-mobile.json": JSON.stringify(vp("1", 0, 0)),
      "before-mobile.png": "",
    },
    (dir) => {
      const m = merge(dir, "before");
      assert.equal(m.kind, "before");
      assert.deepEqual(m.versions, ["1"]);
      assert.deepEqual(Object.keys(m.viewports), ["dark-mobile", "desktop", "mobile"]);
      assert.equal(m.viewports.desktop.borderRadius.ge8.count, 2);
    }
  );
});

test("merge: 読めないファイルがあればファイル名を挙げて失敗する", () => {
  withDir(
    {
      "before-metrics-mobile.json": JSON.stringify(vp("1", 3, 0.5)),
      "before-metrics-broken.json": "not json",
    },
    (dir) => assert.throws(() => merge(dir, "before"), /before-metrics-broken\.json/)
  );
});

test("merge: 対象ファイルが無ければ失敗する", () => {
  withDir({}, (dir) => assert.throws(() => merge(dir, "after"), /after-metrics-\*\.json/));
});

test("diff: 増減・片側だけのビューポート・基準未満の一覧", () => {
  const before = { viewports: { mobile: vp("1", 3, 0.5), desktop: vp("1", 2, 0.2) } };
  const after = {
    viewports: {
      mobile: vp("1", 1, 0.125, [
        { selector: "p.muted", ratio: 2.32, threshold: 4.5, fontSize: 14, fontWeight: "400", color: "#aaaaaa", background: "#ffffff" },
        { selector: "p.ok", ratio: 7, threshold: 4.5, fontSize: 16, fontWeight: "400", color: "#333333", background: "#ffffff" },
      ]),
    },
  };
  const md = diff(before, after);
  assert.match(md, /\| borderRadius\.ge8\.count \| 3 \| 1 \| -2 \|/);
  assert.match(md, /\| borderRadius\.ge8\.areaRatio \| 0\.5 \| 0\.125 \| -0\.375 \|/);
  assert.match(md, /\| firstView（見える範囲の見出し・ランドマーク数） \| 1 \| 1 \| 0 \|/);
  assert.match(md, /### desktop[\s\S]*After にこのビューポートの計測値が無い[\s\S]*\| borderRadius\.ge8\.count \| 2 \| — \| — \|/);
  assert.match(md, /`p\.muted` — 2\.32/);
  assert.doesNotMatch(md, /`p\.ok`/);
  assert.doesNotMatch(md, /警告/);
  // ビューポートは名前順
  assert.ok(md.indexOf("### desktop") < md.indexOf("### mobile"));
});

test("diff: measure.js のバージョンが違えば警告する", () => {
  const md = diff({ viewports: { mobile: vp("1", 3, 0.5) } }, { viewports: { mobile: vp("2", 3, 0.5) } });
  assert.match(md, /^> 警告: measure\.js のバージョンが揃っていない（1, 2）/);
});

test("diff: VERSION 1 の Before には新しい動きの指標が無く、— で出る", () => {
  const after = vp("2", 3, 0.5);
  after.motion = {
    stabilizeStyle: true,
    restored: true,
    animation: { kinds: 1, values: { rise: { count: 6, area: 0, areaRatio: 0 } } },
    transition: { count: 0, area: 0, areaRatio: 0 },
    transitionAll: { count: 0, area: 0, areaRatio: 0 },
    hoverTransform: { count: 3, area: 0, areaRatio: 0 },
    cssUnreadable: 1,
  };
  const md = diff({ viewports: { mobile: vp("1", 3, 0.5) } }, { viewports: { mobile: after } });
  assert.match(md, /\| motion\.hoverTransform\.count \| — \| 3 \| — \|/);
  assert.match(md, /\| motion\.cssUnreadable \| — \| 1 \| — \|/);
  assert.match(md, /\| typography\.heavy\.areaRatio \| — \| — \| — \|/);
  assert.match(md, /^> 警告: measure\.js のバージョンが揃っていない（1, 2）/m);
});
