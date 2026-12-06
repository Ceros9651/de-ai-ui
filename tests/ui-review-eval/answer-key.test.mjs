import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverFixtures, loadKeys, validateKey, findOverlaps, ROOT } from "./lib/answer-key.mjs";

const good = () => ({
  schemaVersion: 1, screen: "s", files: ["a.html"], serve: { args: [] },
  expected: [{ id: "E1", category: "角丸カード", title: "t", locations: [{ file: "a.html", lines: [1, 2] }] }],
  traps: [],
});
function tmpRoot(key, name = "fx") {
  const root = mkdtempSync(join(tmpdir(), "ak-"));
  const dir = join(root, "tests", "ui-review-fixtures", name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, "a.html"), "x\ny\nz\n");
  writeFileSync(join(dir, "answer-key.json"), JSON.stringify(key));
  return { root, fixturesDir: join(root, "tests", "ui-review-fixtures") };
}

test("正しい正解リストは誤りなし", () => {
  const { root } = tmpRoot(good());
  assert.deepEqual(validateKey(good(), { fixture: "fx", root }), []);
});

test("ソースの位置が無い・ID 重複・不正カテゴリ・範囲外を、見本と項目を示して報告する", () => {
  const k = good();
  k.expected.push({ id: "E1", category: "謎", title: "t", locations: [] });
  k.traps.push({ id: "T1", category: "文言", title: "t", locations: [{ file: "a.html", lines: [2, 9] }] });
  const errs = validateKey(k, { fixture: "fx", root: tmpRoot(good()).root });
  const all = errs.join("\n");
  assert.match(all, /fx: expected\[1\] \(E1\): ID E1 が重複/);
  assert.match(all, /カテゴリ「謎」は不正/);
  assert.match(all, /locations（ソースの位置）が1つも無い/);
  assert.match(all, /traps\[0\] \(T1\)\.locations\[0\]: a\.html は 3 行しか無い/);
});

test("loadKeys は誤りのある見本を示して失敗し、数値を出させない", () => {
  const bad = good(); bad.expected[0].locations = [];
  const { root, fixturesDir } = tmpRoot(bad);
  assert.throws(() => loadKeys({ fixturesDir, root }), /fx: expected\[0\] \(E1\)/);
});

test("answer-key.json があるディレクトリだけが対象になり、名前で絞れる", () => {
  const { root, fixturesDir } = tmpRoot(good(), "b");
  mkdirSync(join(fixturesDir, "a"));
  writeFileSync(join(fixturesDir, "a", "answer-key.json"), JSON.stringify(good()));
  mkdirSync(join(fixturesDir, "c")); // 正解リスト無し
  assert.deepEqual(discoverFixtures(fixturesDir).map((f) => f.name), ["a", "b"]);
  assert.deepEqual(loadKeys({ fixturesDir, root, only: ["b"] }).map((f) => f.name), ["b"]);
});

test("リポジトリの見本: AI 版は expected 2件、丁寧版は README の罠と同じ ID・件数", () => {
  const keys = loadKeys();
  const byName = Object.fromEntries(keys.map((k) => [k.name, k.key]));
  assert.equal(byName["sample-app"].expected.length, 2);
  assert.equal(byName["sample-app"].traps.length, 0);
  const readme = readFileSync(join(ROOT, "tests/ui-review-fixtures/careful-app/README.md"), "utf8");
  const readmeIds = [...readme.matchAll(/^\| (T\d+) \|/gm)].map((m) => m[1]);
  assert.equal(readmeIds.length, 13);
  assert.deepEqual(byName["careful-app"].traps.map((t) => t.id), readmeIds);
  assert.equal(byName["careful-app"].expected.length, 0);
});

test("範囲の重なりの一覧（意図した重なりだけであること）", () => {
  const { key } = loadKeys().find((k) => k.name === "careful-app");
  const pairs = [...new Set(findOverlaps(key).map((o) => `${o.a}/${o.b}`))].sort();
  // T3/T4: 固定の追加ボタン（影と角丸）、T4/T7: 警告内の「再連携」ボタン、T10/T13: 空状態の同じ塊（中央揃えと文言）以外は重ならない
  assert.deepEqual(pairs, ["T10/T13", "T3/T4", "T4/T7"].sort());
});
