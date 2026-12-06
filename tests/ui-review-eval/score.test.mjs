import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scoreLabel, formatSummary, compareSummaries } from "./lib/score.mjs";
import { main } from "./score.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const td = (n) => join(here, "testdata", n);

function makeResults() {
  const dir = mkdtempSync(join(tmpdir(), "res-"));
  const put = (label, meta, files) => {
    mkdirSync(join(dir, label), { recursive: true });
    writeFileSync(join(dir, label, "meta.json"), JSON.stringify(meta));
    for (const [rel, src] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, label, rel)), { recursive: true });
      if (src.startsWith("@")) copyFileSync(td(src.slice(1)), join(dir, label, rel)); else writeFileSync(join(dir, label, rel), src);
    }
  };
  put("before", { model: "m1", runs: 3 }, {
    "sample-app/run-1.md": "@report-ai.md", "sample-app/run-2.md": "@report-ai.md", "sample-app/run-3.error.txt": "timeout\nstack",
    "careful-app/run-1.md": "@report-careful.md", "careful-app/run-2.md": "## 指摘\nなし\n\n## 落とした指摘\nなし\n", "careful-app/run-3.md": "@report-careful.md",
  });
  put("after", { model: "m2", runs: 2 }, {
    "sample-app/run-1.md": "@report-ai.md", "sample-app/run-2.md": "@report-ai.md",
    "careful-app/run-1.md": "## 指摘\nなし\n\n## 落とした指摘\nなし\n", "careful-app/run-2.md": "## 指摘\nなし\n\n## 落とした指摘\nなし\n",
  });
  return dir;
}

test("score: AI 版は再現率 100%、丁寧版は罠 T3 が 2/3 で誤検出、D の T8 は数えない、未分類が出る", () => {
  const resultsDir = makeResults();
  const s = scoreLabel("before", { resultsDir });
  const ai = s.fixtures["sample-app"];
  assert.equal(ai.runsOk, 2);
  assert.equal(ai.runsTotal, 3);
  assert.match(ai.failed[0].reason, /実行の失敗: timeout/);
  assert.equal(ai.categories["グラデ・影"].recall.mean, 1);
  assert.equal(ai.categories["均一な余白と中央寄せ"].recall.mean, 1);
  assert.deepEqual(ai.unclassified.map((u) => u.id), ["F3", "F3"]); // 補足文のコントラスト
  const c = s.fixtures["careful-app"];
  const t3 = c.items.find((i) => i.id === "T3");
  assert.deepEqual([t3.hits, t3.runs], [2, 3]);
  const t8 = c.items.find((i) => i.id === "T8");
  assert.deepEqual([t8.hits, t8.droppedOnly], [0, 2]);
  assert.equal(c.categories["飾りアイコン"].fpRate.mean, 0);
  assert.ok(Math.abs(c.categories["グラデ・影"].fpRate.mean - 1 / 3) < 1e-9);
  assert.deepEqual(c.unclassified.map((u) => [u.run, u.id]), [[1, "F2"], [3, "F2"]]);
  assert.equal(c.stability.everyRunRate, 0);
  // summary.json が書かれ、同じ入力で同じ内容になる
  const j1 = readFileSync(join(resultsDir, "before", "summary.json"), "utf8");
  scoreLabel("before", { resultsDir });
  assert.equal(readFileSync(join(resultsDir, "before", "summary.json"), "utf8"), j1);
  assert.equal(JSON.parse(j1).model, "m1");
});

test("表示: カテゴリ別の表・ぶれ・未分類の一覧が出る", () => {
  const text = formatSummary(scoreLabel("before", { resultsDir: makeResults(), write: false }));
  assert.match(text, /■ sample-app（成功 2\/3 回）/);
  assert.match(text, /失敗: run-3: 実行の失敗: timeout/);
  assert.match(text, /グラデ・影\s+100%/);
  assert.match(text, /未分類の指摘（2 件/);
  assert.match(text, /T3\s+罠\s+グラデ・影\s+2\/3/);
});

test("compare: カテゴリ別の前後と差。モデル・回数が違えば警告を表の前に出す", () => {
  const resultsDir = makeResults();
  const a = scoreLabel("before", { resultsDir, write: false });
  const b = scoreLabel("after", { resultsDir, write: false });
  const { warnings, text } = compareSummaries(a, b);
  assert.ok(warnings.some((w) => /モデルが違う: before=m1 \/ after=m2/.test(w)));
  assert.ok(warnings.some((w) => /回数が違う/.test(w)));
  assert.ok(text.indexOf("警告:") < text.indexOf("before → after"));
  assert.match(text, /グラデ・影\s+—\s+—\s+—\s+33%\s+0%\s+-33pt/); // 誤検出率が下がる
});

test("CLI: score / compare / 引数の誤り", () => {
  const resultsDir = makeResults();
  const logs = [], errs = [];
  const io = { log: (m) => logs.push(m), error: (m) => errs.push(m) };
  assert.equal(main(["score", "before", "--results-dir", resultsDir], io), 0);
  assert.equal(main(["compare", "before", "after", "--results-dir", resultsDir], io), 0);
  assert.equal(main(["score", "nolabel", "--results-dir", resultsDir], io), 1);
  assert.equal(main(["bogus"], io), 2);
  assert.match(logs[0], /ラベル: before/);
  assert.match(errs[0], /ラベル nolabel の結果が無い/);
});
