#!/usr/bin/env node
// 較正用の計測。screens.json の各画面を mobile・desktop で開き、/ui-review の撮影と同じ条件で measure.js を実行して
// data/<group>/<id>-<vp>.json に保存する（ネットワークと Playwright が要る。集計は rates.mjs）。
//
//   cd calibration && npm install && npx playwright install chromium   # 初回だけ
//   node collect.mjs [--group good|ai] [--id <id> ...]
//
// 失敗した画面は理由を stderr に出して続け、最後に失敗があれば終了コード 1。
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DEFAULT_ISO, buildUiReviewInitScript } from "../plugins/de-ai-ui/mcp/clock.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "../plugins/de-ai-ui/skills/ui-review/fixtures");
const read = (name) => readFileSync(join(fixtureDir, name), "utf8");

const argv = process.argv.slice(2);
const opt = (name) => argv.flatMap((a, i) => (a === name ? [argv[i + 1]] : []));
const [group] = opt("--group");
const ids = opt("--id");

const config = JSON.parse(readFileSync(join(here, "screens.json"), "utf8"));
// skipCollect の画面（PBI-27 の評価用の良い画面の写し）は計測しない
const screens = config.screens.filter((s) => !s.skipCollect && (!group || s.group === group) && (ids.length === 0 || ids.includes(s.id)));
if (screens.length === 0) {
  console.error("対象の画面が無い（--group / --id を確かめる）");
  process.exit(1);
}

// /ui-review の撮影と同じ init script（時計の固定と window.__uiReview）
const initScript = buildUiReviewInitScript(
  {
    freezeClock: read("freeze-clock.js"),
    stabilize: read("stabilize.js"),
    measure: read("measure.js"),
    injectPreview: read("inject-preview.js"),
    locateSource: read("locate-source.js"),
  },
  DEFAULT_ISO
);

const { chromium } = await import("playwright");
const browser = await chromium.launch();
let failed = 0;
for (const s of screens) {
  const target = s.url ?? pathToFileURL(resolve(here, s.file)).href;
  if (s.file && !existsSync(resolve(here, s.file))) {
    console.error(`${s.id}: ファイルが無い（${s.file}）`);
    failed++;
    continue;
  }
  for (const [vpName, [width, height]] of Object.entries(config.viewports)) {
    const context = await browser.newContext({ viewport: { width, height } });
    try {
      await context.addInitScript(initScript);
      const page = await context.newPage();
      await page.goto(target, { waitUntil: "load", timeout: 45000 });
      await page.evaluate(() => window.__uiReview.stabilize());
      const data = await page.evaluate(() => window.__uiReview.measure());
      if (!data || !data.meta || !data.elements || data.elements.count === 0) throw new Error("計測値が空");
      const out = { source: s.url ? { url: s.url } : { file: s.file }, measuredAt: new Date().toISOString(), viewport: { name: vpName, width, height }, ...data };
      const dir = join(here, "data", s.group);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${s.id}-${vpName}.json`), JSON.stringify(out, null, 2) + "\n");
      console.log(`${s.id} ${vpName}: 要素 ${data.elements.count}`);
    } catch (e) {
      console.error(`${s.id} ${vpName}: ${e.message.split("\n")[0]}`);
      failed++;
    } finally {
      await context.close();
    }
  }
}
await browser.close();
if (failed) {
  console.error(`失敗 ${failed} 件`);
  process.exit(1);
}
