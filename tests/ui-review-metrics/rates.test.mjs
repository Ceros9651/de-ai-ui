// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeRates, formatRates } from "../../calibration/rates.mjs";

// I1（絵文字 chars >= 1）だけで超え・対象外を作る。ほかの閾値は対象外になる最小の計測値。
const vp = (chars, version = "1") => ({ meta: { version }, icons: { emoji: { chars } } });
// screens: [{ id, group, mobile, desktop }]
const scr = (id, group, m, d, version) => ({ id, group, viewports: { mobile: vp(m, version), desktop: vp(d, version) } });
const I1 = (rows) => rows.find((r) => r.id === "I1");

test("computeRates: mobile・desktop・両方の超え率と手前以上率、差", () => {
  const screens = [
    scr("g1", "good", 1, 1), // 両方超え
    scr("g2", "good", 1, 0), // mobile だけ
    scr("g3", "good", 0, 0),
    scr("g4", "good", 0, 0),
    scr("a1", "ai", 1, 1),
    scr("a2", "ai", 1, 1),
    scr("a3", "ai", 1, 0),
    scr("a4", "ai", 0, 0),
  ];
  const r = I1(computeRates(screens).rows);
  assert.deepEqual(r.good, { n: 4, na: 0, mobile: 2, desktop: 1, both: 1, nearOrOver: 2 });
  assert.deepEqual(r.ai, { n: 4, na: 0, mobile: 3, desktop: 2, both: 2, nearOrOver: 3 });
  assert.equal(r.diff, 25); // 50% - 25%
});

test("computeRates: 対象外の画面は分母から除かれ、件数が出る", () => {
  const na = { id: "g3", group: "good", viewports: { mobile: { meta: { version: "1" } }, desktop: vp(1) } };
  const r = I1(computeRates([scr("g1", "good", 1, 1), scr("g2", "good", 0, 0), na, scr("a1", "ai", 1, 1)]).rows);
  assert.equal(r.good.n, 2);
  assert.equal(r.good.na, 1);
  assert.equal(r.good.both, 1);
});

test("formatRates: 62% (8/13) の書式と、表の列", () => {
  const screens = [];
  for (let i = 0; i < 13; i++) screens.push(scr(`g${i}`, "good", i < 8 ? 1 : 0, i < 8 ? 1 : 0));
  for (let i = 0; i < 2; i++) screens.push(scr(`a${i}`, "ai", 1, 1));
  const md = formatRates(computeRates(screens));
  assert.match(md, /^\| 閾値 \| カテゴリ \| 良い mobile \| 良い desktop \| 良い 両方 \| 良い 手前以上 \| 良い 対象外 \| AI mobile \| AI desktop \| AI 両方 \| AI 手前以上 \| AI 対象外 \| 差 \|$/m);
  assert.match(md, /^\| I1 \| 飾りアイコン \| 62% \(8\/13\) \| 62% \(8\/13\) \| 62% \(8\/13\) \| 62% \(8\/13\) \| 0 \| 100% \(2\/2\) \| 100% \(2\/2\) \| 100% \(2\/2\) \| 100% \(2\/2\) \| 0 \| \+38 \|$/m);
});

test("formatRates: 基準1・2・3に当たる閾値の一覧と、各群の画面数", () => {
  const screens = [];
  for (let i = 0; i < 4; i++) screens.push(scr(`g${i}`, "good", 1, 1)); // 良い 100%
  for (let i = 0; i < 4; i++) screens.push(scr(`a${i}`, "ai", 1, 1)); // AI 100%、差 0
  const md = formatRates(computeRates(screens));
  assert.match(md, /^基準1（良い群の両方超え率が 50% を超える）: .*I1/m);
  assert.match(md, /^基準2（AI 群との差が 20 ポイント未満）: .*I1/m);
  assert.match(md, /^画面数: 良い 4 \/ AI 4$/m);
  const none = formatRates(computeRates([scr("g", "good", 0, 0), scr("a", "ai", 0, 0)]));
  assert.match(none, /^基準3（どちらの群でも発火しない）: .*I1/m);
  assert.doesNotMatch(none, /^基準2（.*I1/m);
});

test("formatRates: 対象外ばかりの閾値は率を — にし、基準には出さない", () => {
  const md = formatRates(computeRates([scr("g", "good", 1, 1), scr("a", "ai", 1, 1)]));
  assert.match(md, /^\| Y1 \| タイポグラフィ \| — \|/m);
  assert.doesNotMatch(md, /基準[123]（.*Y1/);
});

test("formatRates: measure.js のバージョンが混ざれば警告する。同じ入力なら同じ出力", () => {
  const screens = [scr("g", "good", 1, 1, "1"), scr("a", "ai", 1, 1, "2")];
  const md = formatRates(computeRates(screens));
  assert.match(md, /警告: measure\.js のバージョンが揃っていない（1, 2）/);
  assert.equal(formatRates(computeRates(screens)), md);
});
