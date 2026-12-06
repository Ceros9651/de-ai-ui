import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { parseReport, extractLocations, normalizePath } from "./lib/parse-report.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const sample = readFileSync(join(here, "testdata", "report-ai.md"), "utf8");
const S = "tests/ui-review-fixtures/sample-app/";

test("返却フォーマットどおりのレポートから F / D のカテゴリと位置を取り出す", () => {
  const r = parseReport(sample);
  assert.equal(r.ok, true);
  assert.deepEqual(r.findings.map((f) => [f.id, f.category]), [["F1", "グラデ・影"], ["F2", "均一な余白と中央寄せ"], ["F3", "コントラスト"]]);
  assert.deepEqual(r.findings[0].locations, [
    { file: S + "styles.css", lines: [13, 13] },
    { file: S + "index.html", lines: [11, 11] },
    { file: S + "styles.css", lines: [18, 18] },
  ]);
  assert.deepEqual(r.dropped.map((d) => [d.id, d.title]), [["D1", "「支出を追加」の角丸"]]);
  assert.deepEqual(r.dropped[0].locations, [{ file: S + "styles.css", lines: [27, 27] }]);
});

test("path:line:col・path:line-line・./・\\ を正規化する。案や影響範囲の行の位置は拾わない", () => {
  const r = parseReport(sample);
  assert.deepEqual(r.findings[1].locations, [
    { file: S + "styles.css", lines: [10, 10] },
    { file: S + "index.html", lines: [25, 25] },
  ]);
  assert.deepEqual(r.findings[2].locations[0], { file: S + "styles.css", lines: [21, 22] });
  // F1 の「影響範囲: styles.css:13」「案」の位置は症状・原因箇所ではないので増えない
  assert.equal(r.findings[0].locations.length, 3);
});

test("絶対パスはリポジトリ直下からの相対にする", () => {
  assert.deepEqual(extractLocations("C:\\repo\\a\\b.css:3:4, /x/y/c.html:7", "C:\\repo"), [
    { file: "a/b.css", lines: [3, 3] },
    { file: "x/y/c.html", lines: [7, 7] },
  ]);
  assert.equal(normalizePath("./a/b.css"), "a/b.css");
});

test("指摘が0件で「なし」のレポートは成功（F が空）", () => {
  const r = parseReport("## 指摘（重大度スコア順）\nなし\n\n## 落とした指摘\nなし\n");
  assert.deepEqual(r, { ok: true, findings: [], dropped: [] });
});

test("節の無い壊れたレポートはパース失敗", () => {
  assert.equal(parseReport("エラーで中断しました").ok, false);
  assert.equal(parseReport("").ok, false);
  assert.equal(parseReport("## 落とした指摘\n### D1: x\n").ok, false);
});
