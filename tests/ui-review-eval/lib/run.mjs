// 見本ごとに serve.mjs を起動し、ui-reviewer を N 回当ててレポートを保存する
import { spawn, execFileSync } from "node:child_process";
import { createServer, get } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { loadKeys, ROOT } from "./answer-key.mjs";
import { RESULTS_DIR } from "./score.mjs";

export const SERVE = "tests/ui-review-fixtures/sample-app/serve.mjs";
export const TMP_DIR = ".ui-review-tmp";

export function buildPrompt({ key, url, pluginRoot }) {
  return [
    "mode: review",
    `screen: ${key.screen} (${url})`,
    `主なファイル: ${key.files.join(", ")}`,
    "",
    "これは ui-reviewer の精度評価の実行です。次の条件で、mode: review のレポートを返してください。",
    "- 手順9「プレビュー撮影と崩れ確認」は省略する（検出・反証・採点・案作成は定義どおり行う）。「対象」のプレビューの行には「評価のため省略」と書く",
    "- 次のファイル・ディレクトリは読まない（答えや過去の結果が書いてあるため）: tests/ui-review-fixtures/*/README.md、tests/ui-review-fixtures/*/answer-key.json、tests/ui-review-eval/、openspec/changes/ 以下の evaluation.md",
    "- calibration/ 以下は、上の「主なファイル」に書いたもの以外を読まない（見本の生成の記録と、どの群の画面かの対応が書いてあるため）",
    "- Bash でコマンドを書くとき、${CLAUDE_PLUGIN_ROOT} は使わず、次の絶対パスを直接書く（変数展開を含むコマンドは評価の権限設定で拒否されるため）: " + pluginRoot,
    "- 撮影と計測の URL は、この入力に書いた URL（上の screen の括弧の中）だけを使う。project.md の URL（5173・5174 など）は使わない。接続できない URL を探さない",
    "- Bash は、絶対パスの `node <metrics.mjs のパス> <サブコマンド> <引数>` の1コマンドだけを使う。パイプ（|）、&&・;、変数（$）、リダイレクト（>）は使わない（許可リストに合わず拒否される）",
    "- ユーザーには質問しない。最終メッセージは、返却フォーマットのレポート本文だけにする（前置き・後書きを付けない）",
  ].join("\n");
}

export function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

function waitFor200(url, tries = 50) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      get(url, (res) => { res.resume(); if (res.statusCode === 200) resolve(); else retry(n); }).on("error", () => retry(n));
    };
    const retry = (n) => (n >= tries ? reject(new Error(`${url} が 200 を返さない`)) : setTimeout(() => attempt(n + 1), 100));
    attempt(0);
  });
}

// 既定のサーバー起動。戻り値: { url, stop() }
export async function startServer(key, { root = ROOT } = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, [join(root, SERVE), String(port), ...key.serve.args], { cwd: root, stdio: "ignore" });
  const url = `http://localhost:${port}/`;
  try { await waitFor200(url); } catch (e) { child.kill(); throw e; }
  return { url, stop: () => child.kill() };
}

export const winQuote = (a) => (/[s()*&|<>^"%]/.test(a) ? `"${String(a).replace(/"/g, '\\"')}"` : a);

// 既定の claude 呼び出し。戻り値: { ok, text, costUsd, error }
export function spawnClaude({ prompt, model, maxBudgetUsd, cwd = ROOT, timeoutMs = 30 * 60 * 1000 }) {
  const args = ["-p", "--agent", "de-ai-ui:ui-reviewer", "--output-format", "json", "--permission-mode", "dontAsk",
    "--allowed-tools", "Read", "Grep", "Glob", "Bash(node *)", "WebSearch", "WebFetch", "mcp__plugin_de-ai-ui_playwright__*"];
  if (model) args.push("--model", model);
  if (maxBudgetUsd) args.push("--max-budget-usd", String(maxBudgetUsd));
  return new Promise((resolve) => {
    // Windows の claude は npm の .cmd なので shell 経由で起動する。cmd.exe は改行・空白で引数を切るため、
    // プロンプトは標準入力で渡し、残りの引数はクォートする
    const win = process.platform === "win32";
    const child = spawn("claude", win ? args.map(winQuote) : args, { cwd, shell: win, stdio: ["pipe", "pipe", "pipe"] });
    child.stdin.on("error", () => {});
    child.stdin.end(prompt);
    let out = "", err = "";
    const timer = setTimeout(() => { child.kill(); }, timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(timer); resolve({ ok: false, error: `claude を起動できない: ${e.message}` }); });
    child.on("close", (code) => {
      clearTimeout(timer);
      let j = null;
      try { j = JSON.parse(out); } catch { /* 下で扱う */ }
      if (j && typeof j.result === "string" && !j.is_error && j.result.trim()) resolve({ ok: true, text: j.result, costUsd: j.total_cost_usd ?? null, raw: out });
      else resolve({ ok: false, costUsd: j?.total_cost_usd ?? null, raw: out, error: j?.result || j?.subtype || err.trim() || `claude が終了コード ${code} で終了し、レポートが無い` });
    });
  });
}

function git(args, root) {
  try { return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim(); } catch { return null; }
}

function tmpHasFiles(root) {
  const p = join(root, TMP_DIR);
  return existsSync(p) && readdirSync(p).length > 0;
}

function clearTmp(root) {
  const p = join(root, TMP_DIR);
  if (existsSync(p)) for (const f of readdirSync(p)) rmSync(join(p, f), { recursive: true, force: true });
}

export async function runEval({
  label, runs = 3, model = null, only = [], maxBudgetUsd = null, cleanTmp = false,
  resultsDir = RESULTS_DIR, root = ROOT, fixturesDir, keyRoot, deps = {}, log = console.log,
}) {
  const start = deps.startServer ?? ((k) => startServer(k, { root }));
  const claude = deps.spawnClaude ?? ((o) => spawnClaude({ ...o, cwd: root }));
  const now = deps.now ?? (() => new Date());
  if (!label || /[\\/]/.test(label)) throw new Error("--label にはラベル名（スラッシュを含まない）を指定する");
  if (!Number.isInteger(runs) || runs < 1) throw new Error("--runs は 1 以上の整数");
  const labelDir = join(resultsDir, label);
  if (existsSync(labelDir)) throw new Error(`ラベル ${label} は既にある（${labelDir}）。上書きしないので、別のラベルにするか手で消す`);
  if (tmpHasFiles(root) && !cleanTmp) throw new Error(`${TMP_DIR}/ に中身がある（作業中のファイルかもしれない）。消してよければ --clean-tmp を付ける`);
  const keys = loadKeys({ ...(fixturesDir ? { fixturesDir } : {}), ...(keyRoot ? { root: keyRoot } : {}), only });
  if (keys.length === 0) throw new Error("対象の見本が無い（answer-key.json のある見本が無い、または --fixture の名前が違う）");

  const meta = {
    label, model, runs,
    commit: git(["rev-parse", "HEAD"], root),
    dirty: git(["status", "--porcelain"], root) ? true : false,
    hashes: {},
    startedAt: now().toISOString(), finishedAt: null,
    fixtures: {},
  };
  for (const f of [
    "plugins/de-ai-ui/agents/ui-reviewer.md",
    "plugins/de-ai-ui/skills/ui-review/anti-patterns.md",
    "plugins/de-ai-ui/skills/ui-review/reviewer/review.md",
    "plugins/de-ai-ui/skills/ui-review/spec-requirements.md",
  ]) {
    const p = join(root, f);
    meta.hashes[f] = existsSync(p) ? sha256File(p) : null;
  }
  mkdirSync(labelDir, { recursive: true });

  for (const k of keys) {
    const dir = join(labelDir, k.name);
    mkdirSync(dir, { recursive: true });
    meta.fixtures[k.name] = [];
    let server;
    try { server = await start(k.key); }
    catch (e) {
      for (let n = 1; n <= runs; n++) { writeFileSync(join(dir, `run-${n}.error.txt`), `サーバーを起動できない: ${e.message}\n`); meta.fixtures[k.name].push({ run: n, ok: false }); }
      continue;
    }
    try {
      for (let n = 1; n <= runs; n++) {
        clearTmp(root);
        const t0 = Date.now();
        log(`[${k.name}] run ${n}/${runs} ...`);
        const r = await claude({ prompt: buildPrompt({ key: k.key, url: server.url, pluginRoot: join(root, "plugins", "de-ai-ui").replaceAll("\\", "/") }), model, maxBudgetUsd });
        // 実際に使われたモデル（--model を省いたときは CLI の既定。既定が何かは、ここで確かめる）
        let models = [];
        try { models = Object.keys(JSON.parse(r.raw ?? "{}").modelUsage ?? {}); } catch { /* 記録できなくても続ける */ }
        const entry = { run: n, ok: !!r.ok, seconds: Math.round((Date.now() - t0) / 1000), costUsd: r.costUsd ?? null, models };
        // 費用の内訳（usage・modelUsage）を確かめられるように、CLI の JSON 出力をそのまま残す
        if (r.raw) writeFileSync(join(dir, `run-${n}.claude.json`), r.raw);
        if (r.ok) writeFileSync(join(dir, `run-${n}.md`), r.text.endsWith("\n") ? r.text : r.text + "\n");
        else writeFileSync(join(dir, `run-${n}.error.txt`), `${r.error ?? "不明な失敗"}\n`);
        meta.fixtures[k.name].push(entry);
        log(`[${k.name}] run ${n}: ${r.ok ? "保存" : "失敗 — " + String(r.error).split("\n")[0]}`);
      }
    } finally { server.stop(); }
  }
  meta.finishedAt = now().toISOString();
  writeFileSync(join(labelDir, "meta.json"), JSON.stringify(meta, null, 2) + "\n");
  return { labelDir, meta };
}
