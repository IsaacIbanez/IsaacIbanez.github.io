#!/usr/bin/env node
/**
 * Local development server. No dependencies: `node scripts/dev.mjs`.
 *
 * Builds the site, serves dist/ on http://localhost:5173 and rebuilds when a
 * file in data/ or src/ changes. Open pages reload themselves through a
 * server-sent events channel that only exists here, never in production.
 *
 * Flags
 *   --no-watch   serve the current build without watching (used by `npm run preview`)
 *   --drafts     forwarded to the build: include entries marked `draft: true`
 *   --port=8080  listen on another port
 */

import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "dist");

const args = process.argv.slice(2);
const watching = !args.includes("--no-watch");
const buildArgs = args.filter((arg) => arg === "--drafts");
const port = Number(args.find((arg) => arg.startsWith("--port="))?.split("=")[1] ?? process.env.PORT ?? 5173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

/** Injected into served HTML only. It is an external file, so the CSP still holds. */
const RELOAD_CLIENT = 'new EventSource("/__reload").onmessage = () => location.reload();';

const clients = new Set();

/** Runs the real build in a child process so data/site.js is always read fresh. */
function build() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(root, "scripts", "build.mjs"), ...buildArgs], { stdio: "inherit" });
    child.on("exit", (code) => resolve(code === 0));
  });
}

async function serve(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (url.pathname === "/__reload") {
    response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
    response.write("retry: 500\n\n");
    clients.add(response);
    request.on("close", () => clients.delete(response));
    return;
  }
  if (url.pathname === "/__reload.js") {
    response.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
    response.end(RELOAD_CLIENT);
    return;
  }

  // Resolve inside dist/ only: a crafted path must not escape the folder.
  let file = path.normalize(path.join(outDir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(outDir)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
  } catch {
    file = path.join(outDir, "404.html");
    response.statusCode = 404;
  }

  try {
    let body = await readFile(file);
    const type = TYPES[path.extname(file)] ?? "application/octet-stream";
    if (watching && type.startsWith("text/html")) {
      body = body.toString("utf8").replace("</body>", '<script src="/__reload.js"></script>\n</body>');
    }
    response.writeHead(response.statusCode, { "Content-Type": type, "Cache-Control": "no-store" });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": TYPES[".txt"] }).end("Not found");
  }
}

await build();

createServer(serve).listen(port, () => {
  console.log(`\nServing dist/ at http://localhost:${port}${watching ? " (watching data/ and src/)" : ""}`);
});

if (watching) {
  let timer = null;
  let running = false;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (running) return rebuild();
      running = true;
      const ok = await build();
      running = false;
      if (ok) for (const client of clients) client.write("data: reload\n\n");
    }, 120);
  };
  for (const dir of ["data", "src", "scripts/lib"]) {
    watch(path.join(root, dir), { recursive: true }, rebuild);
  }
  try {
    watch(path.join(root, "CNAME"), rebuild);
  } catch {
    /* No CNAME file: nothing to watch. */
  }
}
