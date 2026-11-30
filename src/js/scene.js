/**
 * 3D scene: a cloud of projected dots that takes one shape per section.
 *
 * Progressive enhancement, like main.js: the page is complete without it.
 * Nothing is loaded. Every formation is built here from a few lines of
 * geometry and drawn with plain WebGL, so there are no models, no images
 * and no libraries.
 *
 *   1. Formations   the shapes, as lists of points
 *   2. Renderer     one draw call of round points
 *   3. Placement    where the cloud sits for each section and screen size
 *   4. Loop         morph, gentle sway, scan line, hover
 *
 * The section-to-shape map comes from `scene.shapes` in data/site.js (it
 * reaches this file through the data-shapes attribute). Inside a section,
 * any element with a data-shape attribute is a step with its own formation:
 * that is how every project gets one.
 */

(() => {
  "use strict";

  const root = document.querySelector("[data-scene]");
  const canvas = root?.querySelector("canvas");
  if (!root || !canvas) return;

  // The stylesheet lays the projects out as scroll steps on the assumption
  // that the scene will run. If it cannot, this class puts the grid back.
  const giveUp = () => document.documentElement.classList.add("no-scene");

  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return giveUp();

  const hud = root.querySelector("[data-scene-hud]");
  const hudName = root.querySelector("[data-scene-name]");
  const hudCount = root.querySelector("[data-scene-count]");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const smallScreen = window.matchMedia("(max-width: 59.99rem)");
  const TAU = Math.PI * 2;

  // Fewer dots on phones: they are smaller there and the GPU is weaker.
  const COUNT = smallScreen.matches ? 3000 : 5600;

  /* ------------------------------------------------------------------------
     1. Formations
     Every builder returns a flat [x, y, z, x, y, z, ...] list inside a
     sphere of radius ~1 (y up, z towards the viewer). The lists can have any
     length: fit() resamples them to COUNT points.
     ---------------------------------------------------------------------- */

  // Small deterministic generator, so the cloud looks the same on every visit.
  let state = 20261129;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };

  const rotateX = (p, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < p.length; i += 3) {
      const y = p[i + 1];
      const z = p[i + 2];
      p[i + 1] = y * c - z * s;
      p[i + 2] = y * s + z * c;
    }
    return p;
  };

  const rotateY = (p, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i];
      const z = p[i + 2];
      p[i] = x * c + z * s;
      p[i + 2] = -x * s + z * c;
    }
    return p;
  };

  const rotateZ = (p, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i];
      const y = p[i + 1];
      p[i] = x * c - y * s;
      p[i + 1] = x * s + y * c;
    }
    return p;
  };

  /** Dots along a straight line. */
  function line(p, a, b, step = 0.03) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.round(length / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      p.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
    }
  }

  /** A circle of dots around the Y axis at height y. */
  function ring(p, radius, y, step = 0.04) {
    const n = Math.max(6, Math.round((TAU * radius) / step));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      p.push(Math.cos(a) * radius, y, Math.sin(a) * radius);
    }
  }

  /** Concentric rings filling a disc at height y. */
  function disc(p, radius, y, step = 0.05) {
    for (let r = radius; r > step / 2; r -= step) ring(p, r, y, step);
    p.push(0, y, 0);
  }

  /** Evenly spread dots on a sphere (Fibonacci lattice). */
  function sphere(p, centre, radius, n) {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const a = i * golden;
      p.push(centre[0] + Math.cos(a) * r * radius, centre[1] + y * radius, centre[2] + Math.sin(a) * r * radius);
    }
  }

  /** A box drawn as a shell: every face is a lattice of dots. */
  function box(p, [x0, y0, z0], [x1, y1, z1], step = 0.05) {
    const span = (a, b) => {
      const n = Math.max(1, Math.round((b - a) / step));
      return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    };
    const xs = span(x0, x1);
    const ys = span(y0, y1);
    const zs = span(z0, z1);
    for (const x of xs) for (const y of ys) p.push(x, y, z0, x, y, z1);
    for (const x of xs) for (const z of zs) p.push(x, y0, z, x, y1, z);
    for (const y of ys) for (const z of zs) p.push(x0, y, z, x1, y, z);
  }

  /** Is the point inside the polygon [[x, y], ...]? */
  function inside(polygon, x, y) {
    let hit = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  /** A lattice of dots filling the triangle a-b-c. */
  function triangle(p, a, b, c, n = 26) {
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n - i; j++) {
        const u = i / n;
        const v = j / n;
        p.push(
          a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v,
          a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v,
          a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v,
        );
      }
    }
  }

  const FORMATIONS = {
    /**
     * The monogram: an extruded I and V, drawn as a hollow shell. The two
     * letters are joined: the top of the V runs left into the top serif of
     * the I, and its right arm stops short by about the length it gained.
     */
    iv() {
      const p = [];
      const strokes = [
        [-0.56, 0.65, -0.56, -0.65], // I, stem
        [-0.82, 0.65, 0.1, 0.65], // I, top serif, carried on to the V
        [-0.9, -0.65, -0.22, -0.65], // I, bottom serif, the longer one
        [0.1, 0.65, 0.56, -0.62], // V, left arm
        [0.882, 0.269, 0.56, -0.62], // V, right arm, cut short
      ];
      const half = 0.105;
      const step = 0.03;
      const layers = [-0.15, -0.075, 0, 0.075, 0.15];
      const distance = (x, y) => {
        let best = Infinity;
        for (const [ax, ay, bx, by] of strokes) {
          const dx = bx - ax;
          const dy = by - ay;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
          best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
        }
        return best;
      };
      for (let y = -0.75; y <= 0.75; y += step) {
        for (let x = -1; x <= 1; x += step) {
          const d = distance(x, y);
          if (d > half || Math.abs(y) > 0.74) continue;
          const edge = d > half - step * 1.1;
          for (const z of layers) {
            if (edge || Math.abs(z) > 0.14) p.push(x, y, z);
          }
        }
      }
      return p;
    },

    /** A small network map: hosts joined by dotted links. */
    network() {
      const p = [];
      const nodes = [[0, 0, 0]];
      while (nodes.length < 15) {
        const candidate = [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1];
        const length = Math.hypot(...candidate);
        if (length > 0.95 || length < 0.35) continue;
        if (nodes.some((node) => Math.hypot(node[0] - candidate[0], node[1] - candidate[1], node[2] - candidate[2]) < 0.42)) continue;
        nodes.push(candidate);
      }
      nodes.forEach((node, index) => {
        sphere(p, node, index === 0 ? 0.17 : 0.06 + random() * 0.06, index === 0 ? 420 : 150);
        // Each host links to its two nearest neighbours.
        const nearest = nodes
          .map((other, j) => ({ j, d: Math.hypot(other[0] - node[0], other[1] - node[1], other[2] - node[2]) }))
          .filter((item) => item.j !== index)
          .sort((a, b) => a.d - b.d)
          .slice(0, 2);
        for (const { j } of nearest) line(p, node, nodes[j], 0.022);
      });
      return p;
    },

    /** A mortarboard. */
    cap() {
      const p = [];
      const board = [];
      for (let x = -0.72; x <= 0.721; x += 0.045) {
        for (let z = -0.72; z <= 0.721; z += 0.045) {
          board.push(x, 0.3, z);
          const rim = Math.max(Math.abs(x), Math.abs(z)) > 0.7;
          if (rim) board.push(x, 0.26, z);
        }
      }
      p.push(...rotateY(board, Math.PI / 4));
      for (let y = 0.26; y >= -0.28; y -= 0.045) ring(p, 0.44 + (0.26 - y) * 0.06, y, 0.04);
      disc(p, 0.05, 0.33, 0.02);
      // Tassel: across the board to a corner, then hanging down.
      const corner = [0.98, 0.31, 0];
      line(p, [0, 0.33, 0], corner, 0.02);
      for (const dx of [-0.012, 0, 0.012]) line(p, [corner[0] + dx, corner[1], dx], [corner[0] + dx, -0.2, dx], 0.02);
      for (let i = 0; i < 90; i++) p.push(corner[0] + (random() - 0.5) * 0.07, -0.2 - random() * 0.16, (random() - 0.5) * 0.07);
      return rotateX(p, 0.34);
    },

    /** Three stacked drums: the usual drawing of a database. */
    stack() {
      const p = [];
      for (const centre of [0.56, 0, -0.56]) {
        disc(p, 0.7, centre + 0.15, 0.045);
        for (let y = centre + 0.15; y >= centre - 0.151; y -= 0.05) ring(p, 0.7, y, 0.03);
      }
      return rotateX(p, 0.5);
    },

    /** A wheel: a tyre with a grooved tread, a rim and five spokes. */
    tire() {
      const p = [];
      const major = 0.68;
      const shape = (value) => Math.sign(value) * Math.pow(Math.abs(value), 0.55);
      for (let i = 0; i < 230; i++) {
        const theta = (i / 230) * TAU;
        for (let j = 0; j < 30; j++) {
          const phi = (j / 30) * TAU;
          const axial = 0.29 * shape(Math.sin(phi));
          let radial = major + 0.25 * shape(Math.cos(phi));
          if (Math.cos(phi) > 0.5) {
            const channel = Math.abs(axial) < 0.03 || Math.abs(Math.abs(axial) - 0.15) < 0.028;
            const sipe = ((theta / TAU) * 34 + Math.abs(axial) * 3.2) % 1 < 0.2;
            if (channel || sipe) radial -= 0.06;
          }
          p.push(Math.cos(theta) * radial, Math.sin(theta) * radial, axial);
        }
      }
      for (const z of [-0.14, 0.14]) {
        for (let i = 0; i < 150; i++) {
          const a = (i / 150) * TAU;
          p.push(Math.cos(a) * 0.4, Math.sin(a) * 0.4, z);
        }
      }
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + Math.PI / 2;
        for (const z of [-0.05, 0.05]) line(p, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, z], [Math.cos(a) * 0.4, Math.sin(a) * 0.4, z * 2.6], 0.02);
      }
      sphere(p, [0, 0, 0], 0.09, 160);
      return rotateY(p, 0.95);
    },

    /** A hatchback: skin, glazed cabin, wheel arches and four wheels. */
    car() {
      const p = [];
      const profile = [
        [-0.98, -0.26], [-1.0, -0.02], [-0.93, 0.08], [-0.64, 0.12], [-0.44, 0.36],
        [0.1, 0.38], [0.42, 0.12], [0.9, 0.04], [1.0, -0.06], [0.99, -0.26],
      ];
      const wheels = [-0.6, 0.62];
      const step = 0.035;
      // The cabin leans in a little towards the roof.
      const halfWidth = (y) => (y > 0.12 ? 0.4 - ((y - 0.12) / 0.26) * 0.07 : 0.4);
      const arch = (x, y) => wheels.some((wx) => Math.hypot(x - wx, y + 0.28) < 0.225);
      const glass = (x, y) => {
        if (y < 0.15 || y > 0.325) return false;
        const t = (y - 0.12) / 0.24;
        const rear = -0.64 + 0.2 * t + 0.06;
        const front = 0.42 - 0.3 * t - 0.06;
        return x > rear && x < front && Math.abs(x + 0.12) > 0.03;
      };

      // Skin: every edge of the profile except the floor, swept across the width.
      for (let i = 0; i < profile.length - 1; i++) {
        const [ax, ay] = profile[i];
        const [bx, by] = profile[i + 1];
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n;
          const y = ay + ((by - ay) * k) / n;
          const half = halfWidth(y);
          for (let z = -half; z <= half + 0.001; z += step * 1.6) p.push(x, y, z);
        }
      }
      // Flanks, with the windows and the wheel arches left open.
      for (let x = -1; x <= 1; x += step) {
        for (let y = -0.26; y <= 0.4; y += step) {
          if (!inside(profile, x, y) || arch(x, y) || glass(x, y)) continue;
          const half = halfWidth(y);
          p.push(x, y, half, x, y, -half);
        }
      }
      for (const wx of wheels) {
        for (const side of [-1, 1]) {
          for (let i = 0; i < 44; i++) {
            const a = (i / 44) * TAU;
            const c = Math.cos(a);
            const s = Math.sin(a);
            for (const z of [0.3, 0.34, 0.38, 0.42]) p.push(wx + c * 0.19, -0.28 + s * 0.19, side * z);
            p.push(wx + c * 0.11, -0.28 + s * 0.11, side * 0.42, wx + c * 0.15, -0.28 + s * 0.15, side * 0.42);
          }
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU;
            line(p, [wx, -0.28, side * 0.42], [wx + Math.cos(a) * 0.11, -0.28 + Math.sin(a) * 0.11, side * 0.42], 0.02);
          }
        }
      }
      return rotateY(p, -0.62);
    },

    /** A printed page, a finger pointing at one clause and the voice explaining it. */
    page() {
      const p = [];
      const sheet = [];
      const w = 0.56;
      const h = 0.76;
      for (const [a, b] of [[[-w, h], [w, h]], [[w, h], [w, -h]], [[w, -h], [-w, -h]], [[-w, -h], [-w, h]]]) {
        for (const z of [0, -0.02]) line(sheet, [a[0], a[1], z], [b[0], b[1], z], 0.016);
      }
      // Lines of text. The sixth and seventh are the clause being read.
      for (let row = 0; row < 12; row++) {
        const y = 0.6 - row * 0.108;
        const picked = row === 5 || row === 6;
        const end = -0.42 + (picked ? 0.8 : 0.45 + random() * 0.39);
        for (const dy of picked ? [-0.014, 0, 0.014] : [-0.008, 0.008]) line(sheet, [-0.42, y + dy, picked ? 0.03 : 0], [end, y + dy, picked ? 0.03 : 0], picked ? 0.012 : 0.02);
      }
      for (const [a, b] of [[[-0.47, 0.115], [0.43, 0.115]], [[0.43, 0.115], [0.43, -0.1]], [[0.43, -0.1], [-0.47, -0.1]], [[-0.47, -0.1], [-0.47, 0.115]]]) {
        line(sheet, [a[0], a[1], 0.03], [b[0], b[1], 0.03], 0.012);
      }
      // Finger: a tube from off the page to the clause, closed by a round tip.
      const from = [0.92, -0.72, 0.5];
      const tip = [0.3, -0.05, 0.07];
      const axis = [tip[0] - from[0], tip[1] - from[1], tip[2] - from[2]];
      const length = Math.hypot(...axis);
      const dir = axis.map((value) => value / length);
      const u = [dir[1], -dir[0], 0].map((value) => value / Math.hypot(dir[0], dir[1]));
      const v = [dir[1] * u[2] - dir[2] * u[1], dir[2] * u[0] - dir[0] * u[2], dir[0] * u[1] - dir[1] * u[0]];
      for (let t = 0; t <= 1; t += 0.03) {
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU;
          const r = 0.065;
          sheet.push(
            from[0] + axis[0] * t + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
            from[1] + axis[1] * t + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
            from[2] + axis[2] * t + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
          );
        }
      }
      sphere(sheet, tip, 0.065, 150);
      // Voice: three arcs leaving the corner of the page.
      for (const radius of [0.16, 0.27, 0.38]) {
        for (let a = -0.5; a <= 1.3; a += 0.022 / radius) sheet.push(0.5 + Math.cos(a) * radius, 0.62 + Math.sin(a) * radius, 0.2);
      }
      p.push(...rotateX(sheet, -0.5));
      return rotateY(p, 0.3);
    },

    /** A PIN pad: four masked digits and twelve keys, one of them pressed. */
    keypad() {
      const p = [];
      box(p, [-0.56, -0.74, -0.1], [0.56, 0.8, 0], 0.045);
      for (let i = 0; i < 4; i++) sphere(p, [-0.3 + i * 0.2, 0.6, 0.05], 0.052, 110);
      box(p, [-0.44, 0.49, 0], [0.44, 0.71, 0.012], 0.03);
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 3; column++) {
          const x = (column - 1) * 0.32;
          const y = 0.27 - row * 0.27;
          const pressed = row === 1 && column === 1;
          box(p, [x - 0.12, y - 0.095, 0], [x + 0.12, y + 0.095, pressed ? 0.035 : 0.11], 0.03);
        }
      }
      return rotateY(rotateX(p, -0.55), 0.42);
    },

    /** "6*7=42" in a dot-matrix face: every lit dot is a small cube. */
    equation() {
      const p = [];
      const glyphs = {
        6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
        7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
        4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
        2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
        "*": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
        "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
      };
      const pitch = 0.092;
      const rows = ["6*7", "=42"];
      rows.forEach((text, r) => {
        [...text].forEach((char, c) => {
          glyphs[char].forEach((bits, gy) => {
            [...bits].forEach((bit, gx) => {
              if (bit !== "1") return;
              const x = (c * 6 + gx - 8) * pitch;
              const y = (7.5 - r * 9 - gy) * pitch;
              const half = pitch * 0.34;
              box(p, [x - half, y - half, -half * 1.6], [x + half, y + half, half * 1.6], pitch * 0.34);
            });
          });
        });
      });
      return p;
    },

    /** A camera lens: barrel, front element and a six-blade aperture. */
    lens() {
      const p = [];
      const barrel = [];
      for (let y = -0.5; y <= 0.501; y += 0.1) ring(barrel, 0.62, y, 0.035);
      for (let y = 0.12; y <= 0.4; y += 0.035) ring(barrel, 0.66, y, 0.07);
      disc(barrel, 0.5, 0.5, 0.06);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        const b = ((k + 1.6) / 6) * TAU;
        line(barrel, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(b) * 0.6, 0, Math.sin(b) * 0.6], 0.02);
      }
      p.push(...rotateX(barrel, Math.PI / 2));
      return rotateY(p, 0.7);
    },

    /** A cubic lattice. */
    lattice() {
      const p = [];
      const n = 13;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let k = 0; k < n; k++) p.push((i / (n - 1) - 0.5) * 1.22, (j / (n - 1) - 0.5) * 1.22, (k / (n - 1) - 0.5) * 1.22);
        }
      }
      return rotateY(rotateX(p, 0.5), 0.62);
    },

    /** A padlock, with a keyhole cut into its face. */
    lock() {
      const p = [];
      const w = 0.56;
      const top = 0.1;
      const bottom = -0.74;
      const d = 0.2;
      const step = 0.05;
      const keyhole = (x, y) => Math.hypot(x, y + 0.24) < 0.1 || (Math.abs(x) < 0.045 && y < -0.24 && y > -0.5);
      for (let x = -w; x <= w + 0.001; x += step) {
        for (let y = bottom; y <= top + 0.001; y += step) {
          if (!keyhole(x, y)) p.push(x, y, d);
          p.push(x, y, -d);
        }
        for (let z = -d; z <= d + 0.001; z += step) p.push(x, top, z, x, bottom, z);
      }
      for (let y = bottom; y <= top + 0.001; y += step) {
        for (let z = -d; z <= d + 0.001; z += step) p.push(-w, y, z, w, y, z);
      }
      // Outline of the keyhole, so it reads as a hole and not as a gap.
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        p.push(Math.cos(a) * 0.1, -0.24 + Math.sin(a) * 0.1, d);
      }
      // Shackle: two legs and a half ring, as a thin tube.
      const tube = 0.07;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        const ox = Math.cos(a) * tube;
        const oz = Math.sin(a) * tube;
        for (const side of [-1, 1]) line(p, [side * 0.34 + ox, top, oz], [side * 0.34 + ox, 0.42, oz], 0.04);
        for (let i = 0; i <= 34; i++) {
          const t = (i / 34) * Math.PI;
          const radius = 0.34 + ox;
          p.push(Math.cos(t) * radius, 0.42 + Math.sin(t) * radius, oz);
        }
      }
      return rotateY(p, 0.5);
    },

    /** A paper plane. */
    plane() {
      const p = [];
      const nose = [0.95, 0, 0];
      const spine = [-0.75, 0.16, 0];
      const keel = [-0.75, -0.3, 0];
      for (const side of [-1, 1]) {
        triangle(p, nose, [-0.75, 0.22, side * 0.66], [spine[0], spine[1], side * 0.07], 34);
        triangle(p, nose, [spine[0], spine[1], side * 0.07], keel, 26);
      }
      return rotateY(rotateZ(p, 0.38), -0.75);
    },
  };

  /** Resample any list of points to exactly COUNT, in a shuffled order. */
  function fit(points) {
    const total = points.length / 3;
    const order = Array.from({ length: total }, (_, i) => i);
    for (let i = total - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const out = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const source = order[total >= COUNT ? Math.floor((i * total) / COUNT) : i % total] * 3;
      out[i * 3] = points[source];
      out[i * 3 + 1] = points[source + 1];
      out[i * 3 + 2] = points[source + 2];
    }
    return out;
  }

  const built = new Map();
  const formation = (name) => {
    if (!built.has(name)) built.set(name, fit(FORMATIONS[name]()));
    return built.get(name);
  };

  /* ------------------------------------------------------------------------
     2. Renderer
     ---------------------------------------------------------------------- */

  const VERTEX = `
    attribute vec3 aPosition;
    attribute float aSeed;
    uniform mat3 uRotation;
    uniform vec2 uCentre;
    uniform vec2 uScale;
    uniform vec2 uPointer;
    uniform float uHover;
    uniform float uSize;
    uniform float uScan;
    uniform float uAlpha;
    varying float vScan;
    varying float vAlpha;

    void main() {
      vec3 p = uRotation * aPosition;
      float perspective = 3.4 / (3.4 - p.z);
      vec2 pos = uCentre + p.xy * uScale * perspective;
      // Hover: the dots near the pointer step aside and light up.
      vec2 away = (pos - uPointer) / uScale;
      float push = uHover * (1.0 - smoothstep(0.0, 0.5, length(away)));
      pos += normalize(away + vec2(0.0001)) * push * (0.12 + 0.16 * aSeed) * uScale;
      gl_Position = vec4(pos, 0.0, 1.0);
      vScan = max(smoothstep(0.13, 0.0, abs(p.y - uScan)), push);
      vAlpha = uAlpha * (0.3 + 0.7 * smoothstep(-1.0, 1.0, p.z)) * (0.7 + 0.3 * aSeed);
      gl_PointSize = uSize * perspective * (0.75 + 0.5 * aSeed + 0.8 * vScan);
    }`;

  const FRAGMENT = `
    precision mediump float;
    uniform vec3 uColour;
    uniform vec3 uHot;
    varying float vScan;
    varying float vAlpha;

    void main() {
      float dot = smoothstep(0.5, 0.3, length(gl_PointCoord - 0.5));
      float alpha = dot * min(1.0, vAlpha * (0.75 + 0.6 * vScan));
      gl_FragColor = vec4(mix(uColour, uHot, vScan) * alpha, alpha);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  /** "#2de1c2" (a design token) -> [r, g, b] in 0..1. */
  function token(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1] ?? fallback;
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  }

  let program = null;
  let uniforms = null;
  let positionBuffer = null;

  const seeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) seeds[i] = random();

  // Positions on screen right now. They start scattered and fall into place.
  const current = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT * 3; i++) current[i] = (random() - 0.5) * 3.2;

  function setup() {
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return false;

    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);

    uniforms = {};
    for (const name of ["uRotation", "uCentre", "uScale", "uPointer", "uHover", "uSize", "uScan", "uAlpha", "uColour", "uHot"]) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }

    positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, current, gl.DYNAMIC_DRAW);
    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const aSeed = gl.getAttribLocation(program, "aSeed");
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

    gl.uniform3fv(uniforms.uColour, token("--accent", "2de1c2"));
    gl.uniform3fv(uniforms.uHot, token("--text-strong", "f1f4f8"));

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    return true;
  }

  /* ------------------------------------------------------------------------
     3. Placement
     In the hero the cloud is the picture next to the name. Further down it
     steps back to the right, smaller and dimmer, so it never fights the
     text. A project step puts it at full strength in the half its card
     leaves free. Where full-width cards would cover it (contact) it moves
     out to the page margin, and disappears if the margin is too narrow.
     ---------------------------------------------------------------------- */

  let shapes = {};
  try {
    shapes = JSON.parse(root.dataset.shapes || "{}");
  } catch {
    /* Malformed map: the cloud keeps the monogram everywhere. */
  }
  const fallback = "iv";
  const shapeFor = (id) => (FORMATIONS[shapes[id]] ? shapes[id] : null);

  const sections = [...document.querySelectorAll("[data-window]")];
  const steps = [...document.querySelectorAll("[data-window] [data-shape]")].filter((step) => FORMATIONS[step.dataset.shape]);
  let width = 0;
  let height = 0;
  let ratio = 1;

  /** The free half next to a project card, or null if there is none. */
  function besideCard(step) {
    const card = (step.matches(".project") ? step : step.querySelector(".project"))?.getBoundingClientRect();
    const grid = step.closest(".section__grid")?.getBoundingClientRect();
    if (!card || !grid) return null;
    const gap = 32;
    const outer = (width - grid.right) / 2;
    const right = [card.right + gap, grid.right + outer];
    const left = [grid.left - outer, card.left - gap];
    const [from, to] = right[1] - right[0] >= left[1] - left[0] ? right : left;
    if (to - from < 240) return null;
    return { x: (from + to) / 2 / width, y: 0.46, radius: Math.min((to - from) * 0.45, height * 0.28), alpha: 1 };
  }

  function placement({ id, step }) {
    const small = smallScreen.matches;
    const hero = id === "top";
    if (!step && !shapeFor(id)) return { x: 0.86, y: 0.5, radius: 0.5, alpha: 0 };
    if (step && !small) {
      const beside = besideCard(step);
      if (beside) return beside;
    }
    if (small) {
      return hero
        ? { x: 0.8, y: 0.87, radius: Math.min(width, height) * 0.17, alpha: 0.6 }
        : { x: 0.82, y: 0.3, radius: Math.min(width, height) * 0.26, alpha: 0.16 };
    }
    if (hero) {
      // Below ~1280px the name reaches the cloud, so the cloud steps back.
      return { x: 0.8, y: 0.46, radius: Math.min(height * 0.27, width * 0.15), alpha: width >= 1280 ? 1 : 0.4 };
    }
    const section = document.getElementById(id);
    if (section?.matches(".section--wide, .contact")) {
      const edge = section.querySelector(".section__grid")?.getBoundingClientRect().right ?? width;
      const margin = width - edge;
      const radius = Math.min(margin * 0.4, height * 0.2);
      return { x: (edge + margin / 2) / width, y: 0.45, radius, alpha: margin >= 110 ? 0.75 : 0 };
    }
    return { x: 0.865, y: 0.47, radius: Math.min(height * 0.21, width * 0.105), alpha: 0.5 };
  }

  /** The section under the probe line and, if it has steps, the step too. */
  function currentView() {
    // The same line the status bar uses to mark the current window.
    const probe = height * 0.4;
    let section = sections[0];
    for (const candidate of sections) {
      if (candidate.getBoundingClientRect().top <= probe) section = candidate;
    }
    let step = null;
    for (const candidate of steps) {
      if (!section?.contains(candidate)) continue;
      if (!step || candidate.getBoundingClientRect().top <= height * 0.55) step = candidate;
    }
    return { id: section?.id ?? "top", step };
  }

  function resize() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = root.clientWidth;
    height = root.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  /* ------------------------------------------------------------------------
     4. Loop
     ---------------------------------------------------------------------- */

  let active = { id: null, step: null };
  let target = formation(fallback);
  let place = { x: 0.8, y: 0.46, radius: 200, alpha: 0 };
  let goal = place;
  let morphUntil = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseInside = false;
  let hover = 0;
  let tiltX = 0;
  let tiltY = 0;
  let scrolled = true;
  let running = false;
  let lost = false;
  let last = 0;
  let clock = 0;

  function activate(view, now) {
    if (view.id === active.id && view.step === active.step) return;
    active = view;
    goal = placement(view);
    const name = view.step ? view.step.dataset.shape : shapeFor(view.id);
    if (name) {
      target = formation(name);
      morphUntil = now + 4200;
      if (hudName) hudName.textContent = name;
    }
  }

  function rotation(yaw, pitch) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(pitch);
    const sx = Math.sin(pitch);
    // Column-major: pitch (around X) applied after yaw (around Y).
    return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
  }

  function draw(now) {
    const still = reduceMotion.matches;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;

    if (scrolled) {
      scrolled = false;
      activate(currentView(), now);
    }

    // Each dot travels at its own pace, so a shape dissolves and regroups.
    if (still) {
      if (morphUntil) {
        current.set(target);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
        morphUntil = 0;
      }
      place = goal;
    } else {
      if (now < morphUntil) {
        for (let i = 0; i < COUNT; i++) {
          const k = 1 - Math.exp(-dt * (1.6 + 4.4 * seeds[i]));
          const j = i * 3;
          current[j] += (target[j] - current[j]) * k;
          current[j + 1] += (target[j + 1] - current[j + 1]) * k;
          current[j + 2] += (target[j + 2] - current[j + 2]) * k;
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
      } else if (morphUntil) {
        current.set(target);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, current);
        morphUntil = 0;
      }
      const ease = 1 - Math.exp(-dt * 3.2);
      place = {
        x: place.x + (goal.x - place.x) * ease,
        y: place.y + (goal.y - place.y) * ease,
        radius: place.radius + (goal.radius - place.radius) * ease,
        alpha: place.alpha + (goal.alpha - place.alpha) * ease,
      };
      // Hover: with the mouse over the cloud it wakes up and turns to
      // follow the pointer. Away from it, it settles back.
      const dx = mouseX - place.x * width;
      const dy = mouseY - place.y * height;
      const over = mouseInside && place.alpha > 0.1 && Math.hypot(dx, dy) < place.radius * 1.15;
      const clamp = (value) => Math.max(-1, Math.min(1, value / place.radius));
      hover += ((over ? 1 : 0) - hover) * (1 - Math.exp(-dt * 7));
      tiltX += ((over ? clamp(dx) : 0) - tiltX) * ease;
      tiltY += ((over ? clamp(dy) : 0) - tiltY) * ease;
    }

    // At rest the cloud barely sways. It never makes a full turn: the
    // monogram must not be shown from behind, where it would read backwards.
    const yaw = still ? -0.32 : Math.sin(clock * 0.32) * 0.12 - 0.1 + tiltX * 0.5;
    const pitch = still ? 0.12 : 0.12 + Math.sin(clock * 0.21) * 0.04 + tiltY * 0.32;
    const awake = still ? 0 : hover;
    const radius = place.radius * (1 + 0.05 * awake);
    // The scan plane crosses the cloud, rests, and crosses again.
    const sweep = (clock % 5.5) / 3.2;
    const scan = still || sweep > 1 ? 9 : 1.25 - sweep * 2.5;

    gl.clear(gl.COLOR_BUFFER_BIT);
    if (place.alpha > 0.004) {
      gl.uniformMatrix3fv(uniforms.uRotation, false, rotation(yaw, pitch));
      gl.uniform2f(uniforms.uCentre, place.x * 2 - 1, 1 - place.y * 2);
      gl.uniform2f(uniforms.uScale, (radius / width) * 2, (radius / height) * 2);
      gl.uniform2f(uniforms.uPointer, (mouseX / width) * 2 - 1, 1 - (mouseY / height) * 2);
      gl.uniform1f(uniforms.uHover, awake);
      gl.uniform1f(uniforms.uSize, Math.max(1.5, Math.min(3.4, place.radius * 0.0115)) * ratio);
      gl.uniform1f(uniforms.uScan, scan);
      // A dim background cloud brightens a little while it is hovered.
      gl.uniform1f(uniforms.uAlpha, Math.min(1, place.alpha + 0.3 * awake));
      gl.drawArrays(gl.POINTS, 0, COUNT);
    }

    if (hud) {
      const side = place.radius * 2.3;
      hud.style.width = `${side.toFixed(1)}px`;
      hud.style.height = `${side.toFixed(1)}px`;
      hud.style.transform = `translate(${(place.x * width - side / 2).toFixed(1)}px, ${(place.y * height - side / 2).toFixed(1)}px)`;
      // Only the hero cloud is framed: further down the frame would cross the text.
      hud.style.opacity = Math.max(0, Math.min(1, (place.alpha - 0.6) / 0.4)).toFixed(3);
    }
  }

  function frame(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || lost || document.hidden || reduceMotion.matches) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  /** With reduced motion nothing animates: one still frame per change. */
  function redraw() {
    if (lost) return;
    if (reduceMotion.matches) requestAnimationFrame(draw);
    else start();
  }

  if (!setup()) return giveUp();
  resize();
  if (hudCount) hudCount.textContent = String(COUNT);
  root.classList.add("is-on");
  morphUntil = performance.now() + 4200;
  redraw();

  window.addEventListener("scroll", () => {
    scrolled = true;
    redraw();
  }, { passive: true });

  window.addEventListener("resize", () => {
    resize();
    goal = placement(active);
    redraw();
  });

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    mouseX = event.clientX;
    mouseY = event.clientY;
    mouseInside = true;
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    mouseInside = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else redraw();
  });

  reduceMotion.addEventListener("change", () => {
    running = false;
    morphUntil = performance.now() + 4200;
    redraw();
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    running = false;
    lost = true;
  });

  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    if (!setup()) return;
    resize();
    redraw();
  });
})();
