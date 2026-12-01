// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { THRESHOLDS, judge } from "../../.claude/skills/ui-review/fixtures/metrics.mjs";

// どの閾値も「—」になる、落ち着いた画面の計測値。各テストで一部だけ上書きする。
const base = () => ({
  meta: { version: "1" },
  elements: { count: 100, area: 1000, areaRatio: 1 },
  borderRadius: {
    any: { count: 2, area: 0, areaRatio: 0.05 },
    ge8: { count: 1, area: 0, areaRatio: 0.05 },
    distribution: { kinds: 5, values: {} },
  },
  boxShadow: { count: 1, area: 0, areaRatio: 0.02 },
  gradient: { count: 0, area: 0, areaRatio: 0 },
  backdropFilter: { count: 0, area: 0, areaRatio: 0 },
  spacing: {
    padding: {
      kinds: 5,
      values: {
        4: { count: 5, area: 0, areaRatio: 0.2 },
        8: { count: 5, area: 0, areaRatio: 0.2 },
        12: { count: 5, area: 0, areaRatio: 0.2 },
        16: { count: 5, area: 0, areaRatio: 0.2 },
        24: { count: 5, area: 0, areaRatio: 0.2 },
      },
    },
    margin: { kinds: 0, values: {} },
    gap: { kinds: 0, values: {} },
  },
  textAlignCenter: {
    textElements: { count: 50, area: 0, areaRatio: 0.5 },
    center: { count: 1, area: 0, areaRatio: 0.05 },
  },
  typography: { fontSize: { kinds: 6, values: {} }, fontWeight: { kinds: 3, values: {} } },
  icons: { svg: { count: 2, area: 0, areaRatio: 0 }, emoji: { count: 0, area: 0, areaRatio: 0, chars: 0 } },
  firstView: { viewportHeight: 800, items: [{ tag: "h1", inFirstView: true }] },
  contrast: { failing: { count: 0, area: 0, areaRatio: 0 } },
});

const set = (obj, path, value) => {
  const keys = path.split(".");
  let cur = obj;
  for (const k of keys.slice(0, -1)) cur = cur[k];
  cur[keys[keys.length - 1]] = value;
  return obj;
};
const vpWith = (overrides) => {
  const vp = base();
  for (const [path, value] of Object.entries(overrides)) set(vp, path, value);
  return vp;
};
const T = Object.fromEntries(THRESHOLDS.map((t) => [t.id, t]));
const resultOf = (id, overrides) => T[id].evaluate(vpWith(overrides)).result;

test("落ち着いた画面では超え・手前が出ない", () => {
  for (const t of THRESHOLDS) {
    assert.ok(["—", "対象外"].includes(t.evaluate(base()).result), `${t.id}: ${t.evaluate(base()).result}`);
  }
});

test("R1: 0.30 で超え、0.24 で手前、それ未満は —", () => {
  assert.equal(resultOf("R1", { "borderRadius.ge8.areaRatio": 0.3 }), "超え");
  assert.equal(resultOf("R1", { "borderRadius.ge8.areaRatio": 0.299 }), "手前");
  assert.equal(resultOf("R1", { "borderRadius.ge8.areaRatio": 0.24 }), "手前");
  assert.equal(resultOf("R1", { "borderRadius.ge8.areaRatio": 0.239 }), "—");
});

test("R2: kinds 2 かつ count 4 で超え、kinds 3 で手前、count 3 なら —", () => {
  assert.equal(resultOf("R2", { "borderRadius.distribution.kinds": 2, "borderRadius.any.count": 4 }), "超え");
  assert.equal(resultOf("R2", { "borderRadius.distribution.kinds": 3, "borderRadius.any.count": 4 }), "手前");
  assert.equal(resultOf("R2", { "borderRadius.distribution.kinds": 2, "borderRadius.any.count": 3 }), "—");
  assert.equal(resultOf("R2", { "borderRadius.distribution.kinds": 4, "borderRadius.any.count": 10 }), "—");
});

test("I1・G1・G3・G4: 1つでもあれば超え、手前は無い", () => {
  for (const [id, path] of [
    ["I1", "icons.emoji.chars"],
    ["G1", "gradient.count"],
    ["G3", "backdropFilter.count"],
    ["G4", "contrast.failing.count"],
  ]) {
    assert.equal(resultOf(id, { [path]: 1 }), "超え", id);
    assert.equal(resultOf(id, { [path]: 0 }), "—", id);
  }
});

test("I2: count 10 かつ割合 0.20 で超え、count 9 は —、割合 0.16 は手前、文字要素 0 は対象外", () => {
  assert.equal(resultOf("I2", { "icons.svg.count": 10, "textAlignCenter.textElements.count": 50 }), "超え");
  assert.equal(resultOf("I2", { "icons.svg.count": 9, "textAlignCenter.textElements.count": 20 }), "—");
  assert.equal(resultOf("I2", { "icons.svg.count": 10, "textAlignCenter.textElements.count": 62 }), "手前");
  assert.equal(resultOf("I2", { "icons.svg.count": 10, "textAlignCenter.textElements.count": 63 }), "—");
  assert.equal(resultOf("I2", { "icons.svg.count": 10, "textAlignCenter.textElements.count": 0 }), "対象外");
});

test("G2: count と areaRatio の「または」", () => {
  assert.equal(resultOf("G2", { "boxShadow.count": 5 }), "超え");
  assert.equal(resultOf("G2", { "boxShadow.count": 0, "boxShadow.areaRatio": 0.3 }), "超え");
  assert.equal(resultOf("G2", { "boxShadow.count": 4 }), "手前");
  assert.equal(resultOf("G2", { "boxShadow.count": 0, "boxShadow.areaRatio": 0.24 }), "手前");
  assert.equal(resultOf("G2", { "boxShadow.count": 3, "boxShadow.areaRatio": 0.2 }), "—");
});

test("S1: 使用が3件未満なら対象外、padding 2 種類か gap 1 種類で超え", () => {
  const gap = (kinds, counts) => ({
    kinds,
    values: Object.fromEntries(counts.map((c, i) => [String(i * 8 + 8), { count: c, area: 0, areaRatio: 0.1 }])),
  });
  assert.equal(
    resultOf("S1", { "spacing.padding.kinds": 2, "spacing.padding.values": { 16: { count: 3, areaRatio: 0.5 } } }),
    "超え"
  );
  assert.equal(
    resultOf("S1", { "spacing.padding.kinds": 3, "spacing.padding.values": { 16: { count: 3, areaRatio: 0.5 } } }),
    "手前"
  );
  assert.equal(
    resultOf("S1", { "spacing.padding.kinds": 1, "spacing.padding.values": { 16: { count: 2, areaRatio: 0.5 } } }),
    "対象外"
  );
  assert.equal(resultOf("S1", { "spacing.gap": gap(1, [3]) }), "超え");
  assert.equal(resultOf("S1", { "spacing.gap": gap(2, [2, 2]) }), "手前");
});

test("S2: 1つの padding 値への面積の集中", () => {
  const vals = (a, b) => ({ 16: { count: 5, areaRatio: a }, 24: { count: 5, areaRatio: b } });
  assert.equal(resultOf("S2", { "spacing.padding.values": vals(0.6, 0.4) }), "超え");
  assert.equal(resultOf("S2", { "spacing.padding.values": vals(0.5, 0.5) }), "手前");
  assert.equal(resultOf("S2", { "spacing.padding.values": vals(0.479, 0.521) }), "手前");
  assert.equal(
    resultOf("S2", { "spacing.padding.values": { ...vals(0.3, 0.3), 32: { count: 5, areaRatio: 0.4 } } }),
    "—"
  );
  assert.equal(resultOf("S2", { "spacing.padding.values": {} }), "対象外");
});

test("S3・S4: 中央揃えの割合と文字サイズの種類", () => {
  assert.equal(resultOf("S3", { "textAlignCenter.center.areaRatio": 0.25 }), "超え");
  assert.equal(resultOf("S3", { "textAlignCenter.center.areaRatio": 0.2 }), "手前");
  assert.equal(resultOf("S3", { "textAlignCenter.textElements.areaRatio": 0 }), "対象外");
  assert.equal(resultOf("S4", { "typography.fontSize.kinds": 3 }), "超え");
  assert.equal(resultOf("S4", { "typography.fontSize.kinds": 4 }), "手前");
  assert.equal(resultOf("S4", { "textAlignCenter.textElements.count": 0 }), "対象外");
});

test("S5: h1/h2 が見える範囲に1つも無ければ超え、h1/h2 が無ければ対象外", () => {
  assert.equal(
    resultOf("S5", { "firstView.items": [{ tag: "h1", inFirstView: false }, { tag: "h2", inFirstView: false }] }),
    "超え"
  );
  assert.equal(
    resultOf("S5", { "firstView.items": [{ tag: "h1", inFirstView: false }, { tag: "h2", inFirstView: true }] }),
    "—"
  );
  assert.equal(resultOf("S5", { "firstView.items": [{ tag: "header", inFirstView: true }] }), "対象外");
});

test("judge: ビューポートが列の表と、超えた閾値の行を出す。同じ入力なら同じ出力", () => {
  const metrics = {
    viewports: {
      mobile: vpWith({ "borderRadius.ge8.areaRatio": 0.42, "icons.emoji.chars": 2 }),
      desktop: vpWith({ "borderRadius.ge8.areaRatio": 0.26 }),
    },
  };
  const out = judge(metrics);
  assert.match(out, /^\| 閾値 \| カテゴリ \| desktop \| mobile \|$/m);
  assert.match(out, /^\| R1 \| 角丸カード \| 手前（areaRatio 0\.26） \| 超え（areaRatio 0\.42） \|$/m);
  assert.match(out, /^超えた閾値: R1（mobile）, I1（mobile）$/m);
  assert.doesNotMatch(out, /警告/);
  assert.equal(judge(metrics), out);
});

test("judge: 超えた閾値が無ければ「なし」、バージョン違いは警告", () => {
  assert.match(judge({ viewports: { mobile: base() } }), /^超えた閾値: なし$/m);
  const v2 = base();
  v2.meta.version = "2";
  assert.match(judge({ viewports: { mobile: base(), desktop: v2 } }), /警告: measure\.js のバージョンが揃っていない（1, 2）/);
  assert.throws(() => judge({ viewports: {} }));
});

test("anti-patterns.md の閾値表が THRESHOLDS と一致する", () => {
  const md = readFileSync(
    fileURLToPath(new URL("../../.claude/skills/ui-review/anti-patterns.md", import.meta.url)),
    "utf8"
  );
  const rows = {};
  for (const line of md.split(/\r?\n/)) {
    const m = /^\| ([A-Z]\d+) \| (.+) \| (.+) \|$/.exec(line);
    if (m) {
      assert.ok(!(m[1] in rows), `anti-patterns.md に ${m[1]} が2回ある`);
      rows[m[1]] = { condition: m[2], near: m[3] };
    }
  }
  assert.deepEqual(Object.keys(rows).sort(), THRESHOLDS.map((t) => t.id).sort());
  for (const t of THRESHOLDS) {
    assert.equal(rows[t.id].condition, t.condition, `${t.id} の条件`);
    assert.equal(rows[t.id].near, t.near, `${t.id} の手前`);
  }
});
