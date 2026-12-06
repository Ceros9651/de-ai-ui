// /ui-review の撮影用 Playwright MCP の起動スクリプト（プラグインの .mcp.json から呼ぶ）。
//   node playwright.mjs <利用者のプロジェクトのディレクトリ>
// <プロジェクト>/.ui-review/project.md の固定日時を読み、その日時で時計を止め、撮影用の関数（window.__uiReview）を定義する init script を付けて起動する。
// stdout は MCP の通信に使うので、このスクリプトの出力は stderr にだけ書く。
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUiReviewInitScript, readClock } from "./clock.mjs";

const log = (message) => process.stderr.write(`[de-ai-ui playwright] ${message}\n`);

// ${CLAUDE_PROJECT_DIR} が置換されなかった場合は、起動した場所を使う
const arg = process.argv[2];
const projectDir = resolve(arg && !arg.startsWith("${") ? arg : process.cwd());

let settings = null;
try {
  settings = readFileSync(join(projectDir, ".ui-review", "project.md"), "utf8");
} catch (error) {
  if (error.code !== "ENOENT") log(`project.md を読めません: ${error.message}`);
}

const { iso, warning } = readClock(settings);
if (warning) log(warning);

// 撮影用の固定関数（安定化・計測・プレビュー注入・ソース位置の読み取り）と日付固定を、1つの init script にまとめる。
// ページには window.__uiReview として事前に定義されるので、ui-reviewer は関数名だけを呼ぶ。
const fixtureDir = fileURLToPath(new URL("../skills/ui-review/fixtures/", import.meta.url));
const readFixture = (name) => readFileSync(join(fixtureDir, name), "utf8");
const fixtures = {
  freezeClock: readFixture("freeze-clock.js"),
  stabilize: readFixture("stabilize.js"),
  measure: readFixture("measure.js"),
  injectPreview: readFixture("inject-preview.js"),
  locateSource: readFixture("locate-source.js"),
};
const workDir = mkdtempSync(join(tmpdir(), "de-ai-ui-"));
const initScript = join(workDir, "ui-review-init.js");
writeFileSync(initScript, buildUiReviewInitScript(fixtures, iso));
process.on("exit", () => rmSync(workDir, { recursive: true, force: true }));

// スクショの filename を「プロジェクト直下基準」とする ui-reviewer.md の前提はこのバージョンで確認済み。
// 更新するときは README の「Playwright MCP のバージョンを更新する」の手順で確認する。
const PLAYWRIGHT_MCP_VERSION = "0.0.86";

const args = [
  `@playwright/mcp@${PLAYWRIGHT_MCP_VERSION}`,
  "--isolated",
  "--output-dir", join(projectDir, ".ui-review-tmp"),
  "--init-script", initScript,
];
const options = { cwd: projectDir, stdio: "inherit" };
// Windows の npx は .cmd なのでシェル経由で起動する。パスの空白に備えて引数を引用符で囲む
const child = process.platform === "win32"
  ? spawn(["npx", ...args.map((a) => `"${a}"`)].join(" "), { ...options, shell: true })
  : spawn("npx", args, options);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => child.kill(signal));
child.on("error", (error) => {
  log(`npx を起動できません: ${error.message}`);
  process.exit(1);
});
child.on("exit", (code) => process.exit(code ?? 1));
