// 場面別・mode 別に分けた指示ファイルの参照先が存在することを確かめる（PBI-30）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN = fileURLToPath(new URL("../../plugins/de-ai-ui/", import.meta.url));
const read = (p) => readFileSync(join(PLUGIN, p), "utf8");
const list = (dir) => readdirSync(join(PLUGIN, dir)).map((f) => `${dir}/${f}`);

// 読み込み時に ${CLAUDE_PLUGIN_ROOT} が展開される本体と、Read で読むので展開されない分割先
const ENTRIES = ["skills/ui-review/SKILL.md", "agents/ui-reviewer.md"];
const PARTS = [
  ...list("skills/ui-review/steps"),
  ...list("skills/ui-review/reviewer"),
  "skills/ui-review/spec-requirements.md",
];

const refs = (text) =>
  [...text.matchAll(/(?:\$\{CLAUDE_PLUGIN_ROOT\}|<PLUGIN>)\/([A-Za-z0-9_./-]+)/g)].map((m) => m[1]);

test("指示ファイルが指すプラグイン内のファイルがすべて存在する", () => {
  const missing = [];
  for (const file of [...ENTRIES, ...PARTS]) {
    for (const ref of refs(read(file))) {
      if (!existsSync(join(PLUGIN, ref))) missing.push(`${file} → ${ref}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("ui-reviewer の定義が4つの mode のファイルを指している", () => {
  const found = refs(read("agents/ui-reviewer.md"));
  for (const mode of ["review", "verify", "capture", "seed-references"]) {
    assert.ok(found.includes(`skills/ui-review/reviewer/${mode}.md`), `${mode} の指示が無い`);
  }
});

test("SKILL.md が場面別の3ファイルを指している", () => {
  const found = refs(read("skills/ui-review/SKILL.md"));
  for (const name of ["setup", "file", "verify"]) {
    assert.ok(found.includes(`skills/ui-review/steps/${name}.md`), `steps/${name}.md の指示が無い`);
  }
});

test("分割先のファイルは展開されない ${CLAUDE_PLUGIN_ROOT} を使わない", () => {
  assert.deepEqual(PARTS.filter((f) => read(f).includes("${CLAUDE_PLUGIN_ROOT}")), []);
  for (const entry of ENTRIES) assert.match(read(entry), /`<PLUGIN>` は `\$\{CLAUDE_PLUGIN_ROOT\}` を指す/);
});
