/**
 * Site content and configuration.
 *
 * Every word a visitor reads lives in this file (the gallery lives next to it,
 * in data/photos.json). Edit the values, run `npm run build` and the HTML is
 * regenerated: there is no markup to touch.
 *
 * Conventions
 * - Dates are "YYYY-MM" or "YYYY". Use `end: null` for "present".
 *   They are formatted with the language set in `meta.lang`.
 * - Plain strings are escaped. Two inline shortcuts are supported in
 *   paragraphs: `code` and [link text](https://example.com).
 * - No emojis anywhere. `npm run check` fails the build if one sneaks in.
 */

export default {
  /* ----------------------------------------------------------------------
   * Document metadata (SEO, social cards, security policy)
   * -------------------------------------------------------------------- */
  meta: {
    // Public URL of the site, with trailing slash. Used for the canonical
    // link, the sitemap and social cards. Change it if you deploy to a
    // project page (https://isaacibanez.github.io/portfolio/) or a custom domain.
    url: "https://isaacibanez.github.io/",
    lang: "en",
    title: "Isaac Ibáñez Millán — Computer Engineering Student | Cybersecurity",
    description:
      "Isaac Ibáñez Millán is a Computer Engineering student at the Universitat de Lleida focused on cybersecurity and offensive security. Projects, experience and photography.",
    themeColor: "#0a0e14",
    ogImage: "assets/og-image.png",
    // Ships a strict Content-Security-Policy meta tag (self-hosted assets plus
    // Google Fonts only). Set to false if you add third-party embeds and do
    // not want to maintain the policy in scripts/lib/render.mjs.
    csp: true,
  },

  /* ----------------------------------------------------------------------
   * Identity
   * -------------------------------------------------------------------- */
  person: {
    firstName: "Isaac",
    lastName: "Ibáñez Millán",
    // Rendered as "Computer Engineering Student | Cybersecurity".
    headline: ["Computer Engineering Student", "Cybersecurity"],
    // The shell prompt used across the page: isaac@htb:~$
    prompt: { user: "isaac", host: "htb" },
    // Shown in the status bar as a live local clock.
    city: "Lleida",
    timezone: "Europe/Madrid",
  },

  /* ----------------------------------------------------------------------
   * Links (hero and contact footer)
   * `display` is the text shown after the arrow, `copy: true` adds a
   * copy-to-clipboard button in the footer.
   * -------------------------------------------------------------------- */
  links: [
    {
      id: "github",
      label: "GitHub",
      url: "https://github.com/IsaacIbanez",
      display: "github.com/IsaacIbanez",
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      // TODO: replace with the real profile URL. The build warns while this
      // placeholder is in place.
      url: "https://www.linkedin.com/in/your-handle",
      display: "linkedin.com/in/your-handle",
    },
    {
      id: "email",
      label: "Email",
      url: "mailto:iibanez.prof@gmail.com",
      display: "iibanez.prof@gmail.com",
      copy: true,
    },
  ],

  /* ----------------------------------------------------------------------
   * Hero
   * -------------------------------------------------------------------- */
  hero: {
    // Name of the first window in the status bar.
    nav: "whoami",
    // The commands "typed" in the hero. Purely cosmetic.
    commands: {
      name: "whoami",
      intro: "cat intro.txt",
      links: "ls -l links/",
    },
    intro:
      "I study Computer Engineering at the Universitat de Lleida and focus on offensive security. I build fast tools in Go and Python, and I am a regular at hackathons.",
  },

  /* ----------------------------------------------------------------------
   * About
   * -------------------------------------------------------------------- */
  about: {
    nav: "about",
    title: "About",
    paragraphs: [
      "I am a Computer Engineering student at the Universitat de Lleida. My focus is cybersecurity, with a clear lean towards offensive security, and I am currently a Hack The Box CDSA and CPTS candidate.",
      "I like building fast tools, mostly in Go and Python: small programs that do one job and do it quickly. I am also active in hackathons, which is where Rodi Vision and SeeSay were built.",
      "Away from the keyboard I take photographs. A few of them are [further down this page](#photography).",
    ],
  },

  /* ----------------------------------------------------------------------
   * Education
   * -------------------------------------------------------------------- */
  education: {
    nav: "education",
    title: "Education",
    items: [
      {
        school: "Universitat de Lleida",
        degree: "Bachelor's Degree in Computer Engineering",
        start: "2025-09",
        end: "2029-06",
        courseworkLabel: "Coursework",
        coursework: [
          "Data Structures",
          "Operating Systems",
          "Database Systems",
          "Software Engineering",
        ],
      },
    ],
  },

  /* ----------------------------------------------------------------------
   * Experience (newest first; `end: null` marks the current position)
   * -------------------------------------------------------------------- */
  experience: {
    nav: "experience",
    title: "Experience",
    items: [
      {
        role: "Software Developer",
        org: "Agrotecnio",
        location: "Lleida",
        start: "2026-12",
        end: null,
        bullets: [
          "Returned to Agrotecnio to keep developing internal web tools and Python automation pipelines for agricultural research.",
          "Maintain and extend backend components and their integrations with relational databases.",
        ],
      },
      {
        role: "Software Developer Intern",
        org: "Agrotecnio",
        location: "Lleida",
        start: "2026-03",
        end: "2026-07",
        bullets: [
          "Built internal web tools and automation scripts in Python.",
          "Worked on backend features backed by relational database queries.",
          "Took part in code reviews and testing.",
        ],
      },
    ],
  },

  /* ----------------------------------------------------------------------
   * Projects
   * The first item with `featured: true` gets the large card. Optional
   * fields: award, awardTone ("primary" | "secondary"), context, highlights,
   * team, repo, figure ("tread-scan"), benchmark.
   * -------------------------------------------------------------------- */
  projects: {
    nav: "projects",
    title: "Projects",
    items: [
      {
        id: "rodi-vision",
        name: "Rodi Vision",
        featured: true,
        award: "1st place — HackEPS 2026",
        summary:
          "Local-first mobile web app for workshop reception that inspects tires and bodywork in a few minutes. It won first prize in the Rodi Motor Services challenge at HackEPS 2026, organized by LleidaHack at the Universitat de Lleida.",
        highlights: [
          {
            term: "Tread depth",
            text: "Measures tire tread depth by reusing the iPhone Face ID sensor (3D dot projection) instead of the usual reference coin.",
          },
          {
            term: "360° damage reports",
            text: "Renders a 3D model of the car from VGGT 3D projections and locates the damage on it with the Gemini API.",
          },
          {
            term: "JSON export",
            text: "Everything the inspection finds is exported as JSON.",
          },
        ],
        team: ["Nil March", "Didac Heredia", "Isaac Ibáñez"],
        stack: ["Python", "FastAPI", "React", "VGGT", "Gemini API", "iPhone Face ID"],
        repo: "https://github.com/IsaacIbanez/rodi-vision",
        figure: "tread-scan",
      },

      // ------------------------------------------------------------------
      // TEMPLATES. The three entries below are drafts: fill them with your
      // own text and delete the `draft: true` line to publish each one.
      // Drafts are left out of the built site (preview them with
      // `npm run dev -- --drafts`).
      // ------------------------------------------------------------------
      {
        // Plain card: context line, summary, team, stack and repository.
        draft: true,
        id: "project-two",
        name: "Project name",
        context: "Where it was built: event, course or client.",
        summary:
          "Two or three sentences. What it does, how it works and what your part was.",
        team: ["Teammate", "Teammate", "You"],
        stack: ["Tech", "Tech", "Tech"],
        repo: "https://github.com/IsaacIbanez/repository",
      },
      {
        // Card with a before/after comparison. `value` is a number in `unit`;
        // the bars are drawn to scale. `approx: true` prefixes the value with "~".
        draft: true,
        id: "project-three",
        name: "Project name",
        summary: "Two or three sentences about the project.",
        benchmark: {
          caption: "Same job, before and after",
          unit: "s",
          rows: [
            { label: "Before", value: 100 },
            { label: "After", value: 10, approx: true },
          ],
          note: "~10× faster",
        },
        stack: ["Tech", "Tech"],
        repo: "https://github.com/IsaacIbanez/repository",
      },
      {
        // Card with a secondary award pill and no repository link.
        draft: true,
        id: "project-four",
        name: "Project name",
        award: "Award or mention",
        awardTone: "secondary",
        summary: "Two or three sentences about the project.",
        stack: ["Tech", "Tech"],
      },
    ],
  },

  /* ----------------------------------------------------------------------
   * Photography
   * The photos themselves are listed in data/photos.json.
   * -------------------------------------------------------------------- */
  photography: {
    nav: "photography",
    title: "Photography",
    intro:
      "Away from the terminal I am an amateur photographer. This is a small selection, updated from time to time.",
  },

  /* ----------------------------------------------------------------------
   * Skills
   * One row per group, printed like `ls` output. Fill `items` and delete
   * `draft: true`. Groups without items are skipped; if every group is
   * skipped the whole section (and its status bar window) disappears.
   * -------------------------------------------------------------------- */
  skills: {
    nav: "skills",
    title: "Skills",
    groups: [
      { draft: true, label: "Languages", items: ["First", "Second", "Third", "Fourth", "Fifth"] },
      { draft: true, label: "Tools", items: ["First", "Second", "Third"] },
      { draft: true, label: "Systems", items: ["First", "Second", "Third"] },
      { draft: true, label: "Security", items: ["First", "Second", "Third", "Fourth"] },
      { draft: true, label: "Spoken languages", items: ["First (level)", "Second (level)"] },
    ],
  },

  /* ----------------------------------------------------------------------
   * Certifications
   * Same date rules as everywhere else. Fill and delete `draft: true`.
   * -------------------------------------------------------------------- */
  certifications: {
    nav: "certs",
    title: "Certifications",
    items: [
      { draft: true, issuer: "Issuer", name: "Certification name", start: "2025", end: null },
    ],
  },

  /* ----------------------------------------------------------------------
   * Contact (terminal-style footer). The rows come from `links` above.
   * -------------------------------------------------------------------- */
  contact: {
    nav: "contact",
    title: "Contact",
    command: "cat contact.txt",
    note: "Email is the fastest way to reach me.",
    colophon: "Built with plain HTML, CSS and JavaScript. No trackers, no cookies.",
  },

  /* ----------------------------------------------------------------------
   * Interface strings. Translate these (and `meta.lang`) to change the
   * language of the whole site.
   * -------------------------------------------------------------------- */
  labels: {
    skipLink: "Skip to content",
    sections: "Sections",
    sectionList: "section list",
    present: "Present",
    current: "current",
    team: "Team",
    stack: "Stack",
    source: "Source code",
    openPhoto: "Open photo",
    photoViewer: "Photo viewer",
    previous: "prev",
    next: "next",
    close: "close",
    copy: "copy",
    copied: "copied",
    notFoundTitle: "Page not found",
    notFoundText: "No such file or directory.",
    notFoundLink: "Back to the home directory",
  },
};