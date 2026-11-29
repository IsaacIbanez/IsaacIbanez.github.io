#!/usr/bin/env node
/**
 * Static build. No dependencies: `node scripts/build.mjs`.
 *
 *   data/site.js + data/photos.json  ->  dist/index.html (real, semantic HTML)
 *   src/                             ->  dist/ (copied as is)
 *
 * Flags
 *   --check    validate the content and exit without writing anything
 *   --drafts   include entries marked `draft: true` (local preview only)
 */

import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { prepare } from "./lib/checks.mjs";
import { imageSize } from "./lib/image-size.mjs";
import { render404, renderPage } from "./lib/render.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const outDir = path.join(root, "dist");

const args = new Set(process.argv.slice(2));
const checkOnly = args.has("--check");
const includeDrafts = args.has("--drafts");

const log = (message) => console.log(message);
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;

/** Short content hash, appended to CSS/JS URLs so browsers never serve a stale file. */
async function fingerprint(file) {
  const hash = createHash("sha256").update(await readFile(file)).digest("hex").slice(0, 10);
  return `${path.relative(srcDir, file).split(path.sep).join("/")}?v=${hash}`;
}

/** CNAME may contain comments in the repository; only a real domain is published. */
async function customDomain() {
  try {
    const lines = (await readFile(path.join(root, "CNAME"), "utf8"))
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));
    return lines[0] ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const started = Date.now();

  /* 1. Load the content. The query string defeats the module cache in dev. */
  const siteUrl = `${pathToFileURL(path.join(root, "data", "site.js")).href}?t=${started}`;
  const site = (await import(siteUrl)).default;
  const photos = JSON.parse(await readFile(path.join(root, "data", "photos.json"), "utf8"));

  /* 2. Validate. */
  const { content, gallery, errors, warnings } = await prepare({ site, photos, root, includeDrafts });
  for (const warning of warnings) log(`  warning  ${warning}`);
  if (errors.length) {
    for (const error of errors) console.error(`  error    ${error}`);
    console.error(`\nBuild stopped: ${errors.length} error${errors.length === 1 ? "" : "s"}.`);
    process.exit(1);
  }
  if (checkOnly) {
    log(`Content is valid (${warnings.length} warning${warnings.length === 1 ? "" : "s"}).`);
    return;
  }

  /* 3. Start from a clean dist/ and copy the static files. */
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await cp(srcDir, outDir, { recursive: true });

  /* 4. Measure the photos so the HTML can reserve their space. */
  for (const photo of gallery) {
    photo.size = await imageSize(path.join(srcDir, photo.thumb ?? photo.src)).catch(() => null);
    if (!photo.size) log(`  warning  Could not read the size of ${photo.src}; it will load without reserved space.`);
  }

  /* 5. Render the pages. */
  const assets = {
    css: await fingerprint(path.join(srcDir, "css", "main.css")),
    js: await fingerprint(path.join(srcDir, "js", "main.js")),
    scene: await fingerprint(path.join(srcDir, "js", "scene.js")),
  };
  const year = new Date().getFullYear();
  const { markup, sections } = renderPage({ site: content, gallery, assets, year });
  await writeFile(path.join(outDir, "index.html"), markup);
  await writeFile(path.join(outDir, "404.html"), render404({ site: content, assets }));

  /* 6. Crawler files and the optional custom domain. */
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.meta.url}sitemap.xml\n`);
  await writeFile(
    path.join(outDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.meta.url}</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`,
  );
  const domain = await customDomain();
  if (domain) await writeFile(path.join(outDir, "CNAME"), `${domain}\n`);

  /* 7. Report. */
  const sizes = await Promise.all(
    ["index.html", "css/main.css", "js/main.js", "js/scene.js"].map(async (file) => `${file} ${kb((await stat(path.join(outDir, file))).size)}`),
  );
  log(`Built dist/ in ${Date.now() - started} ms`);
  log(`  windows  ${sections.join("  ")}`);
  log(`  files    ${sizes.join("  ")}`);
  log(`  gallery  ${gallery.length} photo${gallery.length === 1 ? "" : "s"}${domain ? `\n  domain   ${domain}` : ""}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
