// node --test "tests/ui-review-metrics/*.test.mjs"
// measure.js は自己完結の関数式で、Node では DOM ごと動かせない。
// そこで measure.js の本文から絵文字の判定の定義行（`const EMOJI = /…/フラグ;`）を取り出して評価し、文字列に当てて確かめる。
// 定義行の形を変えたときは、この取り出しの正規表現も合わせて直す（見つからなければ下のテストが落ちる）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const measureSrc = readFileSync(join(root, "plugins/de-ai-ui/skills/ui-review/fixtures/measure.js"), "utf8");

const definition = measureSrc.match(/^\s*const EMOJI = (\/.+\/[a-z]*);\s*$/m);

test("measure.js に絵文字の判定の定義行がある", () => {
  assert.ok(definition, "measure.js の `const EMOJI = /…/フラグ;` の行が見つからない（テストの取り出しを直す）");
});

// 定義行の正規表現を評価する。g フラグの lastIndex を持ち越さないよう、数えるたびに作り直す
const count = (text) => {
  const re = new Function(`return ${definition[1]};`)();
  return (text.match(re) || []).length;
};

test("文字として表示される記号（© ® ™ ↗）は数えない", () => {
  for (const ch of ["©", "®", "™", "↗"]) assert.equal(count(ch), 0, `${ch} を数えている`);
  assert.equal(count("© ® ™ ↗"), 0);
});

test("GOV.UK のフッター相当の文字列は数えない", () => {
  assert.equal(count("© Crown copyright"), 0);
  assert.equal(count("Open Government Licence v3.0 © Crown copyright ↗"), 0);
});

test("絵文字として表示される文字（✨ 🚀 📊 🏠）は数える", () => {
  for (const ch of ["✨", "🚀", "📊", "🏠"]) assert.equal(count(ch), 1, `${ch} を数えていない`);
  assert.equal(count("✨🚀📊🏠"), 4);
});

test("FE0F が付いた ⚙️ は数える", () => {
  assert.equal(count("⚙️"), 1);
  assert.equal(count("❤️"), 1);
});

test("FE0F の無い文字表示が既定の文字（⚙ ❤ ☀ ✔ ▶ ↩）は数えない", () => {
  for (const ch of ["⚙", "❤", "☀", "✔", "▶", "↩"]) {
    assert.equal(count(ch), 0, `U+${ch.codePointAt(0).toString(16).toUpperCase()} を数えている`);
  }
});

test("FE0F の有無で ⚙ の数え方が分かれる", () => {
  assert.equal(count("⚙"), 0);
  assert.equal(count("⚙️"), 1);
});

// 見本アプリの index.html の本文（script と style を除く）に当てる
const bodyOf = (app) =>
  readFileSync(join(root, "tests/ui-review-fixtures", app, "index.html"), "utf8").replace(
    /<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,
    "",
  );

test("careful-app の利用者のメモの 🍜 🎂 は数える", () => {
  assert.equal(count(bodyOf("careful-app")), 2);
});

test("sample-app は絵文字を含まない（I1 は超えにならない）", () => {
  assert.equal(count(bodyOf("sample-app")), 0);
});
