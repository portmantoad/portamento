// Surfaces that aren't painted with a brush: masking tape and torn paper,
// for lines (a strip per line) and boxes (strips laid down a passage, or a
// torn sheet). Handed to the stroke engine as strokes: images with nine-slice
// ends and measured ink. Docs: README.md, and docs/plans/text.md.
//
// How they're drawn, so they're quick: each surface is a tile, made once
// (paper: a blank sheet rendered with patina, fetched; tape: its crepe and
// mottling, generated here, seamless). A strip or sheet is a shape, its torn
// outline filled with the tile. Only its edges are drawn on their own: the
// tear's pale rim and the loose fibres past it, as short strokes along the
// edge. Shapes and strokes are what the browser's canvas does fast.

import { paperURL } from "./packs.js";

// ------------------------------------------------------------------ noise --

// Value noise: smooth random values on a lattice, the same for the same seed.
// With `px` and `cells`, it wraps every px pixels (cells lattice cells across,
// each way), for a seamless tile; its input is then in px.
function noise2(seed, px = 0, cells = [0, 0]) {
  const hash = (x, y) => {
    if (px) {
      x = ((x % cells[0]) + cells[0]) % cells[0];
      y = ((y % cells[1]) + cells[1]) % cells[1];
    }
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t) => t * t * (3 - 2 * t);
  const sx = px ? cells[0] / px : 1;
  const sy = px ? cells[1] / px : 1;
  return (x, y) => {
    x *= sx;
    y *= sy;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = fade(x - xi);
    const yf = fade(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

// Layers of noise, each finer and fainter: -0.5 to 0.5, about. Given px and
// cells (the coarsest layer's), it wraps every px pixels too.
function fbm(seed, octaves = 4, px = 0, cells = [0, 0]) {
  const layers = Array.from({ length: octaves }, (_, i) =>
    px ? noise2(seed + i * 101, px, [cells[0] << i, cells[1] << i]) : noise2(seed + i * 101));
  return (x, y) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    for (const n of layers) {
      sum += ((px ? n(x, y) : n(x * f, y * f)) - 0.5) * amp;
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
const PX_PER_MM = 96 / 25.4; // CSS px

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
const css = ([r, g, b], a = 1) => `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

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

// A surface drawn into its own canvas, then onto the result with its shadow:
// tape and paper lie on the page and lift a little from it. `contact`: a
// faint shadow hugging the edge all round, unmoved, as strips laid on each
// other show where one ends and the next begins.
// `basis`: the length its shadow is sized by (the surface's shorter side,
// unless said: a box that's cropped to size gives its line height, so its
// shadow is the same at any size).
async function withShadow(W, H, draw, shadow = 0.28, contact = 0, basis = Math.min(H, W)) {
  const flat = canvas(W, H);
  await draw(flat.getContext("2d"), flat);
  const out = canvas(W, H);
  const o = out.getContext("2d");
  o.shadowColor = `rgba(0, 0, 0, ${shadow})`;
  o.shadowBlur = Math.max(2, basis * 0.02);
  o.shadowOffsetY = Math.max(1, basis * 0.006);
  o.drawImage(flat, 0, 0);
  if (contact) {
    o.shadowColor = `rgba(0, 0, 0, ${contact})`;
    o.shadowBlur = Math.max(1, basis * 0.012);
    o.shadowOffsetY = 0;
    o.drawImage(flat, 0, 0);
  }
  // the shadow drew under it; draw it again on top so its edges are its own
  o.shadowColor = "transparent";
  o.drawImage(flat, 0, 0);
  return out;
}

// A surface stroke: drawn (and its ink measured) the first time it's asked for.
function lazyStroke(width, height, unit, ends, paint) {
  let url;
  let resolvedUrl = null;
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
      (url ??= (async () => {
        const c = await paint();
        stroke.ink = inkOf(c);
        resolvedUrl = await toURL(c);
        return resolvedUrl;
      })()),
    revoke() {
      if (resolvedUrl) {
        URL.revokeObjectURL(resolvedUrl);
        resolvedUrl = null;
        url = null;
      }
    },
  };
  return stroke;
}

// A polyline along an outline, as points.
function trace(path, points, first) {
  points.forEach(([x, y], i) => (i || !first ? path.lineTo(x, y) : path.moveTo(x, y)));
}

// Loose fibres past a torn edge (out = 1: to the edge's left as it runs; -1:
// its right), or back into the pale rim: short, thin, slightly bent strokes,
// mostly pointing away from the edge. `tail`: how much longer than `length`
// the odd one runs; `weight(i)`: how likely one is at point i (0–1).
function fibres(g, edge, out, { rand, length, density, width, color, alpha, curl = 0.5, tail = 2.2, weight }) {
  g.lineCap = "round";
  g.strokeStyle = color;
  for (let i = 1; i < edge.length; i++) {
    if (rand() > density * (weight ? weight(i) : 1)) continue;
    const [x, y] = edge[i];
    const [px, py] = edge[i - 1];
    let nx = (y - py) * out;
    let ny = -(x - px) * out;
    const n = Math.hypot(nx, ny) || 1;
    [nx, ny] = [nx / n, ny / n];
    const turn = (rand() - 0.5) * 1.4;
    const [dx, dy] = [nx * Math.cos(turn) - ny * Math.sin(turn), nx * Math.sin(turn) + ny * Math.cos(turn)];
    const len = length * (0.3 + rand() * rand() * tail);
    const bend = (rand() - 0.5) * len * curl;
    g.globalAlpha = alpha * (0.4 + rand() * 0.6);
    g.lineWidth = width * (0.6 + rand() * 0.8);
    g.beginPath();
    g.moveTo(x - dx * len * 0.15, y - dy * len * 0.15);
    g.quadraticCurveTo(x + dx * len * 0.5 - dy * bend, y + dy * len * 0.5 + dx * bend, x + dx * len, y + dy * len);
    g.stroke();
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------- masking tape --

const TAPE = "#ece6d2";

// The tape's surface, made once per colour and density, seamless: a fine
// broken crinkle running across it (the crepe), soft mottling where it's
// thinner and lets more light through, and a little grain. Its alpha is the
// tape's: a little see-through, more where it's thinner.
const tapeTiles = new Map();
function tapeTile(color, scale) {
  const key = `${color}/${scale}`;
  if (tapeTiles.has(key)) return tapeTiles.get(key);
  const base = rgb(color);
  const T = Math.round(256 * scale);
  const cells = (per) => Math.max(1, Math.round(T * per));
  const crinkle = fbm(41, 4, T, [cells(0.3 / scale), cells(0.11 / scale)]);
  const crinkle2 = fbm(42, 3, T, [cells(0.2 / scale), cells(0.075 / scale)]);
  const mottle = fbm(43, 4, T, [cells(0.01 / scale), cells(0.02 / scale)]);
  const grain = noise2(44, T, [cells(0.8 / scale), cells(0.8 / scale)]);
  const c = canvas(T, T);
  const g = c.getContext("2d");
  const img = g.createImageData(T, T);
  const d = img.data;
  const at = (x, y) => crinkle(x, y) * 0.7 + crinkle2(x, y) * 0.3;
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const m = mottle(x, y);
      const light = 1 + (at((x + 1) % T, y) - at(x, y)) * 0.35 + m * 0.07 + (grain(x, y) - 0.5) * 0.03;
      const i = (y * T + x) * 4;
      d[i] = clamp(base[0] * light, 0, 255);
      d[i + 1] = clamp(base[1] * light, 0, 255);
      d[i + 2] = clamp(base[2] * light, 0, 255);
      d[i + 3] = 255 * clamp(0.84 - m * 0.12, 0.7, 0.92);
    }
  }
  g.putImageData(img, 0, 0);
  tapeTiles.set(key, c);
  return c;
}

// One strip of masking tape onto `g`: `x0`–`x1` its ends, `y0`–`y1` its
// edges, turned by `slope` (px down per px along). Its long edges are cut
// clean, a hair wavy, with a faint line of adhesive; its ends are mostly torn,
// irregularly, the tear paler and fibrous with loose fibres past it, and now
// and then cut straight. Over a strip already down, its edge casts a thin,
// faint line on the one below. `anchored`: everything in its left half
// measured from its left end, and in its right half from its right, so the
// same strip painted longer differs only in the middle (a box crops it to
// size: see cropped()).
function tapeStrip(g, flat, { x0, x1, y0, y1, slope = 0, base, seed, scale = 1, tile, anchored = false }) {
  const rand = random(seed);
  const width = y1 - y0;
  const cx = (x0 + x1) / 2;
  const tears = [fbm(seed + 5, 5), fbm(seed + 6, 5)];
  const wobble = fbm(seed + 8, 3);
  const ends = [0, 1].map(() => {
    const cut = rand() < 0.2;
    return { cut, lean: (rand() - 0.5) * width * (cut ? 0.25 : 0.55), depth: width * (0.08 + rand() * 0.1), rim: (1 + rand() * 1.5) * scale };
  });
  const at = (u, v) => [cx + u, v + slope * u];
  const endAt = (k, v) => {
    const e = ends[k];
    const across = (v - y0) / width - 0.5;
    if (e.cut) return e.lean * across;
    return e.lean * across + tears[k](v * 0.045 / scale, k * 5) * e.depth * 2 + tears[k](v * 0.4 / scale, k * 5 + 3) * 1.6 * scale;
  };
  const left = x0 - cx;
  const right = x1 - cx;
  const edgeAt = (u) => wobble((anchored ? (u < 0 ? u - left : 977 + right - u) : u) * 0.01 / scale, 0) * 0.8 * scale;
  // the outline: along the top, down the right end, back along the bottom, up the left
  const step = Math.max(1, scale);
  const top = [], rightEnd = [], bottom = [], leftEnd = [];
  for (let u = left + endAt(0, y0); u <= right + endAt(1, y0); u += 8 * scale) top.push(at(u, y0 + edgeAt(u)));
  top.push(at(right + endAt(1, y0), y0 + edgeAt(right)));
  for (let v = y0; v <= y1; v += step) rightEnd.push(at(right + endAt(1, v), v));
  for (let u = right + endAt(1, y1); u >= left + endAt(0, y1); u -= 8 * scale) bottom.push(at(u, y1 + edgeAt(u)));
  bottom.push(at(left + endAt(0, y1), y1 + edgeAt(left)));
  for (let v = y1; v >= y0; v -= step) leftEnd.push(at(left + endAt(0, v), v));
  const shape = new Path2D();
  trace(shape, top, true);
  trace(shape, rightEnd);
  trace(shape, bottom);
  trace(shape, leftEnd);
  shape.closePath();

  // the line its edge casts on tape already down: just outside it, and
  // only where there's tape (as paper strips' edges show, and no more)
  const over = canvas(flat.width, flat.height);
  const og = over.getContext("2d");
  // soft: strokes of a few widths, faint, darkest at the edge
  og.globalAlpha = 0.4;
  for (const w of [1, 2.2, 3.6]) {
    og.lineWidth = w * scale;
    og.stroke(shape);
  }
  og.globalAlpha = 1;
  og.globalCompositeOperation = "destination-out";
  og.fill(shape);
  og.globalCompositeOperation = "destination-in";
  og.drawImage(flat, 0, 0);

  // the tape: its tile, turned with it (anchored: each half's from its own end)
  const pattern = g.createPattern(tile, "repeat");
  const [tx, ty] = [rand() * tile.width, rand() * tile.height];
  if (anchored) {
    const W = g.canvas.width;
    [[0, cx, tx], [cx, W, W - tx]].forEach(([a, b, ox]) => {
      g.save();
      g.beginPath();
      g.rect(a, 0, b - a, g.canvas.height);
      g.clip();
      pattern.setTransform(new DOMMatrix().translate(ox, ty));
      g.fillStyle = pattern;
      g.fill(shape);
      g.restore();
    });
  } else {
    pattern.setTransform(new DOMMatrix().translate(tx, ty).rotate((Math.atan(slope) * 180) / Math.PI));
    g.fillStyle = pattern;
    g.fill(shape);
  }

  const pale = css(mix(base, [252, 250, 244], 0.75));
  g.save();
  g.clip(shape);
  // the adhesive's faint line along each long edge
  g.strokeStyle = "rgba(0, 0, 0, 0.035)";
  g.lineWidth = 2.4 * scale;
  for (const edge of [top, bottom]) {
    g.beginPath();
    trace(g, edge, true);
    g.stroke();
  }
  // a torn end's pale, fibrous rim
  ends.forEach((e, k) => {
    if (e.cut) return;
    const edge = k ? rightEnd : leftEnd;
    g.globalAlpha = 0.55;
    g.strokeStyle = pale;
    g.lineWidth = e.rim * 2;
    g.beginPath();
    trace(g, edge, true);
    g.stroke();
    g.globalAlpha = 1;
    fibres(g, edge, -1, { rand, length: e.rim * 1.5, density: 0.5, width: 0.5 * scale, color: pale, alpha: 0.5 });
  });
  g.restore();
  // loose fibres past each torn end (the outline runs clockwise: out is to its left)
  ends.forEach((e, k) => {
    if (!e.cut) fibres(g, k ? rightEnd : leftEnd, 1, { rand, length: 2.5 * scale, density: 0.35, width: 0.45 * scale, color: pale, alpha: 0.45 });
  });

  // its edge's line on the tape below
  g.globalAlpha = 0.14;
  g.drawImage(over, 0, 0);
  g.globalAlpha = 1;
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
        withShadow(W, H, (g, flat) => {
          // drawn at about twice the size it's shown, as a box is on a sharp screen
          const pad = H * 0.07;
          const maxSlope = (H * 0.05) / Math.max(W, 1);
          tapeStrip(g, flat, {
            scale: 2,
            x0: H * 0.3 + rand() * H * 0.15,
            x1: W - H * 0.3 - rand() * H * 0.15,
            y0: pad,
            y1: H - pad,
            slope: (rand() - 0.5) * 2 * maxSlope,
            base,
            seed: s,
            tile: tapeTile(color, 2),
          });
        }, 0.28, 0.45),
      );
      strokes.push(Object.assign(stroke, { id: n }));
    }
  }
  strokes.revoke = () => strokes.forEach((s) => s.revoke?.());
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
          withShadow(W, H, (g, flat) => {
            const rand = random(s);
            // tape about a line and a half wide, overlapping a little
            const tape = Math.min(H, unit * (1.3 + rand() * 0.3));
            // enough strips that each overlaps the next (rounding down left gaps)
            const rows = Math.max(1, Math.ceil((H - tape) / (tape * 0.85)) + 1);
            const step = rows > 1 ? (H - tape) / (rows - 1) : 0;
            const tile = tapeTile(color, scale);
            for (let r = 0; r < rows; r++) {
              const y0 = clamp(step * r + (rand() - 0.5) * tape * 0.08, 0, H - tape);
              tapeStrip(g, flat, {
                scale,
                x0: rand() * unit * 0.5,
                x1: W - rand() * unit * 0.5,
                y0,
                y1: y0 + tape,
                slope: (rand() - 0.5) * 0.012,
                base,
                seed: s + r * 17,
                tile,
              });
            }
          }, 0.12),
        );
        cache.set(key, Object.assign(stroke, { id: `tape-${variant}` }));
      }
      return cache.get(key);
    },
    // live, in `line` (the element's box, `margin` px bigger all round): strips
    // down it, each its own row, a little over the one above, and the last
    // pinned to the bottom, over the rest. Taller, the last moves down and the
    // next comes out from under it; wider, each strip shows more of its middle
    mount(line, { unit: cssUnit, variant = 0 }) {
      const s = seed * 7919 + variant * 131 + 23;
      const holder = document.createElement("span");
      holder.className = "pt-surface";
      line.prepend(holder);
      const margin = Math.ceil(cssUnit);
      const tape = cssUnit * 1.45; // about a line and a half wide
      const step = tape * 0.85; // overlapping a little
      const pad = Math.ceil(cssUnit * 0.4); // room for its shadow
      // three strips, each painted once (per size), the rows taking turns
      const looks = [0, 1, 2].map((k) => {
        const r = random(s + k * 53);
        return { k, thick: tape * (0.92 + r() * 0.16), seed: s + k * 17, ends: [r(), r()] };
      });
      const rows = [];
      const make = (k, bottom) => {
        const r = random(s + 1000 + k * 7);
        const look = looks[(k * 2 + variant) % looks.length];
        const el = document.createElement("span");
        el.className = "pt-surface-row";
        const flip = r() < 0.5 ? -1 : 1;
        const turn = (r() - 0.5) * 0.7; // deg: a hair off level
        const jitter = (r() - 0.5) * tape * 0.08;
        const h = look.thick + 2 * pad;
        Object.assign(el.style, {
          height: `${h}px`,
          top: bottom
            ? `max(${margin - pad}px, calc(100% - ${margin + look.thick + pad}px))`
            : `${margin + k * step + jitter - pad}px`,
          transform: `rotate(${turn}deg) scaleX(${flip})`,
        });
        const show = cropLayers(el, "x");
        holder.append(el);
        return { el, look, show };
      };
      const last = make(99, true);
      let images = null; // the looks' images, and their size
      const put = (row) => images && row.show(images.urls[row.look.k], images.w, row.look.thick + 2 * pad);
      // how many rows above the last: enough to reach under it
      let count = -1;
      // (at once: text grows a whole line at a time, so a row fading in would
      // leave a gap, and one fading out would hang below the box)
      const layout = (h) => {
        const reach = h - last.look.thick + 0.15 * tape; // the last's top, and a little under
        const n = reach <= 0 ? 0 : Math.max(1, Math.ceil((reach - tape) / step) + 1);
        if (n === count) return;
        while (rows.length < n) {
          const row = make(rows.length, false);
          put(row);
          last.el.before(row.el);
          rows.push(row);
        }
        rows.forEach((row, k) => row.el.classList.toggle("pt-surface-row--off", k >= n));
        count = n;
      };
      const box = liveBox({
        unit: cssUnit,
        margin,
        paint: (w, _h, unit) => Promise.all(looks.map(async (look) => {
          const W = Math.round((w + 2 * margin) * scale);
          const H = Math.round((look.thick + 2 * pad) * scale);
          const [y0, y1] = [pad * scale, (pad + look.thick) * scale];
          const c = await withShadow(W, H, (g, flat) => {
            tapeStrip(g, flat, {
              scale,
              x0: (margin + look.ends[0] * unit * 0.35) * scale,
              x1: W - (margin + look.ends[1] * unit * 0.35) * scale,
              y0,
              y1,
              base,
              seed: look.seed,
              tile: tapeTile(color, scale),
              anchored: true,
            });
          }, 0.14, 0.3, unit * 6 * scale);
          return toURL(c);
        })),
        show: (urls, [w]) => {
          images = { urls, w: Math.round((w + 2 * margin) * scale) / scale };
          [...rows, last].forEach(put);
        },
      });
      return {
        id: `tape-${variant}`,
        margin,
        ready: box.ready,
        resize(w, h, lineHeight) {
          box.resize(w, h, lineHeight);
          layout(h);
        },
        destroy: () => (box.destroy(), holder.remove()),
      };
    },
  };
}

// ------------------------------------------------------------ live boxes --
//
// A box that follows its element as the page is resized, without stretching
// or being painted again: it's painted bigger than it's shown, and shown
// cropped. In quarters (or, for a strip, halves), each pinned to its own
// corner of the element and of the painting, cross-fading into each other
// across the middle (portamento's style for .pt-crop: strokes.js). Resized,
// a box just shows more or less of its middle. Painted anchored (each
// quarter measured from its own corner), it can be painted bigger when the
// element outgrows it, and nothing that was showing moves.

// How far past what it's shown at a box is painted, so it can grow a while
// before it's painted bigger (CSS px)
const roomFor = (v) => Math.ceil(Math.max(v * 1.25, v + 128) / 64) * 64;
// the cross-fade, either side of the middle (CSS px; as .pt-crop's)
const SEAM = 16;

function cropLayers(parent, split) {
  const layers = (split === "x" ? ["l", "r"] : ["tl", "tr", "bl", "br"]).map((q) => {
    const el = document.createElement("span");
    el.className = `pt-crop pt-crop--${q}`;
    parent.append(el);
    return el;
  });
  return (url, w, h) => {
    for (const el of layers) Object.assign(el.style, { backgroundImage: `url("${url}")`, backgroundSize: `${w}px ${h}px` });
  };
}

// An image ready to show (so swapping it in doesn't blink).
const decoded = async (url) => {
  const img = new Image();
  img.src = url;
  await img.decode().catch(() => {});
  return url;
};

// A live box: `paint(width, height)` (the element's size it's painted for,
// rounded up: CSS px) resolves to an image URL, or the pieces' URLs; `show`
// puts them up (given the size they were painted for). Painted again only when the element outgrows it, or its line
// height changes by a fifth.
function liveBox({ unit, paint, show, margin }) {
  let room = null; // [w, h] it's painted (or being painted) to hold
  let shown = [];
  let version = 0;
  let first;
  const ready = new Promise((done) => (first = done));
  let painted = unit;
  const repaint = async (w, h) => {
    const mine = ++version;
    room = [roomFor(w), roomFor(h)];
    const urls = [].concat(await paint(room[0], room[1], unit));
    await Promise.all(urls.map(decoded));
    if (mine !== version) return urls.forEach((u) => URL.revokeObjectURL(u));
    show(urls, room);
    shown.forEach((u) => URL.revokeObjectURL(u));
    shown = urls;
    first();
  };
  return {
    margin,
    ready,
    resize(w, h, lineHeight = unit) {
      if (Math.abs(lineHeight - painted) > painted * 0.2) [unit, painted, room] = [lineHeight, lineHeight, null];
      if (!room || w + 2 * SEAM > room[0] || h + 2 * SEAM > room[1]) repaint(w, h).catch((e) => console.error(e));
    },
    destroy() {
      version++;
      shown.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}

// ------------------------------------------------------------ torn paper --

/** The papers built in: blank sheets rendered with patina (packs/paper/). */
export const PAPERS = ["white", "cream", "newsprint", "kraft", "washi", "watercolor", "recycled", "black"];

let papersInfo = null;
const paperInfo = () => (papersInfo ??= fetch(paperURL("papers.json")).then((r) => r.json()));

// A paper's tile (512px, shown at 256 CSS px), recoloured if a colour's given:
// its texture kept, its tint swapped.
const paperTiles = new Map();
function paperTile(kind, color) {
  const key = `${kind}/${color ?? ""}`;
  if (!paperTiles.has(key)) {
    paperTiles.set(key, (async () => {
      if (!PAPERS.includes(kind)) throw new Error(`portamento: no paper "${kind}" (${PAPERS.join(", ")})`);
      const info = (await paperInfo()).papers[kind];
      const img = new Image();
      img.src = paperURL(`${kind}.jpg`);
      await img.decode();
      const c = canvas(img.naturalWidth, img.naturalHeight);
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const tint = rgb(info.tint);
      if (color) {
        const want = rgb(color);
        const data = g.getImageData(0, 0, c.width, c.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) for (let ch = 0; ch < 3; ch++) d[i + ch] = clamp((d[i + ch] / tint[ch]) * want[ch], 0, 255);
        g.putImageData(data, 0, 0);
      }
      return { tile: c, tint: color ? rgb(color) : tint, fibreLength: info.fibreLength };
    })());
  }
  return paperTiles.get(key);
}

// A piece of torn paper onto `g`: `x0`–`x1`, `y0`–`y1`, turned by `slope`,
// each edge torn by `tear` px (0 for a cut edge), filled with its paper's
// tile. Where it's torn the paper's core shows, paler and fibrous, in a rim
// along the edge, and loose fibres stick out past it, as long as the paper's
// fibres are (washi's long and wispy, copy paper's short). An edge in
// `along` was torn with the grain, as a long strip's sides are: it wanders
// gently rather than jags. `skew`: how far each edge drifts, end to end, so
// a strip's sides aren't quite parallel. A cut edge (`tear` 0) is cut
// with scissors: straight, a snip at a time, with no core or fibres.
//
// `anchored`: each quarter of the sheet is measured from its own corner (its
// tears, its core and fibres, its paper's grain), so the same sheet painted
// bigger differs only across its middle. A box crops it to its size that
// way, and grows without anything moving (cropped()). Square and level:
// `slope` and `skew` don't apply.
function paperPiece(g, { x0, x1, y0, y1, slope = 0, seed, tear = [6, 6, 6, 6], along = [], skew = [0, 0, 0, 0], scale = 1, paper, anchored = false }) {
  const rand = random(seed);
  if (anchored) [slope, skew] = [0, [0, 0, 0, 0]];
  // each edge's tear, as a function of how far along it is from its end:
  // anchored, both halves the same function, each from its own end, so
  // where a box crops them they meet in the same place (its rim and fibres
  // are each half's own)
  const edges = [0, 1, 2, 3].map((i) => fbm(seed + 11 + i, along[i] ? 2 : 5));
  const jag = [0, 1, 2, 3].map((i) => noise2(seed + 21 + i));
  const spans = [[x0, x1], [y0, y1], [x0, x1], [y0, y1]];
  // how far along edge i a point at t is: from the start (anchored: from
  // the end nearer it)
  const along_ = (i, t) => {
    const [a, b] = spans[i];
    return anchored && t >= (a + b) / 2 ? b - t : t - a;
  };
  // a cut edge (tear 0): cut with scissors, a snip at a time, each snip
  // straight but not quite in line with the last (measured as along_ is)
  const snips = spans.map(([a, b], i) => {
    const r = random(seed + 41 + i);
    const knots = [[0, 0]];
    for (let u = 0; u < b - a; ) {
      u = Math.min(b - a, u + (40 + r() * 80) * scale);
      knots.push([u, (r() - 0.5) * 1.2 * scale]);
    }
    return knots;
  });
  const snipAt = (i, u) => {
    const knots = snips[i];
    let k = 1;
    while (k < knots.length - 1 && knots[k][0] < u) k++;
    const [[ua, a], [ub, b]] = [knots[k - 1], knots[k]];
    return a + (b - a) * Math.min(1, Math.max(0, (u - ua) / (ub - ua || 1)));
  };
  const tornAt = (i, t) => {
    const [a, b] = spans[i];
    const u = along_(i, t);
    const drift = skew[i] * ((t - a) / (b - a || 1) - 0.5);
    if (!tear[i]) return drift + snipAt(i, u);
    const wander = edges[i](u * (along[i] ? 0.005 : 0.012) / scale, i * 7) * tear[i] * 2.4;
    return drift + wander + (jag[i](u * 0.35 / scale, i) - 0.5) * tear[i] * (along[i] ? 0.12 : 0.35);
  };
  const cx = (x0 + x1) / 2;
  const at = (x, y) => [x, y + slope * (x - cx)];
  const step = Math.max(1, scale);
  const pointAt = [
    (t) => at(t, y0 + tornAt(0, t)),
    (t) => at(x1 + tornAt(1, t), t),
    (t) => at(t, y1 + tornAt(2, t)),
    (t) => at(x0 + tornAt(3, t), t),
  ];
  // each edge in halves, each from its own end towards the middle, and
  // whether it runs clockwise (not anchored: whole, clockwise)
  const run = (i, from, to, by) => {
    const points = [];
    for (let t = from; by > 0 ? t <= to : t >= to; t += by) points.push(pointAt[i](t));
    return points;
  };
  const halves = spans.map(([a, b], i) => {
    if (!anchored) return [{ points: i < 2 ? run(i, a, b, step) : run(i, b, a, -step), cw: 1, h: 0 }];
    const mid = (a + b) / 2;
    const A = run(i, a, mid - 1e-6, step);
    const B = run(i, b, mid, -step);
    return [{ points: A, cw: i < 2 ? 1 : -1, h: 0 }, { points: B, cw: i < 2 ? -1 : 1, h: 1 }];
  });
  // the outline, clockwise: top (left to right), right (down), bottom (right
  // to left), left (up): the half running clockwise, then the other back
  const sides = halves.map((hs) => {
    const [first, second] = hs[0].cw > 0 ? hs : [hs[1], hs[0]];
    return second ? [...first.points, ...[...second.points].reverse()] : first.points;
  });
  const shape = new Path2D();
  sides.forEach((side, i) => trace(shape, side, i === 0));
  shape.closePath();

  // the sheet: its paper's tile, drawn at the tile's own density (2x);
  // anchored, each quarter's from its own corner
  const pattern = g.createPattern(paper.tile, "repeat");
  const [tx, ty] = [rand() * paper.tile.width, rand() * paper.tile.height];
  if (anchored) {
    const [W, H] = [g.canvas.width, g.canvas.height];
    const [mx, my] = [Math.round(cx), Math.round((y0 + y1) / 2)];
    for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      g.save();
      g.beginPath();
      g.rect(qx ? mx : 0, qy ? my : 0, qx ? W - mx : mx, qy ? H - my : my);
      g.clip();
      pattern.setTransform(new DOMMatrix().translate(qx ? W - tx : tx, qy ? H - ty : ty).scale(scale / 2));
      g.fillStyle = pattern;
      g.fill(shape);
      g.restore();
    }
  } else {
    pattern.setTransform(new DOMMatrix().translate(tx, ty).scale(scale / 2));
    g.fillStyle = pattern;
    g.fill(shape);
  }

  // the torn core: paler (a dark paper's, lighter). A tear splits the sheet
  // at a slant, so along one stretch the core shows as a band, there and
  // there wide, and along the next the tear went the other way and it hardly
  // shows. Loose fibres are mostly where the band is: short, and few.
  const dark = paper.tint.reduce((a, b) => a + b, 0) / 3 < 110;
  const core = css(dark ? mix(paper.tint, [255, 255, 255], 0.28) : mix(paper.tint, [253, 252, 249], 0.75));
  const fibre = Math.min(paper.fibreLength, 4) * PX_PER_MM * scale; // (washi's 7mm fibres, kept to wisps)
  const long = paper.fibreLength > 2;
  const widest = (3 + Math.min(paper.fibreLength, 3)) * scale;
  const cores = halves.map((hs, i) =>
    hs.map(({ points, cw, h }) => {
      if (!tear[i]) return null;
      // anchored, each half its own chances, from its end
      const r = anchored ? random(seed + 71 + i * 2 + h) : rand;
      return { r, band: tornCore(g, shape, points, { rand: r, seed: seed + 31 + i + h * 4, widest, scale, color: core, dark, dir: cw }) };
    }));
  // loose fibres past each torn edge (out is to the left of a clockwise outline)
  halves.forEach((hs, i) => hs.forEach(({ points, cw }, k) => {
    if (!cores[i][k]) return;
    const { r, band } = cores[i][k];
    fibres(g, points, cw, {
      rand: r,
      // (long fibres, as washi's: fewer, fainter, finer, curling: a feathered edge)
      length: Math.max(scale, fibre * (long ? 0.3 : 0.8)),
      density: long ? 0.07 : 0.14,
      width: (long ? 0.35 : 0.4) * scale,
      color: core,
      alpha: long ? 0.3 : 0.45,
      curl: long ? 1.1 : 0.5,
      tail: long ? 1.2 : 0.9,
      weight: (j) => (band[j] > 0.8 * scale ? 1 : 0.15),
    });
  }));
}

// A torn core's surface: a mat of short fibres in the core's colour, at
// varied strength, so the band reads as fibre and not as a painted border.
// Made once per colour and density, seamless.
const coreTiles = new Map();
function coreTile(color, scale) {
  const key = color + scale;
  if (!coreTiles.has(key)) {
    const size = Math.round(64 * scale);
    const c = canvas(size, size);
    const g = c.getContext("2d");
    const rand = random(7);
    g.fillStyle = color;
    g.globalAlpha = 0.45;
    g.fillRect(0, 0, size, size);
    g.strokeStyle = color;
    g.lineCap = "round";
    for (let k = 0; k < 220; k++) {
      const [x, y] = [rand() * size, rand() * size];
      const turn = rand() * Math.PI;
      const len = (1.5 + rand() * 3.5) * scale;
      const [dx, dy] = [Math.cos(turn) * len, Math.sin(turn) * len];
      g.globalAlpha = 0.25 + rand() * 0.6;
      g.lineWidth = (0.4 + rand() * 0.7) * scale;
      // drawn again a tile over where it crosses an edge, so it wraps
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          g.beginPath();
          g.moveTo(x + ox - dx / 2, y + oy - dy / 2);
          g.lineTo(x + ox + dx / 2, y + oy + dy / 2);
          g.stroke();
        }
      }
    }
    coreTiles.set(key, c);
  }
  return coreTiles.get(key);
}

// One torn edge's core, inside the sheet's `shape`: a band along `side`
// whose width swells and dies away along it (up to `widest`), its inner
// edge ragged and soft. Returns its width at each point.
function tornCore(g, shape, side, { rand, seed, widest, scale, color, dark, dir = 1 }) {
  const swell = fbm(seed, 3);
  const ragged = noise2(seed + 7);
  const shows = -0.1 + rand() * 0.3; // how much of this edge shows its core
  const n = side.length;
  const widths = [];
  const inner = [];
  const fuzz = [];
  // the band's inner edge is the split in the paper, not the tear's outline:
  // measured from the outline smoothed, so it doesn't copy the tear's jags
  const reach = Math.round(6 * scale);
  const sums = [[0, 0]];
  for (const [x, y] of side) sums.push([sums.at(-1)[0] + x, sums.at(-1)[1] + y]);
  const smooth = (i) => {
    const a = Math.max(0, i - reach);
    const b = Math.min(n, i + reach + 1);
    return [(sums[b][0] - sums[a][0]) / (b - a), (sums[b][1] - sums[a][1]) / (b - a)];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = smooth(i);
    // its direction over a few points, so the tear's jags don't turn it
    const [ax, ay] = side[Math.max(0, i - 3)];
    const [bx, by] = side[Math.min(n - 1, i + 3)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const [ix, iy] = [(-(by - ay) / d) * dir, ((bx - ax) / d) * dir]; // inward (dir 1: it runs clockwise)
    // (points are about a CSS px apart); fibrous, so ragged finely
    const amount = Math.min(1, Math.max(0, swell(i / 80, 0) * 2.6 + shows));
    const w = amount * widest * (0.55 + 0.6 * ragged(i / 1.5, 0) + 0.25 * rand());
    widths.push(w);
    inner.push([x + ix * w, y + iy * w]);
    const f = w ? w * 1.3 + 0.5 * scale : 0;
    fuzz.push([x + ix * f, y + iy * f]);
  }
  const band = (edge, alpha) => {
    g.globalAlpha = alpha;
    g.beginPath();
    trace(g, side, true);
    trace(g, edge.reverse(), false);
    g.closePath();
    g.fill();
  };
  g.save();
  g.clip(shape);
  g.fillStyle = color;
  band(fuzz, dark ? 0.1 : 0.16); // its soft inner edge
  g.fillStyle = g.createPattern(coreTile(color, scale), "repeat");
  band(inner, dark ? 0.75 : 0.9);
  g.globalAlpha = 1;
  g.restore();
  return widths;
}

/**
 * Torn paper for lines: a strip per line, torn from a sheet of `paper`
 * (white unless said: see PAPERS), its long edges gently torn and its ends
 * roughly; or cut with scissors (`edge` "cut"). `color` recolours the
 * paper, keeping its texture.
 */
export function paperStrokes({ paper = "white", color, edge = "torn", height = 96, shortest = 1.6, longest = 30, steps = 16, variants = 3, seed = 1 } = {}) {
  const strokes = [];
  const cut = edge === "cut";
  for (let step = 0; step < steps; step++) {
    const ratio = shortest * (longest / shortest) ** (step / Math.max(1, steps - 1));
    for (let v = 0; v < variants; v++) {
      const W = Math.round(ratio * (1 + (v / Math.max(1, variants - 1) - 0.5) * 0.12) * height);
      const H = height;
      const n = strokes.length;
      const s = seed * 7919 + n * 37 + 5;
      const rand = random(s);
      const ends = Math.round(H * 0.8);
      const stroke = lazyStroke(W, H, H, [ends, ends], async () => {
        const sheet = await paperTile(paper, color);
        return withShadow(W, H, (g) => {
          const maxSlope = (H * 0.05) / Math.max(W, 1);
          paperPiece(g, {
            x0: H * 0.32 + rand() * H * 0.12,
            x1: W - H * 0.32 - rand() * H * 0.12,
            y0: H * 0.1,
            y1: H * 0.9,
            slope: (rand() - 0.5) * 2 * maxSlope,
            seed: s,
            scale: 2,
            paper: sheet,
            // torn: the long edges with the grain, smoothly, the ends
            // across it. Either way drifting a little so the strip's not
            // quite even (cut, its ends too: not quite square)
            tear: cut ? [0, 0, 0, 0] : [H * 0.035, H * 0.09, H * 0.035, H * 0.09],
            along: [true, false, true, false],
            skew: [(rand() - 0.5) * H * 0.08, cut ? (rand() - 0.5) * H * 0.12 : 0, (rand() - 0.5) * H * 0.08, cut ? (rand() - 0.5) * H * 0.12 : 0],
          });
        }, 0.28, 0.45);
      });
      strokes.push(Object.assign(stroke, { id: n }));
    }
  }
  strokes.revoke = () => strokes.forEach((s) => s.revoke?.());
  return strokes;
}

/**
 * Paper for boxes: a sheet of `paper`, the passage on it, torn as a strip
 * is (`edge` "torn", unless said: top and bottom gently, the sides roughly)
 * or cut with scissors ("cut").
 */
export function paperBoxes({ paper = "white", color, edge = "torn", seed = 1, scale = Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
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
        const stroke = lazyStroke(W, H, unit, [ends, ends, ends, ends], async () => {
          const sheet = await paperTile(paper, color);
          const cut = edge === "cut";
          return withShadow(W, H, (g) => {
            const tear = unit * 0.18;
            const r = random(s);
            const slope = (r() - 0.5) * 0.006;
            // each side a little off square, so the sheet's not quite a
            // rectangle, and a faint shadow hugging it, its edge showing.
            // Torn as a strip is: its top and bottom with the grain, gently,
            // its sides across it
            const skew = [0, 1, 2, 3].map((i) => (r() - 0.5) * (i % 2 ? H : W) * 0.008);
            paperPiece(g, {
              x0: tear * 1.6,
              x1: W - tear * 1.6,
              y0: tear * 1.6,
              y1: H - tear * 1.6,
              slope,
              seed: s,
              tear: cut ? [0, 0, 0, 0] : [tear * 0.4, tear, tear * 0.4, tear],
              along: [true, false, true, false],
              skew,
              scale,
              paper: sheet,
            });
          }, 0.25, 0.4);
        });
        cache.set(key, Object.assign(stroke, { id: `paper-${variant}` }));
      }
      return cache.get(key);
    },
    // live, in `line` (the element's box, `margin` px bigger all round): a
    // sheet painted bigger than the element and cropped to it, each quarter
    // pinned to its corner (liveBox)
    mount(line, { unit: cssUnit, variant = 0 }) {
      const s = seed * 7919 + variant * 131 + 29;
      const holder = document.createElement("span");
      holder.className = "pt-surface";
      line.prepend(holder);
      const show = cropLayers(holder, "xy");
      const margin = Math.ceil(cssUnit * 0.5);
      const box = liveBox({
        unit: cssUnit,
        margin,
        paint: async (w, h, cssUnit) => {
          const [W, H] = [Math.round((w + 2 * margin) * scale), Math.round((h + 2 * margin) * scale)];
          const unit = cssUnit * scale;
          const sheet = await paperTile(paper, color);
          const cut = edge === "cut";
          const c = await withShadow(W, H, (g) => {
            const tear = unit * 0.18;
            const m = margin * scale;
            paperPiece(g, {
              x0: m,
              x1: W - m,
              y0: m,
              y1: H - m,
              seed: s,
              tear: cut ? [0, 0, 0, 0] : [tear * 0.4, tear, tear * 0.4, tear],
              along: [true, false, true, false],
              scale,
              paper: sheet,
              anchored: true,
            });
          }, 0.25, 0.4, unit * 6);
          return toURL(c);
        },
        show: ([url], [w, h]) => show(url, Math.round((w + 2 * margin) * scale) / scale, Math.round((h + 2 * margin) * scale) / scale),
      });
      return { id: `paper-${variant}`, margin, ready: box.ready, resize: box.resize, destroy: () => (box.destroy(), holder.remove()) };
    },
  };
}
