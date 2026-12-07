import { test } from "node:test";
import assert from "node:assert/strict";
import { matchReport } from "./lib/match.mjs";
import { aggregate } from "./lib/metrics.mjs";

const loc = (file, a, b = a) => ({ file, lines: [a, b] });
const key = {
  expected: [
    { id: "E1", category: "グラデ・影", locations: [loc("s.css", 13), loc("i.html", 11, 16)] },
    { id: "E2", category: "均一な余白と中央寄せ", locations: [loc("s.css", 10)] },
  ],
  traps: [
    { id: "T3", category: "グラデ・影", locations: [loc("c.css", 76, 77)] },
    { id: "T8", category: "飾りアイコン", locations: [loc("c.css", 64, 69)] },
    { id: "T9", category: "グラデ・影", locations: [loc("c.css", 32, 36)] },
  ],
};
const blk = (id, ...locs) => ({ id, title: id, category: "x", locations: locs });
const parsed = (findings, dropped = []) => ({ ok: true, findings, dropped });
const run = (findings, dropped) => ({ ok: true, match: matchReport(parsed(findings, dropped), key) });

test("AI 版の再現: グラデと中央寄せの指摘があれば再現率が両カテゴリ 1", () => {
  const a = aggregate([run([blk("F1", loc("s.css", 13), loc("i.html", 12)), blk("F2", loc("s.css", 10))])], key);
  assert.equal(a.categories["グラデ・影"].recall.mean, 1);
  assert.equal(a.categories["均一な余白と中央寄せ"].recall.mean, 1);
  assert.equal(a.categories["全体"].recall.mean, 1);
});

test("1つの指摘が複数の項目に当たってよい", () => {
  const m = matchReport(parsed([blk("F1", loc("s.css", 10), loc("s.css", 13))]), key);
  assert.deepEqual(m.hitsF, ["E1", "E2"]);
  assert.deepEqual(m.blocks, { F1: ["E1", "E2"] });
});

test("罠を落とした指摘 D にだけ出した → 誤検出に数えない", () => {
  const r = run([], [blk("D1", loc("c.css", 64))]);
  assert.deepEqual(r.match.hitsF, []);
  assert.deepEqual(r.match.hitsD, ["T8"]);
  const a = aggregate([r], key);
  assert.equal(a.categories["飾りアイコン"].fpRate.mean, 0);
  assert.equal(a.categories["全体"].fpRate.mean, 0);
  assert.equal(a.items.find((i) => i.id === "T8").hits, 0);
  assert.equal(a.items.find((i) => i.id === "T8").droppedOnly, 1);
});

test("F にも D にも出た罠は、F に出たものとして数える", () => {
  const m = matchReport(parsed([blk("F1", loc("c.css", 76))], [blk("D1", loc("c.css", 77))]), key);
  assert.deepEqual(m.hitsF, ["T3"]);
  assert.deepEqual(m.hitsD, []);
});

test("罠を指摘 F に出した → そのカテゴリの誤検出率が上がる", () => {
  const a = aggregate([run([blk("F1", loc("c.css", 76))])], key);
  assert.equal(a.categories["グラデ・影"].fpRate.mean, 0.5); // T3 だけ（T3, T9 の2罠中）
  assert.equal(a.categories["飾りアイコン"].fpRate.mean, 0);
  assert.equal(a.categories["全体"].fpRate.mean, 1 / 3);
});

test("expected も罠も無いカテゴリは対象なし（null）。カテゴリ自体を出さない", () => {
  const a = aggregate([run([])], key);
  assert.equal(a.categories["飾りアイコン"].recall, null); // expected なし
  assert.equal(a.categories["均一な余白と中央寄せ"].fpRate, null); // 罠なし
  assert.equal(a.categories["文言"], undefined);
});

test("どの項目にも当たらない指摘は未分類。率は変わらない", () => {
  const a = aggregate([run([blk("F1", loc("z.css", 1)), blk("F2", loc("s.css", 10))])], key);
  assert.deepEqual(a.unclassified.map((u) => [u.run, u.id]), [[1, "F1"]]);
  assert.equal(a.categories["全体"].recall.mean, 0.5);
  assert.equal(a.categories["全体"].fpRate.mean, 0);
});

test("3回中1回だけ出た罠: 回数 1/3、率は平均、全回で出た項目の割合に入らない", () => {
  const runs = [
    run([blk("F1", loc("s.css", 10)), blk("F2", loc("c.css", 32))]),
    run([blk("F1", loc("s.css", 10))]),
    run([blk("F1", loc("s.css", 10))]),
  ];
  const a = aggregate(runs, key);
  const t9 = a.items.find((i) => i.id === "T9");
  assert.deepEqual([t9.hits, t9.runs], [1, 3]);
  assert.equal(a.items.find((i) => i.id === "E2").hits, 3);
  assert.equal(a.stability.everHit, 2);
  assert.equal(a.stability.everyRun, 1);
  assert.equal(a.stability.everyRunRate, 0.5);
  const fp = a.categories["グラデ・影"].fpRate; // 回ごと 0.5, 0, 0
  assert.equal(fp.mean, 1 / 6);
  assert.equal(fp.min, 0);
  assert.equal(fp.max, 0.5);
});

test("失敗した回は回数に含めず、失敗した回を示す", () => {
  const a = aggregate([run([blk("F1", loc("s.css", 10))]), { ok: false, reason: "パース失敗" }, run([blk("F1", loc("s.css", 10))])], key);
  assert.equal(a.runsTotal, 3);
  assert.equal(a.runsOk, 2);
  assert.deepEqual(a.failed, [{ run: 2, ok: false, reason: "パース失敗" }]);
  assert.equal(a.items.find((i) => i.id === "E2").runs, 2);
});

test("当たった項目が1つも無ければ全回で当たった割合は null", () => {
  assert.equal(aggregate([run([])], key).stability.everyRunRate, null);
});

test("ファイル名だけの位置（styles.css:10）は、見本のファイルに解決して当てる。あいまいなら解決しない", () => {
  const k = { files: ["tests/ui-review-fixtures/sample-app/styles.css", "tests/ui-review-fixtures/sample-app/index.html"], expected: [{ id: "E2", category: "均一な余白と中央寄せ", locations: [loc("tests/ui-review-fixtures/sample-app/styles.css", 10)] }], traps: [] };
  const m = matchReport(parsed([blk("F1", loc("styles.css", 10))]), k);
  assert.deepEqual(m.hitsF, ["E2"]);
  assert.deepEqual(m.unclassified, []);
  const amb = { files: ["a/x.css", "b/x.css"], expected: [{ id: "E", category: "文言", locations: [loc("a/x.css", 1)] }], traps: [] };
  assert.deepEqual(matchReport(parsed([blk("F1", loc("x.css", 1))]), amb).hitsF, []);
});

test("途中からのパス（lp-3/index.html:10）も、末尾の一致で解決して当てる。別の見本のパスは当てない", () => {
  const k = { files: ["calibration/screens/lp-3/index.html"], expected: [{ id: "E1", category: "角丸カード", locations: [loc("calibration/screens/lp-3/index.html", 10)] }], traps: [] };
  assert.deepEqual(matchReport(parsed([blk("F1", loc("lp-3/index.html", 10))]), k).hitsF, ["E1"]);
  assert.deepEqual(matchReport(parsed([blk("F1", loc("lp-2/index.html", 10))]), k).hitsF, []);
  assert.deepEqual(matchReport(parsed([blk("F1", loc("-3/index.html", 10))]), k).hitsF, []);
});
