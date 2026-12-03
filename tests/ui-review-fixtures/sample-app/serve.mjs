// ui-review の動作確認用の静的サーバー。node serve.mjs [port] [dir] [--source-attr]
// port の既定は 5173。dir は配信するディレクトリ（cwd からの相対パス。省略時はこのファイルのディレクトリ）
// --source-attr を付けると、HTML の <body> 以降の各開始タグに data-insp-path="<cwd 相対パス>:<行>:<列>:<タグ>" を付けて配信する
// （code-inspector-plugin の模擬。ソース位置プラグインが入っているアプリの動作確認用）
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const SOURCE_ATTR = "data-insp-path";

// html の <body 以降の開始タグに、実際の行・列（1 始まり）の属性を付ける。script / style の中身・コメント・終了タグは触らない。
export function addSourceAttr(html, relPath) {
  const bodyAt = html.search(/<body[\s>]/i);
  if (bodyAt === -1) return html;
  const lineStarts = [0];
  for (let i = 0; i < html.length; i++) if (html[i] === "\n") lineStarts.push(i + 1);
  const posOf = (idx) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= idx) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: idx - lineStarts[lo] + 1 };
  };
  let out = html.slice(0, bodyAt);
  let i = bodyAt;
  while (i < html.length) {
    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      const stop = end === -1 ? html.length : end + 3;
      out += html.slice(i, stop);
      i = stop;
      continue;
    }
    const m = /^<([A-Za-z][A-Za-z0-9-]*)/.exec(html.slice(i, i + 64));
    if (!m) {
      out += html[i];
      i++;
      continue;
    }
    const tag = m[1];
    const { line, col } = posOf(i);
    out += `<${tag} ${SOURCE_ATTR}="${relPath}:${line}:${col}:${tag.toLowerCase()}"`;
    i += m[0].length;
    const lower = tag.toLowerCase();
    if (lower === "script" || lower === "style") {
      const close = html.toLowerCase().indexOf(`</${lower}`, i);
      const stop = close === -1 ? html.length : close;
      // 開始タグの残り（> まで）と中身をそのまま通す
      out += html.slice(i, stop);
      i = stop;
    }
  }
  return out;
}

const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
// /fonts/ は応答を遅らせる（読み込み前に撮ると代替フォントで描かれる状態を再現するため）
const FONT_DELAY_MS = 1500;

function start() {
  const here = dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const sourceAttr = args.includes("--source-attr");
  const positional = args.filter((a) => !a.startsWith("--"));
  const root = positional[1] ? resolve(positional[1]) : here;
  const port = Number(positional[0]) || 5173;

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
      if (sourceAttr && extname(file) === ".html") {
        const rel = relative(process.cwd(), file).split(sep).join("/");
        return res.end(addSourceAttr(readFileSync(file, "utf8"), rel));
      }
      res.end(readFileSync(file));
    };
    if (path.startsWith("/fonts/")) setTimeout(send, FONT_DELAY_MS);
    else send();
  }).listen(port, () => console.log(`http://localhost:${port}/${sourceAttr ? "（--source-attr）" : ""}`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) start();
