/**
 * Tiny HTML templating helpers.
 *
 * `html` is a tagged template that escapes every interpolated value unless it
 * was produced by another `html` call or wrapped in `raw()`. Content from
 * data/site.js is therefore escaped by default and cannot break the markup.
 */

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape a value for use in HTML text or attribute values. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

/** Marks a string as trusted markup that must not be escaped again. */
class Raw {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}

export const raw = (value) => new Raw(String(value));

function stringify(value) {
  if (value === null || value === undefined || value === false || value === true) return "";
  if (value instanceof Raw) return value.value;
  if (Array.isArray(value)) return value.map(stringify).join("");
  return esc(value);
}

/** Tagged template: html`<p>${userText}</p>` */
export function html(strings, ...values) {
  let out = "";
  strings.forEach((chunk, i) => {
    out += chunk;
    if (i < values.length) out += stringify(values[i]);
  });
  return new Raw(out);
}

/** Only these URL schemes are allowed in links written inside paragraphs. */
const SAFE_URL = /^(https?:\/\/|mailto:|#|\.{0,2}\/)/i;

/**
 * Minimal inline formatting for paragraphs in data/site.js:
 *   `code`            -> <code>code</code>
 *   [label](url)      -> <a href="url">label</a>
 * Everything else is escaped.
 */
export function inline(text) {
  let out = esc(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
    if (!SAFE_URL.test(url)) return match;
    const external = /^https?:/i.test(url) ? ' rel="noopener noreferrer"' : "";
    return `<a href="${url}"${external}>${label}</a>`;
  });
  return new Raw(out);
}

/** Collapse the indentation noise left by nested template literals. */
export function tidy(markup) {
  return String(markup)
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .filter((line, i, lines) => line !== "" || lines[i - 1] !== "")
    .join("\n")
    .trim() + "\n";
}
