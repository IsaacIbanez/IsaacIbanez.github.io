#!/usr/bin/env node
/**
 * Photo preparation: `npm run photos`.
 *
 *   photos-inbox/*            ->  src/assets/photos/<name>.jpg         (viewer, full resolution)
 *                                 src/assets/photos/<name>-thumb.webp  (grid, 800 px wide)
 *                                 data/photos.json                     (one entry per photo)
 *
 * Drop the camera originals in photos-inbox/ (it is not published and not
 * versioned) and run the command. Each photo is rotated as the camera
 * recorded it and converted to sRGB. The viewer gets the photo at its full
 * resolution, re-encoded at high quality; only the grid uses a smaller copy. The camera's metadata is
 * dropped, so no GPS position or serial number ever reaches the site; the
 * only thing written back is the author and the copyright notice from
 * `photography.rights` in data/site.js.
 *
 * The command is safe to repeat: photos that are already prepared are
 * skipped (use --force to redo them), entries already in data/photos.json
 * keep their texts, and entries whose file has disappeared are removed.
 * New entries start with an empty "alt": fill it in, the build insists.
 *
 * This is the only script with a dependency (sharp, a devDependency). The
 * site and its build still need nothing: run `npm install` once before
 * using this command.
 */

import { access, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inbox = path.join(root, "photos-inbox");
const outDir = path.join(root, "src", "assets", "photos");
const dataFile = path.join(root, "data", "photos.json");

const FULL_QUALITY = 90; // JPEG quality of the photo opened in the viewer (never resized)
const THUMB_WIDTH = 800; // width of the photo shown in the grid
const SOURCES = /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i;

const force = process.argv.includes("--force");
const exists = (file) => access(file).then(() => true, () => false);
const kb = (bytes) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} kB`);

/** "DSC_0450_01.jpg" -> "dsc-0450-01" */
const slug = (file) =>
  path
    .parse(file)
    .name.normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function main() {
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.error("This command needs sharp. Run `npm install` once and try again.");
    process.exit(1);
  }

  // Author and copyright notice embedded in every file.
  const site = (await import(pathToFileURL(path.join(root, "data", "site.js")).href)).default;
  const author = `${site.person.firstName} ${site.person.lastName}`;
  const exif = { IFD0: { Artist: author, Copyright: site.photography?.rights ?? `© ${author}. All rights reserved.` } };

  await mkdir(inbox, { recursive: true });
  await mkdir(outDir, { recursive: true });

  const files = (await readdir(inbox)).filter((file) => SOURCES.test(file)).sort();
  const entries = JSON.parse(await readFile(dataFile, "utf8").catch(() => "[]"));
  let prepared = 0;

  for (const file of files) {
    const name = slug(file);
    const full = `assets/photos/${name}.jpg`;
    const thumb = `assets/photos/${name}-thumb.webp`;
    const fullPath = path.join(root, "src", full);
    const thumbPath = path.join(root, "src", thumb);

    if (force || !(await exists(fullPath)) || !(await exists(thumbPath))) {
      try {
        // rotate() applies the EXIF orientation; metadata is dropped by default.
        const source = sharp(path.join(inbox, file), { failOn: "none" }).rotate();
        await source
          .clone()
          .withExif(exif)
          .jpeg({ quality: FULL_QUALITY, mozjpeg: true })
          .toFile(fullPath);
        await source
          .clone()
          .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
          .withExif(exif)
          .webp({ quality: 78 })
          .toFile(thumbPath);
        prepared += 1;
        console.log(`  prepared  ${file}  ->  ${name}.jpg ${kb((await stat(fullPath)).size)}, thumb ${kb((await stat(thumbPath)).size)}`);
      } catch (error) {
        console.error(`  skipped   ${file}: ${error.message}`);
        continue;
      }
    }

    if (!entries.some((entry) => entry.src === full)) {
      entries.push({ src: full, thumb, alt: "", caption: "", location: "" });
    }
  }

  // Entries whose file is gone (for example the sample frames) are dropped.
  const kept = [];
  for (const entry of entries) {
    if (await exists(path.join(root, "src", entry.src))) kept.push(entry);
    else console.log(`  removed   ${entry.src} from data/photos.json (file not found)`);
  }

  await writeFile(dataFile, `${JSON.stringify(kept, null, 2)}\n`);

  const missingAlt = kept.filter((entry) => !entry.alt?.trim()).length;
  console.log(`${prepared} photo${prepared === 1 ? "" : "s"} prepared, ${kept.length} in the gallery.`);
  if (!files.length) console.log("photos-inbox/ is empty: drop your originals there and run this again.");
  if (missingAlt) console.log(`${missingAlt} entr${missingAlt === 1 ? "y needs" : "ies need"} an "alt" text in data/photos.json.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
