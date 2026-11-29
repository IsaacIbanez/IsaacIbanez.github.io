/**
 * HTML renderers.
 *
 * One function per section, in page order. They receive the content from
 * data/site.js (already validated by checks.mjs) and return markup built
 * with the `html` tag, which escapes every interpolated value.
 *
 * A section that has nothing to show returns null and is left out of both
 * the page and the status bar.
 */

import { createHash } from "node:crypto";
import { html, inline, raw, tidy } from "./html.mjs";

/** Typefaces. To self-host them, drop this constant and add @font-face rules to main.css. */
const FONT_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400..600&family=JetBrains+Mono:wght@400..800&display=swap";

/** Runs before first paint so the hero can start in its animated state. */
const BOOT_SCRIPT = 'document.documentElement.classList.add("js");';

/* ==========================================================================
   Small helpers
   ========================================================================== */

/** "2026-12" -> "Dec 2026", "2025" -> "2025" (in the site language). */
function formatDate(value, lang) {
  const [year, month] = String(value).split("-");
  if (!month) return year;
  return new Intl.DateTimeFormat(lang, { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(year), Number(month) - 1, 1)),
  );
}

/** <time> range such as "Mar 2026 – Jul 2026" or "Dec 2026 – Present". */
function period(start, end, site) {
  const { lang } = site.meta;
  const from = html`<time datetime="${start}">${formatDate(start, lang)}</time>`;
  const to = end
    ? html`<time datetime="${end}">${formatDate(end, lang)}</time>`
    : html`${site.labels.present}`;
  return html`${from} &ndash; ${to}`;
}

/** The shell prompt: isaac@htb:~$ */
function ps1(site) {
  const { user, host } = site.person.prompt;
  return html`<span class="ps1"><span class="ps1__who">${user}@${host}</span><span class="ps1__sep">:</span><span class="ps1__path">~</span><span class="ps1__sym">$</span></span>`;
}

/** A decorative command line. Hidden from assistive tech: the output is the content. */
function commandLine(site, command, attrs = "") {
  return html`<p class="cmdline" aria-hidden="true"${raw(attrs)}>${ps1(site)} <span class="cmd" data-cmd>${command}</span></p>`;
}

/** Shared wrapper for every section after the hero. */
function section({ id, title, layout = "split", intro = "", body }) {
  return html`
<section class="section section--${layout}" id="${id}" aria-labelledby="${id}-title" data-window>
  <div class="container section__grid">
    <header class="section__head">
      <h2 class="section__title" id="${id}-title"><span class="section__path" aria-hidden="true">~/</span>${title}</h2>
      ${intro}
    </header>
    <div class="section__body">
      ${body}
    </div>
  </div>
</section>`;
}

const repoLabel = (url) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/* ==========================================================================
   Status bar (tmux-style navigation)
   ========================================================================== */

function statusBar(site, windows) {
  const { person, labels } = site;
  return html`
<header class="tmux" data-tmux>
  <nav class="tmux__nav" aria-label="${labels.sections}">
    <span class="tmux__session" aria-hidden="true">[${person.prompt.user}]</span>
    <button class="tmux__toggle" type="button" aria-expanded="false" aria-controls="tmux-windows" data-tmux-toggle hidden>
      <span class="visually-hidden">${labels.sectionList}: </span><span data-tmux-current>0:${windows[0].nav}</span><span aria-hidden="true">*</span>
    </button>
    <ol class="tmux__windows" id="tmux-windows">
      ${windows.map(
        (win, index) => html`
      <li><a href="#${win.id}" data-window-link="${win.id}"${raw(index === 0 ? ' aria-current="location"' : "")}><span class="tmux__idx" aria-hidden="true">${index}:</span>${win.nav}</a></li>`,
      )}
    </ol>
  </nav>
  <p class="tmux__status" aria-hidden="true"><span>"${person.prompt.host}"</span> <span data-clock data-tz="${person.timezone}" data-city="${person.city}">${person.city}</span></p>
</header>`;
}

/* ==========================================================================
   3D scene (decorative, drawn by src/js/scene.js)
   ========================================================================== */

/** A fixed layer behind the page. It stays invisible unless WebGL starts. */
function scene(site) {
  if (!site.scene?.enabled) return "";
  return html`
<div class="scene" aria-hidden="true" data-scene data-shapes="${JSON.stringify(site.scene.shapes ?? {})}">
  <canvas class="scene__canvas"></canvas>
  <div class="scene__hud bbox" data-scene-hud>
    <p class="scene__label"><span data-scene-name>${(site.person.handle ?? "").toLowerCase()}</span>.pts <span class="scene__count" data-scene-count></span></p>
  </div>
</div>`;
}

/* ==========================================================================
   Hero
   ========================================================================== */

function hero(site) {
  const { person, hero: copy, links } = site;
  const [first, ...rest] = person.headline;

  return html`
<section class="hero" id="top" aria-labelledby="hero-name" data-window data-terminal>
  <div class="container hero__inner">
    <div class="term-step">
      ${commandLine(site, copy.commands.name)}
      <h1 class="hero__name" id="hero-name">${person.firstName} <span class="hero__last">${person.lastName}</span></h1>
      <p class="hero__headline">${first}${rest.map(
        (part) => html` <span class="hero__part"><span class="hero__pipe" aria-hidden="true">|</span><span class="visually-hidden">,</span> ${part}</span>`,
      )}</p>
    </div>

    <div class="term-step" data-step>
      ${commandLine(site, copy.commands.intro)}
      <div class="term-out">
        <p class="hero__intro">${inline(copy.intro)}</p>
      </div>
    </div>

    <div class="term-step" data-step>
      ${commandLine(site, copy.commands.links)}
      <div class="term-out">
        <ul class="hero__links">
          ${links.map(
            (link) => html`
          <li><a href="${link.url}"${raw(/^https?:/.test(link.url) ? ' rel="me noopener noreferrer"' : "")}><span class="hero__link-name">${link.label.toLowerCase()}</span> <span class="hero__link-arrow" aria-hidden="true">-&gt;</span> <span class="hero__link-target">${link.display}</span></a></li>`,
          )}
        </ul>
      </div>
    </div>

    <p class="cmdline cmdline--idle" aria-hidden="true" data-idle>${ps1(site)} <span class="cursor" data-cursor></span></p>
  </div>
</section>`;
}

/* ==========================================================================
   About
   ========================================================================== */

function about(site) {
  const { about: copy } = site;
  if (!copy?.paragraphs?.length) return null;
  return {
    id: "about",
    nav: copy.nav,
    markup: section({
      id: "about",
      title: copy.title,
      body: html`<div class="prose" data-reveal>${copy.paragraphs.map((text) => html`<p>${inline(text)}</p>`)}</div>`,
    }),
  };
}

/* ==========================================================================
   Education
   ========================================================================== */

function education(site) {
  const { education: copy } = site;
  if (!copy?.items?.length) return null;
  return {
    id: "education",
    nav: copy.nav,
    markup: section({
      id: "education",
      title: copy.title,
      body: copy.items.map(
        (item) => html`
      <article class="entry" data-reveal>
        <p class="entry__period">${period(item.start, item.end, site)}</p>
        <h3 class="entry__title">${item.degree}</h3>
        <p class="entry__org">${item.school}</p>
        ${item.coursework?.length
          ? html`
        <div class="entry__extra">
          <h4 class="entry__label">${item.courseworkLabel}</h4>
          <ul class="ls">${item.coursework.map((course) => html`<li>${course}</li>`)}</ul>
        </div>`
          : ""}
      </article>`,
      ),
    }),
  };
}

/* ==========================================================================
   Experience (timeline, newest first)
   ========================================================================== */

function experience(site) {
  const { experience: copy, labels } = site;
  if (!copy?.items?.length) return null;
  return {
    id: "experience",
    nav: copy.nav,
    markup: section({
      id: "experience",
      title: copy.title,
      body: html`
      <ol class="timeline">
        ${copy.items.map(
          (item) => html`
        <li class="timeline__item${item.end ? "" : " timeline__item--current"}" data-reveal>
          <p class="entry__period">${period(item.start, item.end, site)}${item.end ? "" : html` <span class="state">${labels.current}</span>`}</p>
          <h3 class="entry__title">${item.role}</h3>
          <p class="entry__org">${item.org}${item.location ? html`, ${item.location}` : ""}</p>
          ${item.bullets?.length ? html`<ul class="bullets">${item.bullets.map((text) => html`<li>${inline(text)}</li>`)}</ul>` : ""}
        </li>`,
        )}
      </ol>`,
    }),
  };
}

/* ==========================================================================
   Projects
   ========================================================================== */

/**
 * Schematic for the featured project. Top: a projected dot pattern that dips
 * wherever the tread has a groove. Bottom: the profile recovered from it,
 * with one groove framed as a detection and its depth marked.
 * Every row reuses one path; the dots are a dashed, round-capped stroke.
 */
function treadScanFigure() {
  const grooves = [[66, 108], [196, 252], [330, 372], [446, 486]];
  const profile = (depth) => {
    let d = "M8 0";
    for (const [a, b] of grooves) {
      d += ` L${a - 4} 0 C${a + 2} 0 ${a + 2} ${depth} ${a + 8} ${depth} L${b - 8} ${depth} C${b - 2} ${depth} ${b - 2} 0 ${b + 4} 0`;
    }
    return `${d} L512 0`;
  };
  const rows = Array.from({ length: 7 }, (_, i) => html`<use href="#tread-row" y="${50 + i * 26}"/>`);

  return html`
<svg class="tread" viewBox="0 0 520 340" aria-hidden="true" focusable="false">
  <defs>
    <path id="tread-row" d="${profile(13)}"/>
    <path id="tread-profile" d="${profile(42)}"/>
    <clipPath id="tread-clip"><rect x="184" y="26" width="80" height="296"/></clipPath>
  </defs>
  <g class="tread__dots">${rows}</g>
  <use class="tread__profile" href="#tread-profile" y="262"/>
  <g clip-path="url(#tread-clip)">
    <g class="tread__dots tread__dots--hit">${rows}</g>
    <use class="tread__profile tread__profile--hit" href="#tread-profile" y="262"/>
  </g>
  <path class="tread__box" d="M184 40 V26 H198 M250 26 H264 V40 M264 308 V322 H250 M198 322 H184 V308"/>
  <text class="tread__label" x="184" y="16">tread depth</text>
  <path class="tread__dim" d="M276 262 H290 M283 262 V304 M276 304 H290"/>
  <text class="tread__label tread__label--dim" x="298" y="288">d</text>
</svg>`;
}

const FIGURES = {
  "tread-scan": {
    svg: treadScanFigure,
    caption: "Schematic: the projected dots follow the tread surface (top), which gives the profile and the depth of each groove (bottom).",
  },
};

/** Before/after bars drawn to scale. The numbers are real text; the bars are decoration. */
function benchmark(data) {
  const max = Math.max(...data.rows.map((row) => row.value));
  const best = Math.min(...data.rows.map((row) => row.value));
  return html`
<figure class="bench">
  <figcaption class="bench__caption">${data.caption}</figcaption>
  <dl class="bench__rows">
    ${data.rows.map((row) => {
      const width = Math.max(1.2, (row.value / max) * 100).toFixed(2);
      return html`
    <div class="bench__row${row.value === best ? " bench__row--best" : ""}">
      <dt>${row.label}</dt>
      <dd>
        <svg class="bench__bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="${width}" height="4"/></svg>
        <span class="bench__value">${row.approx ? "~" : ""}${row.value} ${data.unit}</span>
      </dd>
    </div>`;
    })}
  </dl>
  ${data.note ? html`<p class="bench__note">${data.note}</p>` : ""}
</figure>`;
}

/** "Ann, Bob, Cy". A member is a plain name or { name, url } to link a profile. */
function teamList(team) {
  return team.map((member, index) => {
    const { name, url } = typeof member === "string" ? { name: member } : member;
    const who = url ? html`<a href="${url}" rel="noopener noreferrer">${name}</a>` : name;
    return html`${index ? ", " : ""}${who}`;
  });
}

function projectMeta(project, labels) {
  return html`
<dl class="project__meta">
  ${project.team?.length ? html`<div><dt>${labels.team}</dt><dd>${teamList(project.team)}</dd></div>` : ""}
  ${project.stack?.length
    ? html`<div><dt>${labels.stack}</dt><dd><ul class="tags">${project.stack.map((tech) => html`<li>${tech}</li>`)}</ul></dd></div>`
    : ""}
</dl>
${project.repo
  ? html`<p class="project__repo"><a href="${project.repo}" rel="noopener noreferrer"><span class="visually-hidden">${labels.source}: </span>${repoLabel(project.repo)}</a></p>`
  : ""}`;
}

function award(project) {
  if (!project.award) return "";
  const tone = project.awardTone === "secondary" ? "secondary" : "primary";
  return html`<p class="award award--${tone}">${project.award}</p>`;
}

/** Names the project's 3D formation for scene.js. */
const stepShape = (project) => (project.shape ? html` data-shape="${project.shape}"` : "");

function featuredProject(project, labels) {
  const figure = FIGURES[project.figure];
  return html`
<article class="project project--featured bbox${figure ? " project--has-figure" : ""}" id="project-${project.id}"${stepShape(project)} data-reveal>
  ${award(project)}
  <div class="project__main">
    <h3 class="project__name">${project.name}</h3>
    ${project.context ? html`<p class="project__context">${project.context}</p>` : ""}
    <p class="project__summary">${inline(project.summary)}</p>
    ${project.highlights?.length
      ? html`
    <dl class="project__highlights">
      ${project.highlights.map((item) => html`<div><dt>${item.term}</dt><dd>${inline(item.text)}</dd></div>`)}
    </dl>`
      : ""}
    ${projectMeta(project, labels)}
  </div>
  ${figure
    ? html`
  <figure class="project__figure">
    ${figure.svg()}
    <figcaption>${figure.caption}</figcaption>
  </figure>`
    : ""}
</article>`;
}

function projectCard(project, labels) {
  return html`
<li class="project-grid__item"${stepShape(project)} data-reveal>
  <article class="project bbox bbox--quiet" id="project-${project.id}">
    ${award(project)}
    <h3 class="project__name">${project.name}</h3>
    ${project.context ? html`<p class="project__context">${project.context}</p>` : ""}
    <p class="project__summary">${inline(project.summary)}</p>
    ${project.benchmark ? benchmark(project.benchmark) : ""}
    <div class="project__foot">
      ${projectMeta(project, labels)}
    </div>
  </article>
</li>`;
}

function projects(site) {
  const { projects: copy, labels } = site;
  if (!copy?.items?.length) return null;
  const featured = copy.items.find((item) => item.featured);
  const others = copy.items.filter((item) => item !== featured);
  return {
    id: "projects",
    nav: copy.nav,
    markup: section({
      id: "projects",
      title: copy.title,
      layout: "wide",
      // With the scene on, wide screens give each project a scroll step of
      // its own (see "Project steps" in main.css).
      body: html`
      <div class="projects"${raw(site.scene?.enabled ? " data-steps" : "")}>
        ${featured ? featuredProject(featured, labels) : ""}
        ${others.length
          ? html`<ul class="project-grid" data-count="${Math.min(others.length, 3)}">${others.map((item) => projectCard(item, labels))}</ul>`
          : ""}
      </div>`,
    }),
  };
}

/* ==========================================================================
   Photography
   ========================================================================== */

function photography(site, gallery) {
  const { photography: copy, labels } = site;
  if (!gallery?.length) return null;
  return {
    id: "photography",
    nav: copy.nav,
    markup: section({
      id: "photography",
      title: copy.title,
      layout: "gallery",
      intro: copy.intro ? html`<p class="section__intro">${inline(copy.intro)}</p>` : "",
      body: html`
      <ul class="gallery" data-gallery>
        ${gallery.map((photo, index) => {
          const size = photo.size ? raw(` width="${photo.size.width}" height="${photo.size.height}"`) : "";
          return html`
        <li class="photo" data-reveal>
          <figure>
            <a class="photo__link" href="${photo.src}" data-photo="${index}" data-caption="${photo.caption ?? ""}" data-location="${photo.location ?? ""}">
              <span class="visually-hidden">${labels.openPhoto}: </span>
              <img src="${photo.thumb ?? photo.src}"${size} alt="${photo.alt}" loading="lazy" decoding="async">
            </a>
            ${photo.caption || photo.location
              ? html`
            <figcaption class="photo__caption">
              ${photo.caption ? html`<span class="photo__text">${photo.caption}</span>` : ""}
              ${photo.location ? html`<span class="photo__location">${photo.location}</span>` : ""}
            </figcaption>`
              : ""}
          </figure>
        </li>`;
        })}
      </ul>
      ${copy.rights ? html`<p class="gallery__rights">${copy.rights}</p>` : ""}`,
    }),
  };
}

/** Modal viewer. It only works with JavaScript; without it the thumbnails link to the files. */
function lightbox(site, gallery) {
  if (!gallery?.length) return "";
  const { labels } = site;
  return html`
<dialog class="lightbox" id="lightbox" aria-label="${labels.photoViewer}" data-lightbox>
  <div class="lightbox__bar">
    <p class="lightbox__count" aria-live="polite"><span data-lb-index>1</span> / <span data-lb-total>${gallery.length}</span></p>
    <button class="lightbox__button" type="button" data-lb-close>${labels.close} <kbd aria-hidden="true">esc</kbd></button>
  </div>
  <figure class="lightbox__figure">
    <img class="lightbox__image" data-lb-image alt="">
    <figcaption class="lightbox__caption">
      <span data-lb-caption></span>
      <span class="photo__location" data-lb-location></span>
    </figcaption>
  </figure>
  <div class="lightbox__nav">
    <button class="lightbox__button" type="button" data-lb-prev><span aria-hidden="true">&lt;-</span> ${labels.previous}</button>
    <button class="lightbox__button" type="button" data-lb-next>${labels.next} <span aria-hidden="true">-&gt;</span></button>
  </div>
</dialog>`;
}

/* ==========================================================================
   Skills
   ========================================================================== */

function skills(site) {
  const { skills: copy } = site;
  if (!copy?.groups?.length) return null;
  return {
    id: "skills",
    nav: copy.nav,
    markup: section({
      id: "skills",
      title: copy.title,
      body: html`
      <dl class="skills" data-reveal>
        ${copy.groups.map(
          (group) => html`
        <div class="skills__row">
          <dt>${group.label}</dt>
          <dd><ul class="ls">${group.items.map((item) => html`<li>${item}</li>`)}</ul></dd>
        </div>`,
        )}
      </dl>`,
    }),
  };
}

/* ==========================================================================
   Certifications
   ========================================================================== */

function certifications(site) {
  const { certifications: copy } = site;
  if (!copy?.items?.length) return null;
  return {
    id: "certifications",
    nav: copy.nav,
    markup: section({
      id: "certifications",
      title: copy.title,
      body: copy.items.map(
        (item) => html`
      <article class="entry" data-reveal>
        ${item.start
          ? html`<p class="entry__period">${period(item.start, item.end, site)}</p>`
          : item.status
            ? html`<p class="entry__period">${item.status}</p>`
            : ""}
        <h3 class="entry__title">${item.name}</h3>
        <p class="entry__org">${item.issuer}</p>
      </article>`,
      ),
    }),
  };
}

/* ==========================================================================
   Contact (terminal-style footer)
   ========================================================================== */

function contact(site, year) {
  const { contact: copy, links, labels, person } = site;
  return html`
<footer class="contact" id="contact" aria-labelledby="contact-title" data-window>
  <div class="container section__grid">
    <header class="section__head">
      <h2 class="section__title" id="contact-title"><span class="section__path" aria-hidden="true">~/</span>${copy.title}</h2>
    </header>
    <div class="section__body">
      <div class="contact__term" data-reveal>
        ${commandLine(site, copy.command)}
        ${copy.note ? html`<p class="contact__note">${inline(copy.note)}</p>` : ""}
        <dl class="contact__list">
          ${links.map(
            (link) => html`
          <div class="contact__row">
            <dt>${link.label.toLowerCase()}</dt>
            <dd>
              <a href="${link.url}"${raw(/^https?:/.test(link.url) ? ' rel="me noopener noreferrer"' : "")}>${link.display}</a>
              ${link.copy
                ? html`<button class="copy" type="button" data-copy="${link.display}" data-copied="${labels.copied}" hidden>${labels.copy}</button>`
                : ""}
            </dd>
          </div>`,
          )}
        </dl>
        <p class="cmdline" aria-hidden="true">${ps1(site)} <span class="cmd">exit</span></p>
      </div>
      <p class="contact__colophon">&copy; ${year} ${person.firstName} ${person.lastName}. ${copy.colophon}</p>
      <p class="visually-hidden" role="status" data-copy-status></p>
    </div>
  </div>
</footer>`;
}

/* ==========================================================================
   <head>
   ========================================================================== */

const sha256 = (text) => `sha256-${createHash("sha256").update(text).digest("base64")}`;

/** Self-hosted assets plus Google Fonts, nothing else. */
function contentSecurityPolicy() {
  return [
    "default-src 'self'",
    `script-src 'self' '${sha256(BOOT_SCRIPT)}'`,
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'self'",
    "form-action 'none'",
    "object-src 'none'",
  ].join("; ");
}

/** schema.org description of the person, for search engines. */
function jsonLd(site) {
  const { person, meta, links, education: edu, experience: exp } = site;
  const current = exp?.items?.find((item) => !item.end);
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: `${person.firstName} ${person.lastName}`,
    url: meta.url,
    description: meta.description,
    jobTitle: current?.role,
    worksFor: current ? { "@type": "Organization", name: current.org } : undefined,
    alumniOf: edu?.items?.[0] ? { "@type": "CollegeOrUniversity", name: edu.items[0].school } : undefined,
    sameAs: links
      .filter((link) => /^https?:/.test(link.url) && !/your-handle/.test(link.url))
      .map((link) => link.url),
  };
  // "<" is escaped so the data can never close the <script> element early.
  return raw(JSON.stringify(data).replace(/</g, "\\u003c"));
}

function head(site, { title, description, assets, base = "", indexable = true }) {
  const { meta, person } = site;
  const image = new URL(meta.ogImage, meta.url).href;
  return html`
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
${meta.csp ? html`<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy()}">` : ""}
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="${meta.themeColor}">
<meta name="author" content="${person.firstName} ${person.lastName}">
${indexable
  ? html`<link rel="canonical" href="${meta.url}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${meta.url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`
  : html`<meta name="robots" content="noindex">`}
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONT_STYLESHEET}">
<link rel="stylesheet" href="${base}${assets.css}">
<script>${raw(BOOT_SCRIPT)}</script>
<script src="${base}${assets.js}" defer></script>
${assets.scene ? html`<script src="${base}${assets.scene}" defer></script>` : ""}`;
}

/* ==========================================================================
   Pages
   ========================================================================== */

/** index.html */
export function renderPage({ site, gallery, assets, year }) {
  const sections = [
    about(site),
    education(site),
    experience(site),
    projects(site),
    photography(site, gallery),
    skills(site),
    certifications(site),
  ].filter(Boolean);

  const windows = [
    { id: "top", nav: site.hero.nav },
    ...sections.map(({ id, nav }) => ({ id, nav })),
    { id: "contact", nav: site.contact.nav },
  ];

  const page = html`<!doctype html>
<html lang="${site.meta.lang}">
<head>
${head(site, { title: site.meta.title, description: site.meta.description, assets: { ...assets, scene: site.scene?.enabled ? assets.scene : null } })}
<script type="application/ld+json">${jsonLd(site)}</script>
</head>
<body>
<a class="skip-link" href="#main">${site.labels.skipLink}</a>
${scene(site)}
${statusBar(site, windows)}
<main id="main" tabindex="-1">
${hero(site)}
${sections.map((item) => item.markup)}
</main>
${contact(site, year)}
${lightbox(site, gallery)}
</body>
</html>`;

  return { markup: tidy(page), sections: windows.map((win) => win.nav) };
}

/** 404.html. GitHub Pages serves it for any unknown path, so asset URLs are absolute. */
export function render404({ site, assets }) {
  const base = new URL(site.meta.url).pathname;
  const { labels } = site;
  const page = html`<!doctype html>
<html lang="${site.meta.lang}">
<head>
${head(site, {
  title: `404 — ${labels.notFoundTitle}`,
  description: labels.notFoundText,
  assets: { ...assets, scene: null },
  base,
  indexable: false,
})}
</head>
<body class="not-found">
<main id="main" class="container not-found__inner">
  ${commandLine(site, "cd ./this-page")}
  <h1 class="not-found__title">404</h1>
  <p class="not-found__text">bash: cd: ./this-page: ${labels.notFoundText}</p>
  <p class="cmdline">${ps1(site)} <a class="cmd" href="${base}">cd ~</a><span class="visually-hidden"> (${labels.notFoundLink})</span> <span class="cursor"></span></p>
</main>
</body>
</html>`;
  return tidy(page);
}
