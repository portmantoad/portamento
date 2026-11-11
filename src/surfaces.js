// Surfaces that aren't painted with a brush: masking tape and torn paper,
// for lines (a strip per line) and boxes (strips laid down a passage, or a
// torn sheet). Drawn pixel by pixel from noise and a little lighting, and
// handed to the stroke engine as strokes: images with nine-slice ends and
// measured ink. Docs: README.md, and docs/plans/text.md.

// ------------------------------------------------------------------ noise --

// Value noise: smooth random values on a lattice, the same for the same seed.
function noise2(seed) {
  const hash = (x, y) => {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

// Layers of noise, each finer and fainter: -0.5 to 0.5, about.
function fbm(seed, octaves = 4) {
  const layers = Array.from({ length: octaves }, (_, i) => noise2(seed + i * 101));
  return (x, y) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    for (const n of layers) {
      sum += (n(x * f, y * f) - 0.5) * amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum;
  };
}

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const toURL = (c) => new Promise((done) => c.toBlob((blob) => done(URL.createObjectURL(blob))));

function rgb(color) {
  const c = canvas(1, 1).getContext("2d");
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
}

// Where a surface's ink is: the first and last columns and rows at least
// `level` covered (as the stroke engine measures).
function inkOf(c, level = 0.5) {
  const { width: W, height: H } = c;
  const px = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const on = (x, y) => px[(y * W + x) * 4 + 3] > 128;
  const [y0, y1] = [Math.floor(H * 0.3), Math.ceil(H * 0.7)];
  const [x0, x1] = [Math.floor(W * 0.3), Math.ceil(W * 0.7)];
  const col = (x) => { let n = 0; for (let y = y0; y < y1; y++) n += on(x, y); return n / (y1 - y0); };
  const row = (y) => { let n = 0; for (let x = x0; x < x1; x += 2) n += on(x, y); return n / ((x1 - x0) / 2); };
  let left = 0, right = W, top = 0, bottom = H;
  while (left < W - 1 && col(left) < level) left++;
  while (right > left + 1 && col(right - 1) < level) right--;
  while (top < H - 1 && row(top) < level) top++;
  while (bottom > top + 1 && row(bottom - 1) < level) bottom--;
  return { left, right, top, bottom };
}

// ---------------------------------------------------------- masking tape --

const TAPE = "#ece6d2";

// One strip of masking tape, drawn into `data`: `x0`–`x1` its ends, `y0`–`y1`
// its edges, turned by `slope` (px down per px along), in colour `base`.
// What a strip looks like, from photographs: a pale ivory paper, nearly
// smooth at reading size, with a fine broken crinkle (the crepe) and soft,
// uneven mottling where it's thinner and lets a little light through. Its
// long edges are cut clean, with a faint line of adhesive. Its ends are
// mostly torn, irregularly, the tear paler and fibrous, with loose fibres
// past it; now and then one is cut straight. Where it lies over another
// strip it's darker, and the top strip's edge casts a thin line.
function tapeStrip(data, W, H, { x0, x1, y0, y1, slope = 0, base, seed, scale = 1 }) {
  const rand = random(seed);
  const crinkle = fbm(seed + 1, 4);
  const crinkle2 = fbm(seed + 2, 3);
  const mottle = fbm(seed + 3, 4);
  const grain = noise2(seed + 4);
  const tears = [fbm(seed + 5, 5), fbm(seed + 6, 5)];
  const fibre = noise2(seed + 7);
  const edgeWobble = fbm(seed + 8, 3);
  const width = y1 - y0;
  // each end: torn (most of the time), or cut straight across at a slant
  const ends = [0, 1].map(() => {
    const cut = rand() < 0.2;
    return {
      cut,
      lean: (rand() - 0.5) * width * (cut ? 0.25 : 0.55),
      depth: width * (0.08 + rand() * 0.1), // how far the tear wanders
      rim: (1 + rand() * 1.5) * scale, // the pale torn edge
    };
  });
  const cx = (x0 + x1) / 2;
  const reach = width * 0.6 + 8 * scale;
  const top = Math.max(0, Math.floor(Math.min(y0, y0 + slope * (x0 - cx), y0 + slope * (x1 - cx)) - 3));
  const bottom = Math.min(H, Math.ceil(Math.max(y1, y1 + slope * (x0 - cx), y1 + slope * (x1 - cx)) + 3));
  const left = Math.max(0, Math.floor(x0 - reach));
  const right = Math.min(W, Math.ceil(x1 + reach));
  // an end's position at a point across the strip
  const endAt = (k, v) => {
    const e = ends[k];
    const across = (v - y0) / width - 0.5;
    if (e.cut) return e.lean * across;
    return e.lean * across + tears[k](v * 0.045 / scale, k * 5) * e.depth * 2 + tears[k](v * 0.4 / scale, k * 5 + 3) * 1.6 * scale;
  };
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const u = x - cx;
      const v = y - slope * u;
      // the long edges: cut, a hair wavy
      const wob = edgeWobble(u * 0.01 / scale, 0) * 0.8 * scale;
      const fromTop = v - (y0 + wob);
      const fromBottom = y1 + wob - v;
      if (fromTop < -1 || fromBottom < -1) continue;
      const inL = x - (x0 + endAt(0, v));
      const inR = x1 + endAt(1, v) - x;
      const inEnd = Math.min(inL, inR);
      const end = ends[inL < inR ? 0 : 1];
      let cover;
      let pale = 0;
      if (inEnd < 0) {
        // past a torn end, a few loose fibres
        if (end.cut || inEnd < -4 * scale) continue;
        const f = fibre(x * 0.8 / scale, v * 0.3 / scale);
        cover = f > 0.7 ? (1 + inEnd / (4 * scale)) * (f - 0.7) * 2.5 : 0;
        if (cover < 0.03) continue;
        pale = 1;
      } else {
        cover = clamp(Math.min(fromTop, fromBottom) + 0.5, 0, 1) * clamp(inEnd + 0.6, 0, 1);
        if (cover <= 0) continue;
        // the torn edge, paler and fibrous
        if (!end.cut && inEnd < end.rim) pale = (1 - inEnd / end.rim) * (0.6 + fibre(x * 0.9 / scale, v * 0.9 / scale) * 0.4);
      }
      // the surface: a fine broken crinkle running across the tape, faint
      // mottling, and a little grain
      // (at reading size it's nearly smooth: the crinkle only just shows)
      const c = crinkle(u * 0.3 / scale, v * 0.11 / scale) * 0.7 + crinkle2(u * 0.8 / scale, v * 0.3 / scale) * 0.3;
      const cNext = crinkle((u + 1) * 0.3 / scale, v * 0.11 / scale) * 0.7 + crinkle2((u + 1) * 0.8 / scale, v * 0.3 / scale) * 0.3;
      const m = mottle(u * 0.01 / scale, v * 0.02 / scale);
      const light = 1 + (cNext - c) * 0.35 + m * 0.07 + (grain(x * 0.8 / scale, y * 0.8 / scale) - 0.5) * 0.03;
      // the adhesive's faint line along each long edge
      const edgeLine = 1 - 0.07 * clamp(1 - Math.min(fromTop, fromBottom) / (1.6 * scale), 0, 1);
      // thinner where it's mottled lighter: a little more light comes through
      // (real tape takes on a hint of what's under it; dark text still reads on it)
      const alpha = cover * clamp(0.84 - m * 0.12, 0.7, 0.92);
      const i = (y * W + x) * 4;
      const tone = (ch) => clamp(base[ch] * light * edgeLine * (1 - pale) + 250 * pale * light, 0, 255);
      const under = data[i + 3] / 255;
      if (under > 0) {
        // over a strip already down: darker, and this strip's edge casts a line
        const shade = 0.955 - 0.05 * clamp(1 - Math.min(fromTop, fromBottom, inEnd) / (1.5 * scale), 0, 1);
        for (let ch = 0; ch < 3; ch++) data[i + ch] = data[i + ch] * (1 - alpha) + tone(ch) * shade * alpha;
        data[i + 3] = 255 * (under + alpha * (1 - under));
      } else {
        for (let ch = 0; ch < 3; ch++) data[i + ch] = tone(ch);
        data[i + 3] = 255 * alpha;
      }
    }
  }
}

// The image a surface draws into, then onto a canvas with its shadow: tape
// and paper lie on the page and lift a little from it.
function withShadow(W, H, draw, shadow = 0.28) {
  const flat = canvas(W, H);
  const g = flat.getContext("2d");
  const img = g.createImageData(W, H);
  draw(img.data);
  g.putImageData(img, 0, 0);
  const out = canvas(W, H);
  const o = out.getContext("2d");
  o.shadowColor = `rgba(0, 0, 0, ${shadow})`;
  o.shadowBlur = Math.max(2, H * 0.03);
  o.shadowOffsetY = Math.max(1, H * 0.01);
  o.drawImage(flat, 0, 0);
  // the shadow drew under it; draw it again on top so its edges are its own
  o.shadowColor = "transparent";
  o.drawImage(flat, 0, 0);
  return out;
}

// A surface stroke: painted (and its ink measured) the first time it's asked for.
function lazyStroke(width, height, unit, ends, paint) {
  let url;
  const stroke = {
    height,
    unit,
    ratio: width / height,
    left: ends[0],
    right: ends[1],
    top: ends[2] ?? 0,
    bottom: ends[3] ?? 0,
    ink: { left: ends[0] * 0.5, right: width - ends[1] * 0.5, top: height * 0.06, bottom: height * 0.94 },
    url: () =>
      (url ??= (() => {
        const c = paint();
        stroke.ink = inkOf(c);
        return toURL(c);
      })()),
  };
  return stroke;
}

/**
 * Masking tape for lines: a strip per line, torn at both ends, picked by
 * length as brush strokes are. `color` is the tape's (cream).
 */
export function tapeStrokes({ color = TAPE, height = 96, shortest = 1.6, longest = 30, steps = 16, variants = 3, seed = 1 } = {}) {
  const base = rgb(color);
  const strokes = [];
  for (let step = 0; step < steps; step++) {
    const ratio = shortest * (longest / shortest) ** (step / Math.max(1, steps - 1));
    for (let v = 0; v < variants; v++) {
      const W = Math.round(ratio * (1 + (v / Math.max(1, variants - 1) - 0.5) * 0.12) * height);
      const H = height;
      const n = strokes.length;
      const s = seed * 7919 + n * 31;
      const rand = random(s);
      const ends = Math.round(H * 0.75);
      const stroke = lazyStroke(W, H, H, [ends, ends], () =>
        withShadow(W, H, (data) => {
          // a strip a little narrower than the line, turned a hair
          const pad = H * 0.07;
          const maxSlope = (H * 0.05) / Math.max(W, 1);
          tapeStrip(data, W, H, {
            // drawn at about twice the size it's shown, as a box is on a sharp screen
            scale: 2,
            x0: H * 0.3 + rand() * H * 0.15,
            x1: W - H * 0.3 - rand() * H * 0.15,
            y0: pad,
            y1: H - pad,
            slope: (rand() - 0.5) * 2 * maxSlope,
            base,
            seed: s,
          });
        }),
      );
      strokes.push(Object.assign(stroke, { id: n }));
    }
  }
  return strokes;
}

/**
 * Masking tape for boxes: strips laid side by side down the passage, a
 * little over each other, their ends torn and uneven, each turned a hair.
 */
export function tapeBoxes({ color = TAPE, seed = 1, scale = Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
  const base = rgb(color);
  const cache = new Map();
  return {
    box: true,
    // drawn at the screen's density (up to 2x), so the crepe is as fine as a line's
    fit(width, height, cssUnit, variant = 0) {
      const W = Math.max(16, Math.round((width * scale) / 8) * 8);
      const H = Math.max(16, Math.round((height * scale) / 8) * 8);
      const unit = cssUnit * scale;
      const key = `${W}x${H}/${Math.round(unit)}/${variant}`;
      if (!cache.has(key)) {
        const s = seed * 7919 + variant * 131 + 23;
        const ends = Math.round(Math.min(W * 0.15, H * 0.15, unit));
        const stroke = lazyStroke(W, H, unit, [ends, ends, ends, ends], () =>
          withShadow(W, H, (data) => {
            const rand = random(s);
            // tape about a line and a half wide, overlapping a little
            const tape = Math.min(H, unit * (1.3 + rand() * 0.3));
            const rows = Math.max(1, Math.round((H - tape) / (tape * 0.85)) + 1);
            const step = rows > 1 ? (H - tape) / (rows - 1) : 0;
            for (let r = 0; r < rows; r++) {
              const y0 = step * r + (rand() - 0.5) * tape * 0.08;
              tapeStrip(data, W, H, {
                scale,
                x0: rand() * unit * 0.5,
                x1: W - rand() * unit * 0.5,
                y0: clamp(y0, 0, H - tape),
                y1: clamp(y0, 0, H - tape) + tape,
                slope: (rand() - 0.5) * 0.012,
                base,
                seed: s + r * 17,
              });
            }
          }, 0.12),
        );
        cache.set(key, Object.assign(stroke, { id: `tape-${variant}` }));
      }
      return cache.get(key);
    },
  };
}

// ------------------------------------------------------------ torn paper --

const PAPER = "#f2eee4";

// A piece of torn paper, drawn onto `data`: `x0`–`x1`, `y0`–`y1`, turned by
// `slope`, each edge torn by `tear` px (0 for a cut edge). Where it's torn
// the paper's core shows, paler and fibrous, in a rim along the edge, and
// loose fibres stick out past it.
function paperPiece(data, W, H, { x0, x1, y0, y1, slope = 0, base, seed, tear = [6, 6, 6, 6], scale = 1 }) {
  const rand = random(seed);
  const edges = [0, 1, 2, 3].map((i) => fbm(seed + 11 + i, 5));
  const jag = [0, 1, 2, 3].map((i) => noise2(seed + 21 + i));
  const mottle = fbm(seed + 31, 4);
  const fibres = noise2(seed + 32);
  const fibres2 = noise2(seed + 33);
  const fuzz = noise2(seed + 34);
  // which way each edge was torn: the rim shows on some edges more than others
  const rimWidth = [0, 1, 2, 3].map(() => (1.2 + rand() * 2.2) * scale);
  // an edge's offset at a point along it: a wandering tear, with small jags
  const tornAt = (i, t) => (tear[i] ? edges[i](t * 0.012 / scale, i * 7) * tear[i] * 2.4 + (jag[i](t * 0.35 / scale, i) - 0.5) * tear[i] * 0.35 : 0);
  const cx = (x0 + x1) / 2;
  const reach = Math.max(...tear) * 1.5 + 4 * scale;
  const top = Math.max(0, Math.floor(Math.min(y0, y0 + slope * (x0 - cx), y0 + slope * (x1 - cx)) - reach));
  const bottom = Math.min(H, Math.ceil(Math.max(y1, y1 + slope * (x0 - cx), y1 + slope * (x1 - cx)) + reach));
  const left = Math.max(0, Math.floor(x0 - reach));
  const right = Math.min(W, Math.ceil(x1 + reach));
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const u = x - cx;
      const v = y - slope * u;
      // how far inside each edge (top, right, bottom, left), torn
      const d = [
        v - (y0 + tornAt(0, x)),
        x1 + tornAt(1, v) - x,
        y1 + tornAt(2, x) - v,
        x - (x0 + tornAt(3, v)),
      ];
      let inside = Infinity;
      let nearest = 0;
      for (let i = 0; i < 4; i++) if (d[i] < inside) [inside, nearest] = [d[i], i];
      const fibre = fibres(x * 0.6 / scale, y * 0.6 / scale) * 0.6 + fibres2(x * 1.7 / scale, y * 0.4 / scale) * 0.4;
      let alpha;
      let pale = 0; // how much of the paler core shows
      if (inside < 0) {
        // past the edge: only loose fibres, on torn edges
        if (!tear[nearest] || inside < -3 * scale) continue;
        const f = fuzz(x * 1.3 / scale, y * 1.3 / scale);
        alpha = f > 0.62 ? (1 + inside / (3 * scale)) * (f - 0.62) * 2.2 : 0;
        if (alpha < 0.02) continue;
        pale = 1;
      } else if (tear[nearest] && inside < rimWidth[nearest]) {
        // the rim: the torn core, paler, fibrous, a little see-through
        const t = inside / rimWidth[nearest];
        alpha = clamp(0.55 + t * 0.45 + (fibre - 0.5) * 0.5, 0.25, 1);
        pale = 1 - t * 0.6;
      } else {
        alpha = clamp(inside + 0.5, 0, 1);
      }
      // the sheet: soft mottling, short fibres, lit very gently
      const m = mottle(u * 0.006 / scale, v * 0.006 / scale);
      const shade = 1 + m * 0.07 + (fibre - 0.5) * 0.05;
      const i = (y * W + x) * 4;
      const core = [252, 251, 247];
      for (let c = 0; c < 3; c++) {
        const tone = base[c] * shade * (1 - pale) + core[c] * pale;
        const under = data[i + 3] / 255;
        data[i + c] = clamp(under > 0 ? data[i + c] * (1 - alpha) + tone * alpha : tone, 0, 255);
      }
      data[i + 3] = 255 * Math.max(data[i + 3] / 255, alpha);
    }
  }
}

/**
 * Torn paper for lines: a strip per line, torn from a sheet, its long
 * edges gently torn and its ends roughly. `color` is the paper's (warm white).
 */
export function paperStrokes({ color = PAPER, height = 96, shortest = 1.6, longest = 30, steps = 16, variants = 3, seed = 1 } = {}) {
  const base = rgb(color);
  const strokes = [];
  for (let step = 0; step < steps; step++) {
    const ratio = shortest * (longest / shortest) ** (step / Math.max(1, steps - 1));
    for (let v = 0; v < variants; v++) {
      const W = Math.round(ratio * (1 + (v / Math.max(1, variants - 1) - 0.5) * 0.12) * height);
      const H = height;
      const n = strokes.length;
      const s = seed * 7919 + n * 37 + 5;
      const rand = random(s);
      const ends = Math.round(H * 0.8);
      const stroke = lazyStroke(W, H, H, [ends, ends], () =>
        withShadow(W, H, (data) => {
          const maxSlope = (H * 0.05) / Math.max(W, 1);
          paperPiece(data, W, H, {
            x0: H * 0.32 + rand() * H * 0.12,
            x1: W - H * 0.32 - rand() * H * 0.12,
            y0: H * 0.1,
            y1: H * 0.9,
            slope: (rand() - 0.5) * 2 * maxSlope,
            base,
            seed: s,
            // the long edges torn a little, the ends a lot
            tear: [H * 0.035, H * 0.09, H * 0.035, H * 0.09],
          });
        }),
      );
      strokes.push(Object.assign(stroke, { id: n }));
    }
  }
  return strokes;
}

/** Torn paper for boxes: a sheet torn on every side, the passage on it. */
export function paperBoxes({ color = PAPER, seed = 1, scale = Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
  const base = rgb(color);
  const cache = new Map();
  return {
    box: true,
    fit(width, height, cssUnit, variant = 0) {
      const W = Math.max(16, Math.round((width * scale) / 8) * 8);
      const H = Math.max(16, Math.round((height * scale) / 8) * 8);
      const unit = cssUnit * scale;
      const key = `${W}x${H}/${Math.round(unit)}/${variant}`;
      if (!cache.has(key)) {
        const s = seed * 7919 + variant * 131 + 29;
        const ends = Math.round(Math.min(W * 0.15, H * 0.15, unit));
        const stroke = lazyStroke(W, H, unit, [ends, ends, ends, ends], () =>
          withShadow(W, H, (data) => {
            const tear = unit * 0.18;
            paperPiece(data, W, H, {
              x0: tear * 1.6,
              x1: W - tear * 1.6,
              y0: tear * 1.6,
              y1: H - tear * 1.6,
              slope: (random(s)() - 0.5) * 0.006,
              base,
              seed: s,
              tear: [tear, tear, tear, tear],
              scale,
            });
          }, 0.25),
        );
        cache.set(key, Object.assign(stroke, { id: `paper-${variant}` }));
      }
      return cache.get(key);
    },
  };
}
