// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { THRESHOLDS, judge } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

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
  for (const k of keys.slice(0, -1)) {
    if (cur[k] === undefined) cur[k] = {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return obj;
};
const vpWith = (overrides) => {
  const vp = base();
  for (const [path, value] of Object.entries(overrides)) set(vp, path, value);
  return vp;
};
// 上限を外した閾値（judge の表示の確認用。較正で付いた上限に左右されない）
const PLAIN = THRESHOLDS.map((t) => ({ ...t, confidenceCap: undefined }));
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

// 角丸の値ごとの内訳（measure.js の distribution と同じ形）。{ "<px>": 要素数 } から作る。
const radius = (entries) => ({
  kinds: Object.keys(entries).length,
  values: Object.fromEntries(Object.entries(entries).map(([k, count]) => [k, { count, area: 0, areaRatio: 0 }])),
});

test("R2: 種類が2つ以下・4個以上で、最も多い角丸が 8px 以上なら超え（値に最多を出す）", () => {
  const vp = vpWith({ "borderRadius.distribution": radius({ 20: 4, 4: 2 }), "borderRadius.any.count": 6 });
  assert.equal(T.R2.evaluate(vp).result, "超え");
  assert.match(T.R2.evaluate(vp).value, /最多 20/);
});

test("R2: 角丸が 2px だけ・4個以上の画面（小さな角丸で統一）は —", () => {
  assert.equal(resultOf("R2", { "borderRadius.distribution": radius({ 2: 4 }), "borderRadius.any.count": 4 }), "—");
});

test("R2: 角丸が 20px だけ・4個以上の画面（AI 版の見本）は超えのまま", () => {
  assert.equal(resultOf("R2", { "borderRadius.distribution": radius({ 20: 4 }), "borderRadius.any.count": 4 }), "超え");
});

test("R2: 種類が3で最も多い角丸が 8px 以上なら手前、8px 未満なら —", () => {
  assert.equal(
    resultOf("R2", { "borderRadius.distribution": radius({ 12: 4, 2: 2, 4: 1 }), "borderRadius.any.count": 7 }),
    "手前"
  );
  assert.equal(
    resultOf("R2", { "borderRadius.distribution": radius({ 6: 4, 2: 2, 4: 1 }), "borderRadius.any.count": 7 }),
    "—"
  );
});

test("R2: 最も多い角丸が同数なら小さい方を取る（2px が3個・20px が3個は —）", () => {
  assert.equal(
    resultOf("R2", { "borderRadius.distribution": radius({ 2: 3, 20: 3 }), "borderRadius.any.count": 6 }),
    "—"
  );
});

test("R2: 角丸が1つも無い（values が空）なら —、内訳が無い計測値は対象外", () => {
  assert.equal(resultOf("R2", { "borderRadius.distribution": radius({}), "borderRadius.any.count": 4 }), "—");
  assert.equal(
    resultOf("R2", { "borderRadius.distribution": { kinds: 2 }, "borderRadius.any.count": 4 }),
    "対象外"
  );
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
  const out = judge(metrics, PLAIN);
  assert.match(out, /^\| 閾値 \| カテゴリ \| desktop \| mobile \|$/m);
  assert.match(out, /^\| R1 \| 角丸カード \| 手前（areaRatio 0\.26） \| 超え（areaRatio 0\.42） \|$/m);
  assert.match(out, /^超えた閾値: R1（mobile）, I1（mobile）$/m);
  assert.doesNotMatch(out, /警告/);
  assert.equal(judge(metrics, PLAIN), out);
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
    fileURLToPath(new URL("../../plugins/de-ai-ui/skills/ui-review/anti-patterns.md", import.meta.url)),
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

// ---- タイポグラフィ（Y1〜Y3）・アニメーション（A1〜A3） ----
const family = (name, areaRatio) => ({ kinds: 1, values: { [name]: { count: 1, area: 0, areaRatio } } });
const dist = (entries) => ({
  kinds: Object.keys(entries).length,
  values: Object.fromEntries(Object.entries(entries).map(([k, count]) => [k, { count, area: 0, areaRatio: 0 }])),
});

test("Y1: 既定フォントが文字面積の 0.80 以上を占めると超え、0.64 で手前、既定リスト外なら —", () => {
  assert.equal(resultOf("Y1", { "typography.fontFamily": family("inter", 0.45) }), "超え");
  assert.equal(resultOf("Y1", { "typography.fontFamily": family("inter", 0.35) }), "手前");
  assert.equal(resultOf("Y1", { "typography.fontFamily": family("inter", 0.3) }), "—");
  assert.equal(resultOf("Y1", { "typography.fontFamily": family("system-ui", 0.45) }), "—");
});

test("Y2: 太字（600 以上）が文字面積の 0.50 で超え、0.40 で手前、0.38 なら —", () => {
  assert.equal(resultOf("Y2", { "typography.heavy.areaRatio": 0.25 }), "超え");
  assert.equal(resultOf("Y2", { "typography.heavy.areaRatio": 0.21 }), "手前");
  assert.equal(resultOf("Y2", { "typography.heavy.areaRatio": 0.19 }), "—");
});

test("Y3: 見出しの字間が1種類の負の値で超え、0 なら —、見出し1つ以下は対象外", () => {
  assert.equal(resultOf("Y3", { "typography.headingLetterSpacing": dist({ "-0.025": 3 }) }), "超え");
  assert.equal(resultOf("Y3", { "typography.headingLetterSpacing": dist({ "0": 3 }) }), "—");
  assert.equal(resultOf("Y3", { "typography.headingLetterSpacing": dist({ "-0.025": 1 }) }), "対象外");
  assert.equal(resultOf("Y3", { "typography.headingLetterSpacing": dist({ "-0.025": 2, "0": 1 }) }), "—");
});

test("A1: 同じ名前の登場アニメーションが 3 要素で超え、2 要素で手前、1 要素なら —", () => {
  const anim = (count) => ({ kinds: 1, values: { rise: { count, area: 0, areaRatio: 0 } } });
  assert.equal(resultOf("A1", { "motion.animation": anim(3) }), "超え");
  assert.equal(resultOf("A1", { "motion.animation": anim(2) }), "手前");
  assert.equal(resultOf("A1", { "motion.animation": anim(1) }), "—");
});

test("A2: hover で動く要素が 3 で超え、2 で手前、1 なら —", () => {
  assert.equal(resultOf("A2", { "motion.hoverTransform.count": 3 }), "超え");
  assert.equal(resultOf("A2", { "motion.hoverTransform.count": 2 }), "手前");
  assert.equal(resultOf("A2", { "motion.hoverTransform.count": 1 }), "—");
});

test("A3: transition が 5 以上で、その半分以上が all なら超え、0.40 で手前", () => {
  const set3 = (n, all) => ({ "motion.transition.count": n, "motion.transitionAll.count": all });
  assert.equal(resultOf("A3", set3(5, 3)), "超え");
  assert.equal(resultOf("A3", set3(5, 2)), "手前");
  assert.equal(resultOf("A3", set3(5, 1)), "—");
  assert.equal(resultOf("A3", set3(4, 4)), "—");
});

test("VERSION 1 の計測値（新しい指標が無い）では Y・A はすべて対象外", () => {
  for (const id of ["Y1", "Y2", "Y3", "A1", "A2", "A3"]) {
    assert.equal(T[id].evaluate(base()).result, "対象外", id);
  }
});

test("judge: 新しいカテゴリの行が表に出る", () => {
  const md = judge({
    viewports: {
      mobile: vpWith({
        "typography.heavy.areaRatio": 0.25,
        "motion.hoverTransform.count": 3,
      }),
    },
  });
  assert.match(md, /^\| Y2 \| タイポグラフィ \| 超え（太字の割合 0\.5） \|$/m);
  assert.match(md, /^\| A2 \| アニメーション \| 超え（hover で動く 3） \|$/m);
});

// ---- 確信度の上限（confidenceCap） ----

test("judge: 上限を持つ閾値が超えのとき、上限の行と超えた閾値の一覧への併記が出る", () => {
  const capped = PLAIN.map((t) => (t.id === "R1" ? { ...t, confidenceCap: "中" } : t));
  const metrics = {
    viewports: {
      mobile: vpWith({ "borderRadius.ge8.areaRatio": 0.42, "icons.emoji.chars": 2 }),
      desktop: vpWith({ "borderRadius.ge8.areaRatio": 0.5 }),
    },
  };
  const out = judge(metrics, capped);
  assert.match(out, /^超えた閾値: R1（desktop, mobile・上限 中）, I1（mobile）$/m);
  assert.match(out, /^確信度の上限: R1（中）$/m);
});

test("judge: 上限を持つ閾値が無ければ上限の行は出ない", () => {
  const out = judge({ viewports: { mobile: vpWith({ "borderRadius.ge8.areaRatio": 0.42 }) } }, PLAIN);
  assert.doesNotMatch(out, /確信度の上限/);
  assert.doesNotMatch(out, /上限 /);
});

test("anti-patterns.md の確信度の上限の一覧が THRESHOLDS の confidenceCap と一致する", () => {
  const md = readFileSync(
    fileURLToPath(new URL("../../plugins/de-ai-ui/skills/ui-review/anti-patterns.md", import.meta.url)),
    "utf8"
  );
  const start = md.indexOf("#### 確信度の上限がある閾値");
  assert.ok(start >= 0, "anti-patterns.md に「確信度の上限がある閾値」の小見出しが無い");
  const rest = md.slice(start).split("\n").slice(1);
  const end = rest.findIndex((l) => /^#{1,4} /.test(l));
  const section = (end === -1 ? rest : rest.slice(0, end)).join("\n");
  const listed = {};
  for (const m of section.matchAll(/^- ([A-Z]\d+): (中|低)/gm)) listed[m[1]] = m[2];
  const actual = Object.fromEntries(THRESHOLDS.filter((t) => t.confidenceCap).map((t) => [t.id, t.confidenceCap]));
  assert.deepEqual(listed, actual);
});

test("較正の結果: 上限を持つ閾値は I1・G1・G3・S2・S3・A2 で、すべて「中」", () => {
  const caps = Object.fromEntries(THRESHOLDS.filter((t) => t.confidenceCap).map((t) => [t.id, t.confidenceCap]));
  assert.deepEqual(caps, { I1: "中", G1: "中", G3: "中", S2: "中", S3: "中", A2: "中" });
  const out = judge({ viewports: { mobile: vpWith({ "icons.emoji.chars": 2 }) } });
  assert.match(out, /^超えた閾値: I1（mobile・上限 中）$/m);
  assert.match(out, /^確信度の上限: I1（中）, G1（中）, G3（中）, S2（中）, S3（中）, A2（中）$/m);
});
