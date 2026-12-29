// Optional: serve the program folder over http://localhost:8765 (zero dependencies, Node 18+).
// Not required: index.html works from file:// too. Useful for embedded browsers that block file:// scripts.
//   node scripts/serve-guide.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] || 8765);
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".md": "text/plain",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".yaml": "text/plain", ".yml": "text/plain", ".cs": "text/plain", ".ps1": "text/plain" };

createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = normalize(join(root, p));
    if (!file.startsWith(root) || /[\\/](\.env|appsettings\.Local\.json)$/.test(file)) { res.writeHead(403).end(); return; }
    if (!(await stat(file)).isFile()) throw new Error();
    res.writeHead(200, { "content-type": (types[extname(file)] || "application/octet-stream") + "; charset=utf-8" });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end("not found"); }
}).listen(port, "127.0.0.1", () => console.log(`Guide: http://localhost:${port}/`));
