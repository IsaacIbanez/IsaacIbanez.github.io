/**
 * Content preparation and validation.
 *
 * `prepare()` drops drafts, validates data/site.js and data/photos.json and
 * returns what the renderer needs plus two lists: `errors` (the build stops)
 * and `warnings` (the build continues and prints them).
 */

import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";

/** Colour emoji, or any character forced into emoji presentation. */
const EMOJI = /\p{Emoji_Presentation}|\uFE0F/u;

const IMAGE_EXT = /\.(jpe?g|png|webp|avif|gif|svg)$/i;

const exists = (file) => access(file).then(() => true, () => false);

/** Keep published entries only (or everything when previewing drafts). */
function published(list, includeDrafts) {
  const items = Array.isArray(list) ? list : [];
  return includeDrafts ? items : items.filter((item) => !item?.draft);
}

export async function prepare({ site, photos, root, includeDrafts = false }) {
  const errors = [];
  const warnings = [];
  const srcDir = path.join(root, "src");

  /* --- Required basics ------------------------------------------------ */
  const required = [
    ["meta.url", site?.meta?.url],
    ["meta.title", site?.meta?.title],
    ["meta.description", site?.meta?.description],
    ["person.firstName", site?.person?.firstName],
    ["person.lastName", site?.person?.lastName],
    ["person.prompt.user", site?.person?.prompt?.user],
    ["person.prompt.host", site?.person?.prompt?.host],
  ];
  for (const [key, value] of required) {
    if (!value) errors.push(`data/site.js: "${key}" is required.`);
  }
  if (errors.length) return { errors, warnings };

  if (!/^https?:\/\/.+\/$/.test(site.meta.url)) {
    errors.push('data/site.js: "meta.url" must be an absolute URL ending in "/".');
  }

  /* --- Drafts --------------------------------------------------------- */
  let drafts = 0;
  const filter = (list) => {
    const kept = published(list, includeDrafts);
    drafts += (list?.length ?? 0) - kept.length;
    return kept;
  };

  const content = {
    ...site,
    education: { ...site.education, items: filter(site.education?.items) },
    experience: { ...site.experience, items: filter(site.experience?.items) },
    projects: { ...site.projects, items: filter(site.projects?.items) },
    skills: {
      ...site.skills,
      groups: filter(site.skills?.groups).filter((group) => group.items?.length),
    },
    certifications: { ...site.certifications, items: filter(site.certifications?.items) },
  };

  if (drafts && !includeDrafts) {
    warnings.push(
      `${drafts} draft entr${drafts === 1 ? "y" : "ies"} in data/site.js left out. ` +
        "Fill them in and delete `draft: true` to publish.",
    );
  }
  if (includeDrafts) warnings.push("Drafts are included in this build (--drafts). Do not deploy it.");

  /* --- Projects ------------------------------------------------------- */
  const ids = new Set();
  for (const project of content.projects.items) {
    if (!project.id || !project.name || !project.summary) {
      errors.push(`data/site.js: every project needs "id", "name" and "summary" (${project.name ?? project.id ?? "unnamed"}).`);
    }
    if (ids.has(project.id)) errors.push(`data/site.js: duplicated project id "${project.id}".`);
    ids.add(project.id);
  }

  /* --- Links ---------------------------------------------------------- */
  for (const link of site.links ?? []) {
    if (!link.url || !link.label || !link.id) {
      errors.push('data/site.js: every link needs "id", "label" and "url".');
    } else if (/your-handle|example\.com/i.test(link.url)) {
      warnings.push(`The ${link.label} link still points to a placeholder (${link.url}).`);
    }
  }

  /* --- Photos --------------------------------------------------------- */
  const gallery = [];
  if (!Array.isArray(photos)) {
    errors.push("data/photos.json must be an array of photos.");
  } else {
    for (const [index, photo] of photos.entries()) {
      const where = `data/photos.json, item ${index + 1}`;
      if (!photo.src) {
        errors.push(`${where}: "src" is required.`);
        continue;
      }
      if (!photo.alt || !photo.alt.trim()) {
        errors.push(`${where}: "alt" is required (describe the picture for people who cannot see it).`);
      }
      for (const key of ["src", "thumb"]) {
        if (photo[key] && !(await exists(path.join(srcDir, photo[key])))) {
          errors.push(`${where}: file not found at src/${photo[key]}.`);
        }
      }
      gallery.push(photo);
    }

    const placeholders = gallery.filter((photo) => /placeholder-/i.test(photo.src)).length;
    if (placeholders) {
      warnings.push(`${placeholders} sample photo${placeholders === 1 ? "" : "s"} still in the gallery (data/photos.json).`);
    }

    // Files dropped in the folder but not listed yet: almost always an oversight.
    const photoDir = path.join(srcDir, "assets", "photos");
    if (await exists(photoDir)) {
      const listed = new Set(gallery.flatMap((photo) => [photo.src, photo.thumb]).filter(Boolean));
      const files = (await readdir(photoDir)).filter((file) => IMAGE_EXT.test(file));
      const unlisted = files.filter((file) => !listed.has(`assets/photos/${file}`));
      if (unlisted.length) {
        warnings.push(`Not listed in data/photos.json: ${unlisted.join(", ")}.`);
      }
    }
  }

  /* --- House rule: no emojis ------------------------------------------ */
  const texts = [
    ["data/site.js", JSON.stringify(site)],
    ["data/photos.json", JSON.stringify(photos)],
  ];
  for (const file of ["README.md", "src/css/main.css", "src/js/main.js", "src/js/scene.js", "scripts/lib/render.mjs"]) {
    const full = path.join(root, file);
    if (await exists(full)) texts.push([file, await readFile(full, "utf8")]);
  }
  for (const [file, text] of texts) {
    const match = text.match(EMOJI);
    if (match) errors.push(`${file}: emoji found ("${match[0]}"). This project does not use emojis.`);
  }

  return { content, gallery, errors, warnings };
}
