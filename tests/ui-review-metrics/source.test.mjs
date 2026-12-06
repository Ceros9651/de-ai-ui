// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSourceValue, formatToRegex, locateSources } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

const CODE = "{file}:{line}:{col}:{tag}";
const VUE = "{file}:{line}:{col}";

// 一時ディレクトリを cwd 相当にして、10行のファイルを2つ置く
const cwd = mkdtempSync(join(tmpdir(), "source-test-"));
mkdirSync(join(cwd, "src"), { recursive: true });
mkdirSync(join(cwd, "apps/web/src"), { recursive: true });
const ten = Array.from({ length: 10 }, (_, i) => `line ${i + 1}`).join("\n");
writeFileSync(join(cwd, "src/a.tsx"), ten);
writeFileSync(join(cwd, "src/A.vue"), ten);
writeFileSync(join(cwd, "apps/web/src/b.tsx"), ten);
test.after(() => rmSync(cwd, { recursive: true, force: true }));

const opts = (extra = {}) => ({ cwd, ...extra });
const fails = (fn, message) => assert.throws(fn, (e) => e.message === message);

test("code-inspector 形式", () => {
  assert.deepEqual(parseSourceValue("src/a.tsx:9:5:div", CODE, opts()), { file: "src/a.tsx", line: 9 });
});

test("vue-inspector 形式（タグ無し）", () => {
  assert.deepEqual(parseSourceValue("src/A.vue:3:1", VUE, opts()), { file: "src/A.vue", line: 3 });
});

test("Windows の絶対パス（コロンを含む）を cwd 相対に直す", () => {
  const abs = join(cwd, "src", "a.tsx");
  assert.deepEqual(parseSourceValue(`${abs}:4:2:span`, CODE, opts()), { file: "src/a.tsx", line: 4 });
});

test("cwd の外の絶対パスは解釈できない", () => {
  const outside = join(tmpdir(), "elsewhere", "x.tsx").replace(/\\/g, "/");
  assert.throws(() => parseSourceValue(`${outside}:1:1:div`, CODE, opts()), /リポジトリの外/);
});

test("パスの基準を前置する", () => {
  assert.deepEqual(parseSourceValue("src/b.tsx:2:1:div", CODE, opts({ base: "apps/web/" })), { file: "apps/web/src/b.tsx", line: 2 });
});

test("先頭 / は root 相対としてパスの基準を前置する", () => {
  assert.deepEqual(parseSourceValue("/src/b.tsx:2:1:div", CODE, opts({ base: "apps/web" })), { file: "apps/web/src/b.tsx", line: 2 });
});

test("書式に合わない値", () => {
  fails(() => parseSourceValue("src/a.tsx", CODE, opts()), "書式に合わない");
  fails(() => parseSourceValue("src/a.tsx:x:5:div", CODE, opts()), "書式に合わない");
});

test("存在しないファイル", () => {
  fails(() => parseSourceValue("src/none.tsx:1:1:div", CODE, opts()), "ファイルが無い");
});

test("行がファイルの行数を超える・0", () => {
  fails(() => parseSourceValue("src/a.tsx:11:1:div", CODE, opts()), "行が範囲外");
  fails(() => parseSourceValue("src/a.tsx:0:1:div", CODE, opts()), "行が範囲外");
  assert.deepEqual(parseSourceValue("src/a.tsx:10:1:div", CODE, opts()), { file: "src/a.tsx", line: 10 });
});

test("書式に {file} と {line} が無いとエラー", () => {
  assert.throws(() => formatToRegex("{line}"), /書式には/);
});

test("locateSources: 段数 0 と 2、要素なし、属性なし、書式不一致", () => {
  const data = {
    pageCount: 7,
    results: {
      "S1-F1": { found: true, value: "src/a.tsx:3:1:div", depth: 0 },
      "S2-F1": { found: true, value: "src/a.tsx:5:1:div", depth: 2 },
      "S3-F2": { found: false, reason: "要素なし" },
      "S6": { found: false, reason: "セレクタが不正" },
      "S4-F2": { found: true, value: null, depth: 0 },
      "S5-F3": { found: true, value: "broken", depth: 0 },
    },
  };
  const out = locateSources(data, { format: CODE, cwd });
  assert.match(out, /\| S1-F1 \| src\/a\.tsx:3 \| data属性 \| — \|/);
  assert.match(out, /\| S2-F1 \| src\/a\.tsx:5 \| data属性・祖先（2段上） \| — \|/);
  assert.match(out, /\| S3-F2 \| — \| grep が必要 \| 要素なし \|/);
  assert.match(out, /\| S4-F2 \| — \| grep が必要 \| 属性なし \|/);
  assert.match(out, /\| S5-F3 \| — \| grep が必要 \| 書式に合わない \|/);
  assert.match(out, /\| S6 \| — \| grep が必要 \| セレクタが不正 \|/);
  assert.match(out, /ソース位置: data属性 1 \/ data属性・祖先 1 \/ grep 4（ページの属性 7 件）/);
  assert.doesNotMatch(out, /属性が1件も無い/);
});

test("locateSources: pageCount 0 なら警告行", () => {
  const out = locateSources({ pageCount: 0, results: { "S1-F1": { found: true, value: null, depth: 0 } } }, { format: CODE, cwd });
  assert.match(out, /^ページに属性が1件も無い/);
  assert.match(out, /grep 1（ページの属性 0 件）/);
});
