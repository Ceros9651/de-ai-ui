// ui-review の動作確認用の静的サーバー。node serve.mjs [port] [dir]
// port の既定は 5173。dir は配信するディレクトリ（cwd からの相対パス。省略時はこのファイルのディレクトリ）
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = process.argv[3] ? resolve(process.argv[3]) : here;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
// /fonts/ は応答を遅らせる（読み込み前に撮ると代替フォントで描かれる状態を再現するため）
const FONT_DELAY_MS = 1500;
const port = Number(process.argv[2]) || 5173;

if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`not a directory: ${root}`);
  process.exit(1);
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = resolve(join(root, path === "/" ? "index.html" : path.replace(/^\/+/, "")));
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile() || file.endsWith("serve.mjs")) {
    res.statusCode = 404;
    return res.end("not found");
  }
  const send = () => {
    res.setHeader("content-type", types[extname(file)] || "application/octet-stream");
    res.end(readFileSync(file));
  };
  if (path.startsWith("/fonts/")) setTimeout(send, FONT_DELAY_MS);
  else send();
}).listen(port, () => console.log(`http://localhost:${port}/`));
