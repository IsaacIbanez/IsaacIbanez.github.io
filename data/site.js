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
    // Handle. It is the user of the shell prompt and the monogram of the 3D scene.
    handle: "IV",
    // The shell prompt used across the page: iv@arch:~$
    prompt: { user: "iv", host: "arch" },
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
      url: "https://www.linkedin.com/in/isaac-ib%C3%A1%C3%B1ez-mill%C3%A1n-00513533a/",
      display: "linkedin.com/in/isaac-ibáñez-millán",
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
   * 3D scene
   * A cloud of dots behind the page that takes one shape per section. It is
   * generated in the browser (src/js/scene.js): no models, no images.
   * `shapes` maps a section id to a formation. A section left out of the
   * map shows no cloud. Projects are the exception: each one names its own
   * formation with `shape`, and on wide screens gets a scroll step to itself.
   * Available: iv, network, cap, stack, tire, car, page, keypad, equation,
   * lens, lattice, lock, plane. Set `enabled: false` to remove the scene.
   * -------------------------------------------------------------------- */
  scene: {
    enabled: true,
    shapes: {
      top: "iv",
      about: "network",
      education: "cap",
      experience: "stack",
      skills: "lattice",
      certifications: "lock",
      contact: "plane",
    },
  },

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
      "I am a Computer Engineering student at the Universitat de Lleida. My focus is cybersecurity, with a clear lean towards offensive security. I am a Hack The Box Certified Defensive Security Analyst (CDSA) and a CPTS candidate.",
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
        role: "Software Developer Intern",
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
   * team, repo, figure ("tread-scan"), benchmark, shape (its 3D formation).
   * -------------------------------------------------------------------- */
  projects: {
    nav: "projects",
    title: "Projects",
    items: [
      {
        id: "rodi-vision",
        name: "Rodi Vision",
        featured: true,
        shape: "car",
        award: "1st place — HackEPS 2026",
        summary:
          "Local-first mobile web app for workshop reception that inspects tires and bodywork in a few minutes. It won first prize in the Rodi Motor Services challenge at HackEPS 2026, organized by LleidaHack at the Universitat de Lleida.",
        highlights: [
          {
            term: "Tread depth",
            text: "Reads tire sidewall codes and measures tread depth by reusing the iPhone Face ID sensor (3D dot projection) instead of the usual reference coin.",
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
        // A member is a plain name or { name, url } to link a profile.
        team: [
          { name: "Nil March", url: "https://github.com/nmrch" },
          { name: "Didac Heredia", url: "https://github.com/DidacDEV" },
          "Isaac Ibáñez",
        ],
        stack: ["Python", "FastAPI", "React", "VGGT", "Gemini API", "iPhone Face ID"],
        repo: "https://github.com/IsaacIbanez/rodi-vision",
        figure: "tread-scan",
      },

      {
        id: "seesay",
        name: "SeeSay",
        shape: "page",
        context: "LauzHack 2026 at EPFL, Lausanne. 24-hour hackathon.",
        summary:
          "An assistant that makes physical documents interactive. It scans the page with OCR, follows where your finger points in real time and explains that clause with Claude Haiku. A concurrent Go backend orchestrates capture, reading and explanation. Built against challenges from IMC, Logitech and AXA.",
        team: [
          { name: "Didac Heredia", url: "https://github.com/DidacDEV" },
          { name: "Nil March", url: "https://github.com/nmrch" },
          { name: "Pau Espinet", url: "https://github.com/Pau-Espinet" },
          "Isaac Ibáñez",
        ],
        stack: ["Go", "OCR", "Claude Haiku", "Concurrency", "Accessibility"],
        repo: "https://github.com/IsaacIbanez/seesay",
      },
      {
        id: "gopincracker",
        name: "gopincracker",
        shape: "keypad",
        context: "Built while working through the Hack The Box Brute Force Attacks module.",
        summary:
          "Concurrent Go CLI that stress-tests and brute-forces 4-digit PIN authentication endpoints. It takes the target as an argument, evaluates every response in real time to spot the successful token, and handles rate limits gracefully.",
        // `value` is a number in `unit`; the bars are drawn to scale.
        // `approx: true` prefixes the value with "~".
        benchmark: {
          caption: "Same PIN space, reference script vs gopincracker",
          unit: "s",
          rows: [
            { label: "Python", value: 640 },
            { label: "Go", value: 16, approx: true },
          ],
          note: "~40× faster with goroutines and channels",
        },
        stack: ["Go", "Goroutines", "HTTP", "CLI"],
        repo: "https://github.com/IsaacIbanez/gopincracker",
      },
      {
        id: "nerdle-solver",
        name: "AI Nerdle Solver",
        shape: "equation",
        award: "Special Mention — Universitat de Lleida",
        awardTone: "secondary",
        summary:
          "Solver for the daily Nerdle game, written in Python. It uses information theory and entropy-based heuristics to read the feedback and narrow the solution space in as few attempts as possible, backed by tests and benchmarks across thousands of valid equations.",
        stack: ["Python", "Heuristic Search", "Information Theory", "CLI"],
        repo: "https://github.com/IsaacIbanez/AI_Nerdle_Solver",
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
    // Shown under the gallery and embedded in every photo by `npm run photos`.
    rights: "© Isaac Ibáñez Millán. All rights reserved.",
  },

  /* ----------------------------------------------------------------------
   * Skills
   * One row per group, printed like `ls` output. Groups without items (or
   * with `draft: true`) are skipped; if every group is skipped the whole
   * section (and its status bar window) disappears.
   * -------------------------------------------------------------------- */
  skills: {
    nav: "skills",
    title: "Skills",
    groups: [
      { label: "Languages", items: ["Go", "Python", "C", "C++", "Java", "Bash", "Assembly", "SQL", "Lua"] },
      { label: "Tools", items: ["Neovim", "JetBrains IDEs", "VS Code", "Git", "GitHub"] },
      { label: "Systems", items: ["Linux (Arch, Artix, Debian)", "Wayland/X11", "Raspberry Pi", "Tailscale"] },
      {
        label: "Security",
        items: ["Nmap", "Metasploit", "Impacket", "Burp Suite", "Wireshark", "Hashcat", "John the Ripper"],
      },
      {
        label: "Spoken languages",
        items: ["Spanish (native)", "Catalan (native)", "English (C1)"],
      },
    ],
  },

  /* ----------------------------------------------------------------------
   * Certifications
   * Each entry shows either a date range (`start` and `end`, same rules as
   * everywhere else) or, when there is no `start`, the `status` text.
   * -------------------------------------------------------------------- */
  certifications: {
    nav: "certs",
    title: "Certifications",
    items: [
      {
        issuer: "Hack The Box",
        name: "HTB Certified Defensive Security Analyst (CDSA)",
        status: "Certified",
      },
      {
        issuer: "Hack The Box",
        name: "HTB Certified Penetration Testing Specialist (CPTS)",
        status: "Candidate",
      },
      {
        issuer: "Cambridge English",
        name: "C1 Advanced",
        status: "Certified",
      },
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