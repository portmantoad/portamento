// Brush strokes behind lines of text, the way Rooster King's poems have them:
// each line on its own stroke, the stroke picked by the line's length, and no
// stroke repeated on neighbouring lines. A stroke is an image drawn as a
// nine-slice (its brushy ends keep their shape and the middle stretches), so
// it fits the line at any size. The strokes are a set of images, or are
// painted from a Procreate brush (.brush or .brushset). Docs: README.md.

// ---------------------------------------------------------------- brushes --

/**
 * Reads the brushes in a Procreate .brush or .brushset (a URL, Blob or
 * ArrayBuffer). Each comes back with its shape, its grain and the settings
 * the painter uses.
 */
export async function loadBrushes(source) {
  const buffer =
    source instanceof ArrayBuffer ? source
    : source instanceof Blob ? await source.arrayBuffer()
    : await (await fetch(source)).arrayBuffer();
  const files = unzip(buffer);
  // one folder per brush; Reset/ is the brush's factory copy, and SubNN/ the
  // second shape of a dual brush, which isn't painted
  const folders = [...files.keys()]
    .filter((name) => (name === "Brush.archive" || name.endsWith("/Brush.archive")) && !/(^|\/)(Reset|__MACOSX|Sub\d+)\//.test(name))
    .map((name) => name.slice(0, -"Brush.archive".length));
  return Promise.all(
    folders.map(async (folder) => {
      const settings = brushSettings(await files.get(folder + "Brush.archive")());
      const image = async (file) => {
        const read = files.get(folder + file);
        return read ? createImageBitmap(new Blob([await read()], { type: "image/png" })) : null;
      };
      const [shape, grain] = await Promise.all([image("Shape.png"), image("Grain.png")]);
      return brush({ name: settings.name?.trim() || folder.replace(/\/$/, ""), tip: shape, grain, ...fromProcreate(settings) });
    }),
  );
}

/**
 * A brush, whatever program it came from: a tip and a grain (greyscale
 * images, white where it paints; no tip is a soft round one) and how it's
 * stamped along the stroke. Every setting is 0 to 1 unless noted:
 *   size          the brush's own thickness, as a share of the line's height.
 *                 From 0.6 up it covers the line in one pass, scaled to fit;
 *                 below that (a pen, a pencil) it scribbles back and forth
 *   spacing       gap between stamps, as a share of the tip's size
 *   jitter        sideways wobble of each stamp
 *   scatter       random turn of each stamp (1 is any angle)
 *   follow        how much stamps turn with the stroke's direction
 *   randomTurn    each stroke starts the tip at a random angle (boolean)
 *   roundness     squash of the tip across the stroke (1 is as drawn)
 *   sizeJitter, opacityJitter   random change per stamp
 *   taper         how thin the ends get
 *   endOpacity    how faint the ends get
 *   grainDepth    how much the grain shows
 *   grainScale    the grain's size (1 is about twice the stroke's height)
 */
export function brush({
  name = "brush", tip = null, grain = null, invertTip = false, invertGrain = false, size = 1,
  spacing = 0.08, jitter = 0, scatter = 0, follow = 0, randomTurn = false, roundness = 1,
  sizeJitter = 0, opacityJitter = 0, taper = 0.4, endOpacity = 0, grainDepth = 0.5, grainScale = 1,
} = {}) {
  const shape = tip ? mask(tip, 256, (l) => (invertTip ? 255 - l : l)) : softRound(256);
  const depth = clamp(grainDepth, 0, 1);
  const texture = grain
    ? mask(grain, 512, (l) => 255 * (1 - depth * (1 - (invertGrain ? 255 - l : l) / 255)))
    : null;
  const settings = {
    size, spacing, jitter, scatter, follow, randomTurn, roundness,
    sizeJitter, opacityJitter, taper, endOpacity, grainScale,
  };
  return { name, settings, tip: shape, ...extent(shape), texture };
}

// Procreate's Brush.archive settings, as brush() takes them. Its own size is
// where the size slider sits between the brush's smallest and largest:
// pens and pencils come out under about 0.3, stamps and big markers over 1.
function fromProcreate(p) {
  const own = (p.minSize ?? 0) + (p.paintSize ?? 1) * ((p.maxSize ?? 1) - (p.minSize ?? 0));
  return {
    invertTip: !!p.shapeInverted,
    invertGrain: !!p.textureInverted,
    size: own < 0.4 ? clamp(own * 1.5, 0.06, 0.5) : 1,
    spacing: p.plotSpacing,
    jitter: p.plotJitter,
    scatter: p.shapeScatter,
    follow: p.shapeRotation,
    randomTurn: !!p.shapeRandomise,
    roundness: p.shapeRoundness,
    sizeJitter: p.dynamicsJitterSize,
    opacityJitter: p.dynamicsJitterOpacity,
    taper: Math.max(p.dynamicsPressureSize ?? 0, p.taperSize ?? 0),
    endOpacity: p.dynamicsPressureOpacity,
    grainDepth: p.grainDepth,
    grainScale: p.textureScale,
  };
}

// ---------------------------------------------------------------- strokes --

/**
 * The strokes a brush paints: `steps` lengths from `shortest` to `longest`
 * (as width ÷ height), `variants` different strokes at each. Each is painted
 * the first time a line needs it. `size` overrides the brush's own.
 */
export function brushStrokes(
  brush,
  { height = 96, color = "#fff", shortest = 1.6, longest = 30, steps = 18, variants = 4, seed = 1, size } = {},
) {
  const strokes = [];
  for (let step = 0; step < steps; step++) {
    const ratio = shortest * (longest / shortest) ** (step / Math.max(1, steps - 1));
    for (let v = 0; v < variants; v++) {
      // variants differ a little in length too, so they spread over the step
      const r = ratio * (1 + (v / Math.max(1, variants - 1) - 0.5) * 0.12);
      const width = Math.round(r * height);
      const n = strokes.length;
      const stroke = paintedStroke(brush, width, height, color, seed * 7919 + n, size ?? brush.settings.size ?? 1);
      strokes.push({ id: n, ...stroke, ratio: width / height });
    }
  }
  return strokes;
}

/**
 * Strokes from images you have, such as Rooster King's: an image URL, or
 * { src, cap } where cap is how much of each end (as a share of the image's
 * height) is brushy and shouldn't stretch.
 */
export async function imageStrokes(images, { cap = 0.12 } = {}) {
  return Promise.all(
    images.map(async (entry, id) => {
      const { src, cap: own } = typeof entry === "string" ? { src: entry } : entry;
      const img = new Image();
      img.src = src;
      await img.decode();
      const h = img.naturalHeight;
      const ends = Math.round((own ?? cap) * h);
      return { id, height: h, ratio: img.naturalWidth / h, left: ends, right: ends, url: () => Promise.resolve(src) };
    }),
  );
}

// A stroke's shape before it's painted: the tip's size, how far it reaches
// along its path, and how much of each end mustn't stretch.
function paintedStroke(brush, width, height, color, seed, size) {
  const s = brush.settings;
  const scribble = size < 0.6;
  // the tip's visible size: a pen keeps its own; a broad brush fills the line,
  // leaving room to wobble
  const vis = scribble ? Math.max(2, size * height) : height * 0.74;
  // how far the tip reaches along its path from its centre: half its width
  // (half its size if stamps turn, or if the path turns, as a scribble's does)
  const turns = s.randomTurn || (s.scatter ?? 0) > 0.15;
  const along = turns ? 1 : scribble ? (1 + brush.wide / brush.extent) / 2 : brush.wide / brush.extent;
  const reach = 0.5 * vis * along;
  const shape = scribble ? scribblePath(width, height, vis) : sweepPath(width, height, reach);
  let url;
  return {
    height,
    left: Math.round(shape.left),
    right: Math.round(shape.right),
    url: () => (url ??= toURL(paint(brush, width, height, vis, reach, shape, color, seed))),
  };
}

// One pass along the line: a slight slope and two slow waves, as a hand
// draws a straight line.
function sweepPath(width, height, reach) {
  const x0 = reach + height * 0.04;
  const x1 = width - reach - height * 0.04;
  return {
    left: reach + height * 0.34,
    right: reach + height * 0.6,
    taper: [height * 0.3, height * 0.56],
    points(rand) {
      const tilt = (rand() - 0.5) * height * 0.08;
      const waves = [0, 1].map((i) => ({
        a: height * (i ? 0.012 : 0.025),
        f: (width / height) * (i ? 0.11 : 0.035) + rand(),
        p: rand() * Math.PI * 2,
      }));
      const points = [];
      const n = Math.max(2, Math.ceil((x1 - x0) / 2));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const y = height / 2 + tilt * (t - 0.5) + waves.reduce((y, w) => y + w.a * Math.sin(w.p + Math.PI * 2 * w.f * t), 0);
        points.push([x0 + (x1 - x0) * t, y]);
      }
      return points;
    },
  };
}

// A pen filling the line in: leaning passes up and down, each about a pen's
// width along from the last, their reach varying a little, as a hand
// scribbles over a word.
function scribblePath(width, height, pen) {
  const lean = 0.3;
  const reach = (height * 0.84 - pen) / 2; // how far a pass goes from the middle
  const pass = pen * 0.95; // how far along each pass starts from the last
  const margin = pen / 2 + lean * reach + height * 0.03;
  const x0 = margin;
  const x1 = width - margin;
  return {
    left: margin + pass * 2,
    right: margin + pass * 2.5,
    taper: [pen * 2, pen * 3],
    points(rand) {
      const passes = Math.max(1, Math.round((x1 - x0) / pass));
      const step = (x1 - x0) / passes;
      // each pass's reach, and the middle's slow drift
      const reaches = Array.from({ length: passes + 2 }, () => reach * (0.78 + 0.22 * rand()));
      const drift = { a: height * 0.02, f: 1 + rand() * 2, p: rand() * Math.PI * 2 };
      const phase = rand() < 0.5 ? 0 : Math.PI;
      const points = [];
      const perPass = Math.max(8, Math.ceil(reach / 1.5));
      for (let i = 0; i <= passes * perPass; i++) {
        const u = i / perPass; // in passes
        const k = Math.floor(u);
        const a = reaches[k] + (reaches[k + 1] - reaches[k]) * (u - k);
        const t = u / passes;
        // a pass is half a wave: up, then the next comes down
        const off = -a * Math.cos(Math.PI * u + phase);
        const mid = height / 2 + drift.a * Math.sin(drift.p + Math.PI * 2 * drift.f * t);
        points.push([x0 + step * u + lean * off, mid + off]);
      }
      return points;
    },
  };
}

function paint(brush, width, height, vis, reach, shape, color, seed) {
  const s = brush.settings;
  const rand = random(seed);
  const out = canvas(width, height);
  const g = out.getContext("2d");

  // the tip at the size it's drawn, once, so each stamp is a plain copy
  const d = Math.ceil(vis / brush.extent);
  const tip = canvas(d, d);
  const tg = tip.getContext("2d");
  tg.imageSmoothingQuality = "high";
  tg.drawImage(brush.tip, 0, 0, d, d);

  const spacing = Math.max(0.75, Math.max(0.03, s.spacing ?? 0.08) * vis);
  // each stamp's opacity, so the stroke builds to the same density whatever
  // the spacing: about (tip's width ÷ spacing) stamps overlap at any point
  const flow = 1 - 0.01 ** Math.min(1, spacing / (2 * reach));
  const taper = clamp(s.taper ?? 0.4, 0.25, 0.7);
  const pressureOpacity = clamp(s.endOpacity ?? 0, 0, 0.8);
  const jitterSize = clamp(s.sizeJitter ?? 0, 0, 1) * 0.5;
  const jitterOpacity = clamp(s.opacityJitter ?? 0, 0, 1) * 0.6;
  const jitter = clamp(s.jitter ?? 0, 0, 1) * vis;
  const scatter = clamp(s.scatter ?? 0, 0, 1) * Math.PI * 2;
  const follow = s.follow ?? 0;
  const roundness = clamp(s.roundness ?? 1, 0.1, 1);
  const turn = s.randomTurn ? rand() * Math.PI * 2 : 0;

  const points = shape.points(rand);
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 2;
  const [taperIn, taperOut] = shape.taper;

  // walk the path, a stamp every `spacing` px
  let walked = 0;
  let next = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.hypot(bx - ax, by - ay);
    if (!length) continue;
    const direction = Math.atan2(by - ay, bx - ax);
    for (; next <= walked + length; next += spacing) {
      const f = (next - walked) / length;
      // pressure: rises as the stroke starts, lifts as it ends
      const p = Math.min(ease(next / taperIn), ease((total - next) / taperOut));
      const size = vis * (1 - taper * (1 - p)) * (1 - jitterSize * rand());
      const alpha = flow * (1 - pressureOpacity * (1 - p)) * (1 - jitterOpacity * rand());
      const side = (rand() - 0.5) * jitter;
      const k = size / vis;
      g.globalAlpha = clamp(alpha, 0, 1);
      g.setTransform(1, 0, 0, 1, ax + (bx - ax) * f - Math.sin(direction) * side, ay + (by - ay) * f + Math.cos(direction) * side);
      g.rotate(turn + follow * direction + (rand() - 0.5) * scatter);
      g.scale(k, k * roundness);
      g.drawImage(tip, -d / 2, -d / 2);
    }
    walked += length;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;

  // the grain, laid over the whole stroke like paper texture
  if (brush.texture) {
    const pattern = g.createPattern(brush.texture, "repeat");
    const scale = (height * 2.2 * clamp(s.grainScale ?? 1, 0.2, 4)) / brush.texture.width;
    pattern.setTransform(new DOMMatrix().translate(rand() * 512, rand() * 512).scale(scale));
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = pattern;
    g.fillRect(0, 0, width, height);
  }
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, width, height);
  return out;
}

// ------------------------------------------------------------------- text --

const STYLE = `
:where(.pt-stroked) { position: relative; isolation: isolate; }
.pt-stroke-layer { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.pt-stroke {
  position: absolute; box-sizing: border-box;
  border: 0 solid transparent; border-image-repeat: stretch;
}
@keyframes pt-stroke-wipe { from { clip-path: inset(0 100% 0 0); } }
@keyframes pt-stroke-fade { from { opacity: 0; translate: -0.6em 0; } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    :where([data-pt-stroke-reveal]) > .pt-stroke-layer > .pt-stroke {
      animation: pt-stroke-wipe ease-out both;
      animation-timeline: view();
      animation-range: cover calc(6% + var(--pt-stroke-delay, 0%)) cover calc(28% + var(--pt-stroke-delay, 0%));
    }
    :where([data-pt-stroke-reveal="fade"]) > .pt-stroke-layer > .pt-stroke { animation-name: pt-stroke-fade; }
  }
}`;

/**
 * Puts a stroke behind each line of an element's text, and does it again
 * when the element changes size. Lines keep their stroke while it still
 * fits, and no line gets a stroke used in the `avoid` lines before it
 * unless nothing else comes close. `reveal` ("wipe", "fade" or false) draws
 * each line's stroke in as it scrolls into view. Returns a function that
 * takes the strokes away.
 */
export function strokeText(element, { strokes, padX = 0.45, padY = 0.3, avoid = 3, reveal = "wipe" } = {}) {
  if (!document.getElementById("pt-strokes-style")) {
    const style = document.createElement("style");
    style.id = "pt-strokes-style";
    style.textContent = STYLE;
    document.head.prepend(style);
  }
  element.classList.add("pt-stroked");
  if (reveal) element.dataset.ptStrokeReveal = reveal;
  const layer = document.createElement("span");
  layer.className = "pt-stroke-layer";
  layer.setAttribute("aria-hidden", "true");
  element.prepend(layer);

  let chosen = [];
  let version = 0;
  let frame = 0;

  const draw = async () => {
    const current = ++version;
    const boxes = lines(element, layer, padX, padY);
    const next = [];
    boxes.forEach((box, i) => {
      const ratio = box.w / box.h;
      const recent = next.slice(Math.max(0, i - avoid));
      const kept = chosen[i];
      next.push(
        kept && !recent.includes(kept) && Math.abs(Math.log(kept.ratio / ratio)) < Math.log(1.25)
          ? kept
          : choose(strokes, ratio, recent),
      );
    });
    const urls = await Promise.all(next.map((s) => s.url()));
    if (current !== version) return;
    chosen = next;
    while (layer.children.length > boxes.length) layer.lastChild.remove();
    while (layer.children.length < boxes.length) {
      const line = document.createElement("span");
      line.className = "pt-stroke";
      line.style.setProperty("--pt-stroke-delay", `${(layer.children.length * 37) % 7}%`);
      layer.append(line);
    }
    boxes.forEach((box, i) => {
      const s = next[i];
      const k = box.h / s.height; // the ends keep their shape: scaled with the height
      const line = layer.children[i];
      line.dataset.stroke = s.id;
      Object.assign(line.style, {
        left: `${box.x}px`,
        top: `${box.y}px`,
        width: `${box.w}px`,
        height: `${box.h}px`,
        borderImageSource: `url("${urls[i]}")`,
        borderImageSlice: `0 ${s.right} 0 ${s.left} fill`,
        borderImageWidth: `0 ${s.right * k}px 0 ${s.left * k}px`,
      });
    });
  };

  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  });
  observer.observe(element);
  document.fonts?.ready.then(() => requestAnimationFrame(draw));

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    version++;
    layer.remove();
    element.classList.remove("pt-stroked");
    delete element.dataset.ptStrokeReveal;
  };
}

// The closest stroke in length, passing over the recent ones: a recent one
// only wins when every other is more than about 1.6 times off.
function choose(strokes, ratio, recent) {
  let best = strokes[0];
  let score = Infinity;
  for (const stroke of strokes) {
    const miss = Math.abs(Math.log(stroke.ratio / ratio)) + (recent.includes(stroke) ? 0.5 : 0);
    if (miss < score) [best, score] = [stroke, miss];
  }
  return best;
}

// The element's lines of text, as boxes in its padding box: every text
// node's line boxes, merged by line, so markup inside the text is fine.
function lines(element, layer, padX, padY) {
  const base = element.getBoundingClientRect();
  const scale = base.width / element.offsetWidth || 1; // under a scale transform
  const em = parseFloat(getComputedStyle(element).fontSize);
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      layer.contains(node) || !node.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const rows = [];
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue;
      const row = rows.find(
        (row) => Math.min(row.bottom, r.bottom) - Math.max(row.top, r.top) > 0.5 * Math.min(row.bottom - row.top, r.height),
      );
      if (row) {
        row.left = Math.min(row.left, r.left);
        row.right = Math.max(row.right, r.right);
        row.top = Math.min(row.top, r.top);
        row.bottom = Math.max(row.bottom, r.bottom);
      } else rows.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
  }
  rows.sort((a, b) => a.top - b.top || a.left - b.left);
  return rows.map((r) => ({
    x: (r.left - base.left) / scale - element.clientLeft - padX * em,
    y: (r.top - base.top) / scale - element.clientTop - padY * em,
    w: (r.right - r.left) / scale + 2 * padX * em,
    h: (r.bottom - r.top) / scale + 2 * padY * em,
  }));
}

// ---------------------------------------------------------------- helpers --

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const toURL = (c) => new Promise((done) => c.toBlob((blob) => done(URL.createObjectURL(blob))));

// mulberry32: the same seed paints the same stroke
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A greyscale image as white paint whose alpha is its lightness (mapped),
// fitted into a size × size square.
function mask(image, size, map) {
  const c = canvas(size, size);
  const g = c.getContext("2d", { willReadFrequently: true });
  const k = size / Math.max(image.width, image.height);
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.drawImage(image, (size - image.width * k) / 2, (size - image.height * k) / 2, image.width * k, image.height * k);
  const data = g.getImageData(0, 0, size, size);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i + 3] = map(p[i]);
    p[i] = p[i + 1] = p[i + 2] = 255;
  }
  g.putImageData(data, 0, 0);
  return c;
}

function softRound(size) {
  const c = canvas(size, size);
  const g = c.getContext("2d");
  const r = size / 2;
  const fade = g.createRadialGradient(r, r, 0, r, r, r);
  fade.addColorStop(0.7, "#fff");
  fade.addColorStop(1, "#fff0");
  g.fillStyle = fade;
  g.fillRect(0, 0, size, size);
  return c;
}

// How much of its square a tip fills: extent is its larger side, so tips
// drawn small in a big square come out the same size as others, and wide is
// its width, the part that runs along the stroke.
function extent(tip) {
  const { width: n } = tip;
  const p = tip.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (p[(y * n + x) * 4 + 3] > 24) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
  if (x1 < x0) return { extent: 1, wide: 1 };
  return { extent: clamp(Math.max(x1 - x0, y1 - y0) / n, 0.05, 1), wide: clamp((x1 - x0) / n, 0.02, 1) };
}

// ------------------------------------------------------------ file formats --

// A zip's files, each read (and inflated) when asked for.
function unzip(buffer) {
  const view = new DataView(buffer);
  let end = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--)
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error("portamento: not a Procreate brush (no zip directory)");
  const files = new Map();
  const text = new TextDecoder();
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0 && view.getUint32(at, true) === 0x02014b50; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = text.decode(new Uint8Array(buffer, at + 46, nameLength));
    files.set(name, async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = new Uint8Array(buffer, start, size);
      if (method === 0) return data;
      if (method !== 8) throw new Error(`portamento: can't read ${name} (zip method ${method})`);
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

// Brush.archive: a binary plist written by NSKeyedArchiver. The settings are
// the root object's numbers, booleans and strings.
function brushSettings(bytes) {
  const archive = readPlist(bytes);
  const objects = archive.$objects;
  const root = objects[archive.$top.root.uid];
  const settings = {};
  for (const [key, raw] of Object.entries(root)) {
    const value = raw && typeof raw === "object" && "uid" in raw ? objects[raw.uid] : raw;
    if (value !== "$null" && (typeof value !== "object" || value === null)) settings[key] = value;
  }
  return settings;
}

function readPlist(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(...bytes.subarray(0, 6)) !== "bplist") throw new Error("portamento: Brush.archive isn't a binary plist");
  const t = bytes.byteLength - 32;
  const offsetSize = bytes[t + 6];
  const refSize = bytes[t + 7];
  const top = Number(view.getBigUint64(t + 16));
  const table = Number(view.getBigUint64(t + 24));
  const uint = (at, size) => {
    let v = 0;
    for (let i = 0; i < size; i++) v = v * 256 + bytes[at + i];
    return v;
  };
  const read = (ref) => {
    const at = uint(table + ref * offsetSize, offsetSize);
    const type = bytes[at] >> 4;
    const info = bytes[at] & 15;
    const sized = () => {
      if (info < 15) return [info, at + 1];
      const size = 1 << (bytes[at + 1] & 15);
      return [uint(at + 2, size), at + 2 + size];
    };
    switch (type) {
      case 0x0: return info === 9 ? true : info === 8 ? false : null;
      case 0x1: return info === 3 ? Number(view.getBigInt64(at + 1)) : uint(at + 1, 1 << info);
      case 0x2: return info === 2 ? view.getFloat32(at + 1) : view.getFloat64(at + 1);
      case 0x3: return view.getFloat64(at + 1);
      case 0x4: { const [n, s] = sized(); return bytes.slice(s, s + n); }
      case 0x5: { const [n, s] = sized(); return String.fromCharCode(...bytes.subarray(s, s + n)); }
      case 0x6: {
        const [n, s] = sized();
        let str = "";
        for (let i = 0; i < n; i++) str += String.fromCharCode(view.getUint16(s + 2 * i));
        return str;
      }
      case 0x8: return { uid: uint(at + 1, info + 1) };
      case 0xa: { const [n, s] = sized(); return Array.from({ length: n }, (_, i) => read(uint(s + i * refSize, refSize))); }
      case 0xd: {
        const [n, s] = sized();
        const dict = {};
        for (let i = 0; i < n; i++) dict[read(uint(s + i * refSize, refSize))] = read(uint(s + (n + i) * refSize, refSize));
        return dict;
      }
      default: return null;
    }
  };
  return read(top);
}
