// ui-review の動作確認用の静的サーバー。node serve.mjs [port]（既定 5173）
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const port = Number(process.argv[2]) || 5173;

createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const file = join(root, path === "/" ? "index.html" : path.replace(/^\/+/, ""));
  if (!file.startsWith(root) || !existsSync(file) || file.endsWith("serve.mjs")) {
    res.statusCode = 404;
    return res.end("not found");
  }
  res.setHeader("content-type", types[extname(file)] || "application/octet-stream");
  res.end(readFileSync(file));
}).listen(port, () => console.log(`http://localhost:${port}/`));
