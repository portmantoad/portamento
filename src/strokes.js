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
 *                 below that it keeps its thickness and fills the line in
 *   scribble      how it fills the line in: "auto" (the default: two or three
 *                 strokes stacked from 0.25 up, "along" below), "stacked",
 *                 "along" (rows back and forth), "zigzag", "loops", "hatch"
 *                 (separate marks across), "dashes" (separate marks along), a
 *                 list of these to pick from, or "mixed"
 *   coverage      how much of the line behind the text to ink (0.92): the
 *                 brush goes over it again until it's covered, up to a limit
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
 *   grainFixed    the grain stays put on the paper, so every mark shows the
 *                 same texture; otherwise it falls anew with each mark
 */
export function brush({
  name = "brush", tip = null, grain = null, invertTip = false, invertGrain = false, size = 1, scribble = "auto", coverage = 0.92,
  spacing = 0.08, jitter = 0, scatter = 0, follow = 0, randomTurn = false, roundness = 1,
  sizeJitter = 0, opacityJitter = 0, taper = 0.4, endOpacity = 0, grainDepth = 0.5, grainScale = 1, grainFixed = false,
} = {}) {
  const shape = tip ? mask(tip, 256, (l) => (invertTip ? 255 - l : l)) : softRound(256);
  const depth = clamp(grainDepth, 0, 1);
  // the grain at its own size (up to 1024px): resampling it to another size
  // breaks its wrap, and it shows a seam where it tiles
  const grainSize = grain ? Math.min(1024, Math.max(grain.width, grain.height)) : 0;
  const texture = grain
    ? mask(grain, grainSize, (l) => 255 * (1 - depth * (1 - (invertGrain ? 255 - l : l) / 255)))
    : null;
  const settings = {
    size, scribble, coverage, spacing, jitter, scatter, follow, randomTurn, roundness,
    sizeJitter, opacityJitter, taper, endOpacity, grainScale, grainFixed,
  };
  return { name, settings, tip: shape, ...extent(shape), texture };
}

// ------------------------------------------------------------ built-ins --

/** The brushes built in: no files, drawn in code. */
export const BUILT_IN_BRUSHES = ["dry-marker", "crayon", "felt-pen"];
const builtIns = new Map();

/**
 * A built-in brush: "dry-marker" (a dry chisel marker, broad enough for one
 * pass), "crayon" (between, so two or three strokes stacked) or "felt-pen" (a felt pen
 * that scribbles).
 */
export function builtInBrush(name) {
  if (!BUILT_IN_BRUSHES.includes(name)) {
    throw new Error(`portamento: no built-in brush "${name}" (${BUILT_IN_BRUSHES.join(", ")})`);
  }
  if (!builtIns.has(name)) {
    const grain = paperGrain();
    builtIns.set(name, {
      "dry-marker": () => brush({
        name: "dry-marker", tip: chiselTip(), grain,
        spacing: 0.03, jitter: 0.02, scatter: 0.015, sizeJitter: 0.08, opacityJitter: 0.25, taper: 0.3,
        grainDepth: 0.35, grainScale: 1.5,
      }),
      crayon: () => brush({
        name: "crayon", grain, size: 0.38,
        spacing: 0.04, jitter: 0.03, sizeJitter: 0.1, opacityJitter: 0.2, taper: 0.35, grainDepth: 0.7, grainScale: 0.6,
      }),
      "felt-pen": () => brush({
        name: "felt-pen", grain, size: 0.1,
        spacing: 0.1, sizeJitter: 0.1, opacityJitter: 0.15, taper: 0.5, grainDepth: 0.25,
      }),
    }[name]());
  }
  return builtIns.get(name);
}

// A chisel tip: a tall column of bristles with gaps, so stamping it sideways
// drags dry streaks along the stroke.
function chiselTip() {
  const c = canvas(256, 256);
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 256);
  const rand = random(11);
  for (let y = 14; y < 242; y += 2) {
    if (rand() < 0.14) continue; // a dry bristle
    const edge = Math.min(y - 14, 242 - y) < 16;
    const v = Math.round(255 * (edge ? 0.35 + rand() * 0.4 : 0.75 + rand() * 0.25));
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(118 + rand() * 6, y, 14 + rand() * 6, 2);
  }
  return c;
}

// Paper: light speckle, the same every time.
function paperGrain() {
  const n = 256;
  const c = canvas(n, n);
  const g = c.getContext("2d");
  const img = g.createImageData(n, n);
  const rand = random(7);
  for (let i = 0; i < n * n; i++) {
    const v = 150 + rand() * 105;
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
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
    grainFixed: p.textureOffsetJitter === false,
  };
}

// ---------------------------------------------------------------- strokes --

/**
 * The strokes a brush paints: `steps` lengths from `shortest` to `longest`
 * (as width ÷ height), `variants` different strokes at each. Each is painted
 * the first time a line needs it. `size`, `scribble` and `coverage`
 * override the brush's own; scribble is a style, a list to pick from, or "mixed".
 */
export function brushStrokes(
  brush,
  { height = 96, color = "#fff", shortest = 1.6, longest = 30, steps = 18, variants = 4, seed = 1, size, scribble, coverage } = {},
) {
  const strokes = [];
  for (let step = 0; step < steps; step++) {
    const ratio = shortest * (longest / shortest) ** (step / Math.max(1, steps - 1));
    for (let v = 0; v < variants; v++) {
      // variants differ a little in length too, so they spread over the step
      const r = ratio * (1 + (v / Math.max(1, variants - 1) - 0.5) * 0.12);
      const width = Math.round(r * height);
      const n = strokes.length;
      const stroke = paintedStroke(
        brush, width, height, color, seed * 7919 + n,
        size ?? brush.settings.size ?? 1, scribble ?? brush.settings.scribble ?? "auto",
        coverage ?? brush.settings.coverage ?? 0.92,
      );
      // the same object, not a copy: its ink is measured onto it once painted
      strokes.push(Object.assign(stroke, { id: n, ratio: width / height }));
    }
  }
  return strokes;
}

/**
 * Boxes a brush paints to fit: `fit(width, height, unit, variant)` gives a
 * stroke for a box that size (in CSS px; `unit` is the line height), painted
 * the first time it's asked for and kept for boxes within a few px of it.
 * A broad brush fills a box with marker strokes stacked down it; a pen
 * scribbles it in. `variant` paints a different box of the same size.
 */
export function brushBoxes(brush, { color = "#fff", size, scribble, coverage, seed = 1, scale = 1 } = {}) {
  const cache = new Map();
  return {
    box: true,
    fit(width, height, unit, variant = 0) {
      const W = Math.max(16, Math.round((width * scale) / 8) * 8);
      const H = Math.max(16, Math.round((height * scale) / 8) * 8);
      const u = Math.max(4, Math.round(unit * scale));
      const key = `${W}x${H}/${u}/${variant}`;
      if (!cache.has(key)) {
        const stroke = paintedStroke(
          brush, W, H, color, seed * 7919 + variant * 131 + 17,
          size ?? brush.settings.size ?? 1, scribble ?? brush.settings.scribble ?? "auto",
          coverage ?? brush.settings.coverage ?? 0.92, u,
        );
        // painted to fit, a box only stretches a little between repaints, so
        // its ends are small: a line's would add up to more than the box
        const ends = Math.round(Math.min(H * 0.2, W * 0.2, u * 0.6));
        cache.set(key, Object.assign(stroke, { id: `box-${variant}`, top: ends, bottom: ends, left: ends, right: ends, ratio: W / H }));
      }
      return cache.get(key);
    },
  };
}

/**
 * A pack: a set of strokes made ahead of time (scanned, painted by hand,
 * rendered elsewhere), as one sprite with a manifest. `url` is the pack's
 * folder (with a pack.json in it) or the manifest itself:
 *
 *   { "name": "…", "sprite": "strokes.png", "height": 100,
 *     "widths": [143, 177, …], "cap": 0.4 }
 *
 * The strokes are the sprite's rows, `height` px each, each as wide as its
 * entry in `widths`; `cap` is how much of each end, as a share of the
 * height, is brushy and shouldn't stretch. (Or "files": [{ "src", "width"
 * }] for one image each.) With `color`, each stroke is used as a shape and
 * filled with it, so one pack can be any colour.
 */
export async function packStrokes(url, { color } = {}) {
  const at = new URL(url.endsWith(".json") ? url : url.replace(/\/?$/, "/pack.json"), location.href);
  const pack = await (await fetch(at)).json();
  const load = async (src) => {
    const img = new Image();
    img.src = new URL(src, at).href;
    await img.decode();
    return img;
  };
  const h = pack.height;
  const pieces = pack.files
    ? await Promise.all(pack.files.map(async (f) => ({ img: await load(f.src), x: 0, y: 0, w: f.width })))
    : await load(pack.sprite).then((sprite) => pack.widths.map((w, i) => ({ img: sprite, x: 0, y: i * h, w })));
  const ends = Math.round((pack.cap ?? 0.12) * h);
  return Promise.all(
    pieces.map(async ({ img, x, y, w }, id) => {
      const c = canvas(w, h);
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, x, y, w, h, 0, 0, w, h);
      if (color) {
        g.globalCompositeOperation = "source-in";
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
      }
      const url = await toURL(c);
      return { id, height: h, ratio: w / h, left: ends, right: ends, ink: inkOf(c), url: () => Promise.resolve(url) };
    }),
  );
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
      const c = canvas(img.naturalWidth, h);
      c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0);
      return { id, height: h, ratio: img.naturalWidth / h, left: ends, right: ends, ink: inkOf(c), url: () => Promise.resolve(src) };
    }),
  );
}

// A stroke's shape before it's painted: the tip's size, how far it reaches
// along its path, and how much of each end mustn't stretch.
function paintedStroke(brush, width, height, color, seed, size, scribble, coverage, unit = height) {
  const s = brush.settings;
  // a box (many lines tall): a broad brush fills it as a line's worth of
  // marker, stacked down it, and fewer passes, since a box is a lot of ink
  const box = height > unit * 1.5;
  if (box && size >= 0.6) size = 0.74;
  const scribbles = size < 0.6;
  // the tip's visible size: a pen keeps its own; a broad brush fills the line,
  // leaving room to wobble
  const vis = scribbles ? Math.max(2, size * unit) : height * 0.74;
  // how far the tip reaches along its path from its centre: half its width
  // (half its size if stamps turn, or if the path turns, as a scribble's does)
  const turns = s.randomTurn || (s.scatter ?? 0) > 0.15;
  const along = turns ? 1 : scribbles ? (1 + brush.wide / brush.extent) / 2 : brush.wide / brush.extent;
  const reach = 0.5 * vis * along;
  let shape;
  if (!scribbles) shape = sweepPath(width, height, reach);
  else {
    // auto: a pen scribbles; a brush between a pen and a marker takes two or
    // three strokes, stacked
    const styles = [scribble].flat().flatMap((style) =>
      style === "mixed" ? SCRIBBLES : style === "auto" ? [size < 0.25 ? "along" : "stacked"] : [style],
    );
    const style = styles[Math.floor(random(seed + 101)() * styles.length)];
    if (!SCRIBBLES.includes(style)) throw new Error(`portamento: no "${style}" scribble (auto, mixed, ${SCRIBBLES.join(", ")})`);
    // how thick a line the tip draws as it moves along: a flat chisel draws a
    // thinner line than its size
    const across = turns ? vis : vis * (brush.tall / brush.extent);
    shape = scribblePath(width, height, vis, style, across, unit);
  }
  // a pen may go over the line several times; a broad brush rarely needs to
  const passes = box ? 2 : !scribbles ? 3 : size < 0.25 ? 5 : 3;
  const run = (film) => paint(brush, width, height, vis, reach, shape, color, seed, coverage, passes, film, unit);
  let url;
  let stamps = 0;
  let passesUsed = passes;
  const films = new Map();
  const finished = () =>
    (url ??= (() => {
      const done = run();
      stamps = done.stamped;
      passesUsed = done.passes;
      // a box's edge is where its marks begin; a line's, where it reads as ink
      stroke.ink = inkOf(done.out, box ? 0.12 : 0.2);
      return toURL(done.out);
    })());
  const stroke = {
    height,
    unit,
    left: Math.round(shape.left),
    right: Math.round(shape.right),
    // where the ink is, until it's painted: a guess from the path
    ink: { left: shape.left * 0.45, right: width - shape.right * 0.45, top: height * 0.1, bottom: height * 0.9 },
    url: finished,
    // the stroke cut into about `n` pieces as the pen made it, in order, each
    // with where it sits in the image, which way the pen went in it, and when
    // it's drawn (0 to 1), paced by how much ink it adds: going back over ink
    // that's already down takes little time
    film(n = 24) {
      if (!films.has(n)) {
        films.set(n, (async () => {
          await finished();
          const { pieces } = run({ pieces: n, stamps, passes: passesUsed });
          const mean = pieces.reduce((sum, p) => sum + p.added, 0) / Math.max(1, pieces.length);
          const weights = pieces.map((p) => Math.max(p.added, mean * 0.12));
          const all = weights.reduce((a, b) => a + b, 0) || 1;
          let t = 0;
          return Promise.all(pieces.map(async (p, i) => {
            const start = t;
            const end = (t += weights[i] / all);
            return { url: await toURL(p.canvas), box: p.box, from: p.from, to: p.to, start, end };
          }));
        })());
      }
      return films.get(n);
    },
  };
  return stroke;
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
    strokes(rand) {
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
      return [points];
    },
  };
}

const SCRIBBLES = ["along", "stacked", "zigzag", "loops", "hatch", "dashes"];

// A pen filling the line in. Each style is how a hand moves doing it, with
// its unevenness: passes that end short or overshoot, rows that drift, gaps.
//   along   rows back and forth along the line, joined by tight turns
//   zigzag  leaning passes up and down, across the line
//   loops   cursive loops running along it
//   hatch   separate marks across it, each a flick of the pen
//   dashes  separate short marks along it, in staggered rows
function scribblePath(width, height, pen, style, across = pen, unit = height) {
  // unit: the height of a line of text, in image px; a box is many lines tall
  const top = unit * 0.09 + across / 2;
  const bottom = height - unit * 0.09 - across / 2;
  const band = Math.max(1, bottom - top);
  const mid = (top + bottom) / 2;
  const margin = pen / 2 + unit * 0.03;
  const line = (from, to, n, at) => {
    const out = [];
    for (let i = 0; i <= n; i++) out.push(at(from + ((to - from) * i) / n, i / n));
    return out;
  };

  if (style === "stacked") {
    const ragged = unit * 0.14; // how unevenly the strokes start and end
    const x0 = Math.max(pen * 0.35, unit * 0.04);
    const x1 = width - x0;
    return {
      left: x0 + ragged + pen * 1.3,
      right: x0 + ragged + pen * 1.8,
      taper: [pen * 1.2, pen * 1.8],
      strokes(rand) {
        // enough strokes, overlapping a little, to cover the line top to bottom
        const count = Math.max(2, Math.round(band / (across * (0.65 + rand() * 0.15))) + 1);
        const downward = rand() < 0.75; // most hands work down the line
        const marks = [];
        for (let i = 0; i < count; i++) {
          const k = downward ? i : count - 1 - i;
          const centre = top + (band * k) / (count - 1) + (rand() - 0.5) * across * 0.25;
          const a = x0 + rand() * ragged;
          const b = x1 - rand() * ragged * (rand() < 0.15 ? 2 : 1); // one now and then stops short
          const tilt = (rand() - 0.5) * pen * 0.5;
          const wave = { a: pen * (0.04 + rand() * 0.06), f: (b - a) / (unit * (3 + rand() * 4)), p: rand() * Math.PI * 2 };
          const mark = line(a, b, Math.max(2, Math.ceil((b - a) / 2)), (x, t) => [
            x,
            centre + tilt * (t - 0.5) + wave.a * Math.sin(wave.p + Math.PI * 2 * wave.f * t),
          ]);
          marks.push(rand() < 0.88 ? mark : mark.reverse());
        }
        return marks;
      },
    };
  }

  if (style === "along") {
    const ragged = unit * 0.22; // how unevenly the rows end
    const x0 = margin + pen * 1.1; // room for the turns, which bulge outward
    const x1 = width - x0;
    return {
      left: x0 + ragged + pen,
      right: x0 + ragged + pen,
      taper: [pen * 3, pen * 4],
      strokes(rand) {
        // a hand covers a long line in bursts, each as far as the wrist
        // reaches, overlapping the last; it lifts between some of them
        const marks = [];
        let path = [];
        const reach = unit * (4 + rand() * 5);
        const bursts = Math.max(1, Math.round((x1 - x0) / reach));
        const span = (x1 - x0) / bursts;
        let rightward = rand() < 0.8; // most hands start at the left
        // the hand keeps about the same rhythm from burst to burst, so one
        // stretch isn't packed and the next gappy
        const spacing = across * (0.55 + rand() * 0.15);
        for (let k = 0; k < bursts; k++) {
          const from = x0 + span * k - (k ? span * (0.1 + rand() * 0.15) : 0);
          const to = x0 + span * (k + 1);
          const rows = Math.max(2, Math.round(band / (spacing * (0.95 + rand() * 0.1))) + 1);
          const gap = band / (rows - 1);
          const downward = rand() < 0.6;
          const slant = (rand() - 0.5) * gap * 1.6;
          // rows in a burst bow together, as a wrist swinging the same arc does
          const swing = (rand() - 0.5) * gap * 1.4;
          const burst = [];
          for (let i = 0; i < rows; i++) {
            // rows unevenly spaced, bowed, drifting enough now and then to cross
            const base = clamp((downward ? top + i * gap : bottom - i * gap) + (rand() - 0.5) * gap * 0.5, top, bottom);
            const bow = swing * (0.6 + rand() * 0.8);
            const drift = wobble(rand);
            // where one burst hands over to the next, each row ends and starts
            // somewhere different, so the joins don't line up into a seam
            const a = k ? from - rand() * span * 0.15 : from + rand() * ragged;
            const b = k === bursts - 1 ? to - rand() * ragged : to + (rand() - 0.3) * span * 0.3;
            const [start, end] = rightward ? [a, b] : [b, a];
            const row = line(start, end, Math.max(2, Math.ceil(Math.abs(end - start) / 3)), (x) => {
              const u = (x - from) / (to - from);
              const y = base + slant * (u - 0.5) + bow * Math.sin(Math.PI * clamp(u, 0, 1)) + drift(u * 4) * gap * 0.35;
              return [x, clamp(y, top - pen * 0.3, bottom + pen * 0.3)];
            });
            if (burst.length) {
              // the turn bulges out past both rows' ends, sometimes overshooting
              const [px, py] = burst.at(-1);
              const [qx, qy] = row[0];
              const out = (rightward ? -1 : 1) * gap * (0.2 + rand() * (rand() < 0.15 ? 1.2 : 0.5));
              curve(burst, [px, py], [px + out, py], [qx + out, qy], [qx, qy], 10);
            }
            burst.push(...row);
            rightward = !rightward;
          }
          if (path.length && rand() < 0.5) {
            // carried on without lifting: a quick swoop to where this burst starts
            const [px, py] = path.at(-1);
            const [qx, qy] = burst[0];
            curve(path, [px, py], [px + (qx - px) * 0.3, py + (qy - py) * 0.8], [qx - (qx - px) * 0.3, qy], [qx, qy], 12);
            path.push(...burst.slice(1));
          } else {
            if (path.length) marks.push(path);
            path = burst;
          }
        }
        marks.push(path);
        return marks;
      },
    };
  }

  if (style === "zigzag") {
    const maxLean = 0.45;
    const x0 = margin + maxLean * band * 0.5;
    const x1 = width - x0;
    return {
      left: x0 + pen * 2,
      right: x0 + pen * 2.5,
      taper: [pen * 2, pen * 3],
      strokes(rand) {
        const lean = 0.1 + rand() * (maxLean - 0.2);
        const drift = wobble(rand);
        const leaning = wobble(rand);
        const tips = [];
        let up = rand() < 0.5;
        for (let x = x0; x <= x1; x += pen * (0.5 + rand() * 0.4)) {
          // most passes reach nearly across; now and then one falls short
          const reach = (band / 2) * (rand() < 0.1 ? 0.45 + rand() * 0.3 : 0.8 + rand() * 0.2);
          const off = up ? -reach : reach;
          tips.push([x + (lean + leaning(x / unit / 2) * 0.1) * off, mid + off + drift(x / unit) * band * 0.06]);
          up = !up;
        }
        // straight-ish passes, each bowed a little, meeting at sharp tips
        const path = [tips[0]];
        for (let i = 1; i < tips.length; i++) {
          const [ax, ay] = tips[i - 1];
          const [bx, by] = tips[i];
          const bow = (rand() - 0.5) * pen * 0.8;
          const n = Math.max(3, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
          for (let j = 1; j <= n; j++) {
            const t = j / n;
            const b = Math.sin(Math.PI * t) * bow;
            path.push([ax + (bx - ax) * t + b, ay + (by - ay) * t]);
          }
        }
        return [path];
      },
    };
  }

  if (style === "loops") {
    const maxRx = band * 0.38;
    const x0 = margin + maxRx;
    const x1 = width - x0;
    return {
      left: x0 + maxRx * 2,
      right: x0 + maxRx * 2,
      taper: [pen * 3, pen * 4],
      strokes(rand) {
        const ry = band / 2;
        const rx = band * (0.22 + rand() * 0.16);
        const advance = rx * (0.45 + rand() * 0.4); // how far along each loop moves on
        const loops = Math.max(1, (x1 - x0) / advance);
        const side = rand() < 0.5 ? 1 : -1; // loops at the top, or the bottom
        const [tall, wide, wander, pace] = [wobble(rand), wobble(rand), wobble(rand), wobble(rand)];
        const italic = rand() * 0.35; // loops slant as handwriting does
        const path = [];
        const n = Math.ceil(loops * 48);
        for (let i = 0; i <= n; i++) {
          const u = (i / n) * loops;
          const a = Math.PI * 2 * u;
          const y = mid + wander(u * 0.5) * band * 0.06 - side * ry * (0.68 + 0.32 * (tall(u * 1.3) * 0.5 + 0.5)) * Math.cos(a);
          const x = x0 + advance * (u + pace(u * 0.8) * 0.45) - side * rx * (0.75 + 0.25 * wide(u * 1.1)) * Math.sin(a) + italic * (mid - y);
          path.push([clamp(x, margin, width - margin), y]);
        }
        return [path];
      },
    };
  }

  if (style === "hatch") {
    const maxLean = 0.5;
    const x0 = margin + maxLean * band * 0.5;
    const x1 = width - x0;
    return {
      left: x0 + pen * 2,
      right: x0 + pen * 2,
      taper: [pen * 1.2, pen * 2.2],
      strokes(rand) {
        const lean = 0.15 + rand() * (maxLean - 0.15);
        const down = rand() < 0.7; // the pen pulls each mark toward itself
        const marks = [];
        for (let x = x0; x <= x1; x += pen * (0.6 + rand() * 0.6)) {
          const starts = top + rand() * band * 0.18;
          const ends = bottom - rand() * band * 0.18;
          const hook = (rand() - 0.3) * pen * 1.2; // the flick as it lifts
          const mark = line(0, 1, 12, (t) => {
            const y = starts + (ends - starts) * t;
            const off = y - mid;
            return [x + lean * off + hook * Math.max(0, t - 0.75) * 4, y];
          });
          marks.push(down ? mark : mark.reverse());
          // now and then a second, shorter mark goes back over the last
          if (rand() < 0.15) {
            const again = mark.slice(Math.floor(rand() * 4), 9 + Math.floor(rand() * 4)).map(([mx, my]) => [mx + pen * 0.4, my]);
            marks.push(again);
          }
        }
        return marks;
      },
    };
  }

  // dashes
  const x0 = margin;
  const x1 = width - margin;
  return {
    left: x0 + unit * 0.35,
    right: x0 + unit * 0.35,
    taper: [pen * 1.5, pen * 2.5],
    strokes(rand) {
      const rows = Math.max(2, Math.round(band / (across * (0.6 + rand() * 0.25))) + 1);
      const gap = band / (rows - 1);
      const marks = [];
      for (let r = 0; r < rows; r++) {
        const base = top + r * gap;
        const drift = wobble(rand);
        let x = x0 + rand() * unit * 0.3;
        while (x < x1 - pen) {
          const end = Math.min(x1, x + unit * (0.35 + rand() * 1.4));
          const tilt = (rand() - 0.5) * gap * 0.8;
          const dash = line(x, end, Math.max(2, Math.ceil((end - x) / 3)), (dx, t) => [dx, base + tilt * (t - 0.5) + drift(dx / unit) * gap * 0.25]);
          marks.push(rand() < 0.85 ? dash : dash.reverse());
          x = end + pen * (0.2 + rand() * 1.2);
        }
      }
      // the order a hand would make them: along the line, row by row loosely
      return marks.sort((a, b) => Math.min(a[0][0], a.at(-1)[0]) - Math.min(b[0][0], b.at(-1)[0]));
    },
  };
}

// A slow, uneven wave in [-1, 1], for a hand's drift.
function wobble(rand) {
  const waves = [1, 2.7, 6.3].map((f, i) => ({ f: f * (0.6 + rand() * 0.8), p: rand() * Math.PI * 2, a: [0.6, 0.3, 0.1][i] }));
  return (t) => waves.reduce((v, w) => v + w.a * Math.sin(w.p + w.f * t), 0);
}

// A cubic Bézier from a to d, added to path (without a, already in it).
function curve(path, a, b, c, d, n) {
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const m = 1 - t;
    path.push([0, 1].map((k) => m * m * m * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t * t * t * d[k]));
  }
}

// Paints a stroke as a hand would: pass after pass over the line until the
// part behind the text is covered (to `coverage`), each mark its own touch of
// the pen with the grain wherever it fell that time (unless the grain is
// fixed to the paper), so overlapping marks fill each other's gaps.
//
// With `film`, it paints the same stroke again (the same seed paints the same
// stroke, in the same number of passes) cut into pieces as the pen goes:
// every so many stamps, and wherever the pen turns back after a long run, so
// each piece is the pen moving one way. Each piece is cropped to where it
// inked, with where the pen started and ended in it and how much ink it added
// to what was already down.
function paint(brush, width, height, vis, reach, shape, color, seed, coverage, passes, film, unit = height) {
  const s = brush.settings;
  const rand = random(seed);
  const out = canvas(width, height);
  const g = out.getContext("2d", { willReadFrequently: true });
  const mark = canvas(width, height); // one touch of the pen at a time
  // kept in memory, as `out` is, so copying each mark across is cheap
  const m = mark.getContext("2d", { willReadFrequently: true });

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
  const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 2;

  const grain = brush.texture && m.createPattern(brush.texture, "repeat");
  // the grain's size goes by the line's height, so a box's is the same as a line's
  const grainScale = brush.texture && (unit * 2.2 * clamp(s.grainScale ?? 1, 0.2, 4)) / brush.texture.width;
  const paper = [rand() * 512, rand() * 512]; // where fixed grain sits

  // the mark so far, with its grain, onto a canvas
  const lay = (onto, box, at) => {
    if (grain) {
      grain.setTransform(new DOMMatrix().translate(at[0], at[1]).scale(grainScale));
      m.globalCompositeOperation = "destination-in";
      m.fillStyle = grain;
      m.fillRect(...box);
      m.globalCompositeOperation = "source-over";
    }
    onto.drawImage(mark, box[0], box[1], box[2], box[3], box[0], box[1], box[2], box[3]);
  };

  // how much of the part behind the text is inked: the middle of the stroke,
  // between its ends, sampled every few px
  const core = {
    x: Math.round(Math.min(shape.left, width * 0.3)),
    y: Math.round(height * 0.2),
    w: Math.max(1, Math.round(width - Math.min(shape.left, width * 0.3) - Math.min(shape.right, width * 0.3))),
    h: Math.round(height * 0.6),
  };
  const covered = () => {
    const px = g.getImageData(core.x, core.y, core.w, core.h).data;
    let inked = 0;
    let all = 0;
    for (let i = 3; i < px.length; i += 12) {
      all++;
      if (px[i] > 96) inked++; // inked enough to read text over
    }
    return inked / all;
  };

  // pieces, when filming: the pen's ink since the last cut, on `work`
  const pieces = [];
  const work = film && canvas(width, height);
  const wg = film && work.getContext("2d", { willReadFrequently: true });
  const inkOf = (box) => {
    const px = g.getImageData(...box).data;
    let ink = 0;
    for (let i = 3; i < px.length; i += 8) ink += px[i];
    return ink;
  };
  let piece = null; // { x0, y0, x1, y1, from, to, stamps }
  const cut = () => {
    if (!piece || !piece.stamps) return (piece = null);
    const pad = d * 0.6 + jitter;
    const box = [Math.max(0, Math.floor(piece.x0 - pad)), Math.max(0, Math.floor(piece.y0 - pad))];
    box.push(Math.max(1, Math.min(width, Math.ceil(piece.x1 + pad)) - box[0]), Math.max(1, Math.min(height, Math.ceil(piece.y1 + pad)) - box[1]));
    const crop = canvas(box[2], box[3]);
    const cg = crop.getContext("2d");
    cg.drawImage(work, ...box, 0, 0, box[2], box[3]);
    const before = inkOf(box);
    g.drawImage(crop, box[0], box[1]);
    const added = Math.max(0, inkOf(box) - before);
    cg.globalCompositeOperation = "source-in";
    cg.fillStyle = color;
    cg.fillRect(0, 0, box[2], box[3]);
    pieces.push({ canvas: crop, box, from: piece.from, to: piece.to, added });
    wg.clearRect(0, 0, width, height);
    piece = null;
  };
  const every = film ? film.stamps / film.pieces : Infinity;
  let stamped = 0;
  let nextCut = every;
  let run = null; // the pen's current run one way along x: { sign, start }

  let pass = 0;
  for (; pass < (film ? film.passes : passes); pass++) {
    for (const points of shape.strokes(rand)) {
      let total = 0;
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i];
        if (i) total += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      // the mark's box, with room for the tip
      const pad = d * 0.75 + jitter;
      const box = [Math.max(0, Math.floor(x0 - pad)), Math.max(0, Math.floor(y0 - pad))];
      box.push(Math.min(width, Math.ceil(x1 + pad)) - box[0], Math.min(height, Math.ceil(y1 + pad)) - box[1]);
      if (box[2] <= 0 || box[3] <= 0) continue;
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalCompositeOperation = "source-over";
      m.clearRect(...box);
      // where the grain falls for this touch of the pen
      const at = s.grainFixed ? paper : [rand() * 512, rand() * 512];

      const taperIn = Math.min(shape.taper[0], total * 0.35);
      const taperOut = Math.min(shape.taper[1], total * 0.4);
      const press = wobble(rand); // a hand presses a little harder and softer as it goes
      const pressLength = vis * 12;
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
          // pressure: rises as the mark starts, lifts as it ends, and wavers
          const p = Math.min(ease(next / taperIn), ease((total - next) / taperOut)) * (0.88 + 0.12 * press(next / pressLength));
          const size = vis * (1 - taper * (1 - p)) * (1 - jitterSize * rand());
          const alpha = flow * (1 - pressureOpacity * (1 - p)) * (1 - jitterOpacity * rand());
          const side = (rand() - 0.5) * jitter;
          const x = ax + (bx - ax) * f - Math.sin(direction) * side;
          const y = ay + (by - ay) * f + Math.cos(direction) * side;

          if (film) {
            // a cut: every so many stamps, or where the pen turns back after a long run
            const sign = Math.sign(bx - ax);
            let turned = false;
            if (sign) {
              if (!run || run.sign !== sign) {
                turned = !!run && Math.abs(x - run.start) > height * 0.6;
                run = { sign, start: x, end: x };
              }
            }
            if (piece && (stamped >= nextCut || turned)) {
              m.setTransform(1, 0, 0, 1, 0, 0);
              m.globalAlpha = 1;
              lay(wg, box, at);
              m.clearRect(...box);
              cut();
              if (stamped >= nextCut) nextCut += every;
            }
            piece ??= { x0: x, y0: y, x1: x, y1: y, from: [x, y], to: [x, y], stamps: 0 };
            piece.x0 = Math.min(piece.x0, x); piece.x1 = Math.max(piece.x1, x);
            piece.y0 = Math.min(piece.y0, y); piece.y1 = Math.max(piece.y1, y);
            piece.to = [x, y];
            piece.stamps++;
          }
          stamped++;

          const k = size / vis;
          m.globalAlpha = clamp(alpha, 0, 1);
          m.setTransform(1, 0, 0, 1, x, y);
          m.rotate(turn + follow * direction + (rand() - 0.5) * scatter);
          m.scale(k, k * roundness);
          m.drawImage(tip, -d / 2, -d / 2);
        }
        walked += length;
      }
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalAlpha = 1;

      // the grain, where it fell for this touch of the pen
      if (film) lay(wg, box, at);
      else lay(g, box, at);
    }
    if (!film && covered() >= coverage) {
      pass++;
      break;
    }
  }
  if (film) {
    cut();
    return { pieces };
  }

  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, width, height);
  return { out, stamped, passes: pass };
}

// ------------------------------------------------------------------- text --

const STYLE = `
:where(.pt-stroked) { position: relative; isolation: isolate; }
.pt-stroke-layer { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.pt-stroke {
  position: absolute; box-sizing: border-box;
  border: 0 solid transparent; border-image-repeat: stretch;
}
.pt-stroke-piece { position: absolute; background: no-repeat 0 0 / 100% 100%; }
.pt-stroke-text { position: absolute; left: 0; right: 0; overflow: clip; }
.pt-stroke-copy { position: absolute; margin: 0; padding: 0; -webkit-text-fill-color: currentcolor; }
/* both ends given: clip-path can't blend into none, it would flip halfway */
/* the element's own text hidden while each line shows a copy of it, cut to
   the line: to uncover it with the ink, or to indent it (stagger) */
:where(.pt-stroked--clip) { -webkit-text-fill-color: transparent; text-decoration-color: transparent; }
@keyframes pt-stroke-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes pt-stroke-fade { from { opacity: 0; translate: -0.6em 0; } }
@keyframes pt-stroke-show { from { opacity: 0; } }
@keyframes pt-stroke-piece { from { clip-path: inset(var(--pt-stroke-from)); } to { clip-path: inset(0); } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    :where([data-pt-stroke-reveal]) > .pt-stroke-layer > .pt-stroke {
      view-timeline: --pt-stroke-line;
      animation: ease-out both;
      animation-timeline: --pt-stroke-line;
      animation-range: var(--pt-stroke-range);
    }
    :where([data-pt-stroke-reveal="wipe"]) > .pt-stroke-layer > .pt-stroke { animation-name: pt-stroke-wipe; }
    :where([data-pt-stroke-reveal="fade"]) > .pt-stroke-layer > .pt-stroke { animation-name: pt-stroke-fade; }
    /* draw: once a line's pieces are ready its own image steps aside, and
       each piece is uncovered the way the pen went, in turn */
    .pt-stroke--pieces { border-image-source: none !important; }
    .pt-stroke-piece {
      animation: pt-stroke-piece linear both;
      animation-timeline: --pt-stroke-line;
    }
    /* each line's copy of the text, uncovered as the ink arrives */
    .pt-stroke-text {
      animation: linear both;
      animation-timeline: --pt-stroke-line;
      animation-range: var(--pt-stroke-range);
    }
    /* keeping pace with the stroke's own wipe or fade */
    :where([data-pt-stroke-reveal="wipe"], [data-pt-stroke-reveal="fade"]) .pt-stroke-text { animation-timing-function: ease-out; }
  }
}`;

let sheet = null;
let named = 0;
function addKeyframes(body) {
  if (!sheet) {
    const style = document.createElement("style");
    style.id = "pt-strokes-keyframes";
    document.head.append(style);
    sheet = style.sheet;
  }
  const name = `pt-stroke-k${++named}`;
  sheet.insertRule(`@keyframes ${name} { ${body} }`, sheet.cssRules.length);
  return name;
}

// A painted stroke's film, with keyframes for its text: the text is uncovered
// as far along the line as the ink has reached, piece by piece.
const films = new WeakMap();
function filmOf(stroke, n) {
  let byCount = films.get(stroke);
  if (!byCount) films.set(stroke, (byCount = new Map()));
  if (!byCount.has(n)) {
    byCount.set(n, stroke.film(n).then((pieces) => {
      // the text is uncovered as far as the ink has reached, across and down
      const W = stroke.ratio * stroke.height;
      const H = stroke.height;
      const pct = (v, of) => clamp((v / of) * 100, 0, 100);
      const inset = (x0, y0, x1, y1) =>
        `clip-path: inset(${pct(y0, H).toFixed(2)}% ${(100 - pct(x1, W)).toFixed(2)}% ${(100 - pct(y1, H)).toFixed(2)}% ${pct(x0, W).toFixed(2)}%);`;
      let [x0, y0] = pieces[0].from;
      let [x1, y1] = [x0, y0];
      // a line is uncovered from top to bottom at once; a box, as the ink goes down
      const tall = H > (stroke.unit ?? H) * 1.5;
      const steps = [`0% { ${tall ? inset(x0, y0, x1, y1) : inset(x0, 0, x1, H)} }`];
      for (const p of pieces) {
        x0 = Math.min(x0, p.box[0]);
        x1 = Math.max(x1, p.box[0] + p.box[2]);
        y0 = Math.min(y0, p.box[1]);
        y1 = Math.max(y1, p.box[1] + p.box[3]);
        steps.push(`${(p.end * 100).toFixed(2)}% { ${tall ? inset(x0, y0, x1, y1) : inset(x0, 0, x1, H)} }`);
      }
      return { pieces, text: addKeyframes(steps.join(" ")) };
    }));
  }
  return byCount.get(n);
}

/**
 * Puts a stroke behind each line of an element's text, and does it again
 * when the element changes size. Lines keep their stroke while it still
 * fits, and no line gets a stroke used in the `avoid` lines before it
 * unless nothing else comes close. Strokes are placed by their ink: with
 * `padY: "touch"` each line's ink fills its line-height, so lines' strokes
 * touch (or a number of em above and below the text), and `padX: "auto"`
 * leaves as much room beside the text as above it (or a number of em).
 * `stagger` (em) indents lines by a step or two, now and then, text and
 * stroke together, as Rooster King's poems were set (with clipText only).
 * `grid` (a CSS length, or px; by default the element's --pt-grid, which
 * portamento/typography.css sets to 0.25rem) snaps all of it to a baseline
 * grid: the room beside the text and the indents are whole grid steps, each
 * stroke's ink starts and ends on a gridline (counted from the element's
 * content edge), and touching strokes meet exactly at their line boxes.
 *
 * `reveal` brings each line's stroke in as it scrolls into view: "wipe"
 * uncovers it left to right, "fade" fades it in, "draw" draws it as the pen
 * made it (painted strokes; image strokes wipe), cut into about `pieces`
 * pieces; false shows it as it is. With `clipText` (the default) the text is
 * only seen where the ink has arrived. `before` (a function) gives the
 * strokes the lines just before this element used (or a promise of them),
 * so a page sharing one set doesn't repeat across elements either. Returns a function that takes the
 * strokes away; its `strokes()` gives the strokes each line has now, and its
 * `ready` resolves once they first have them.
 *
 * With `box`, one surface covers the whole element (its padding box) instead
 * of one per line: `strokes` is then either a set of images, picked by
 * proportion, or a box maker like brushBoxes(), painted to fit (`variant`
 * paints a different one at the same size).
 */
export function strokeText(
  element,
  { strokes, padX = "auto", padY = "touch", stagger = 0, grid, avoid = 3, reveal = "wipe", pieces = 24, clipText = true, before, box: asBox = false, variant = 0 } = {},
) {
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

  // the reveal runs only with scroll timelines and motion; only then is the
  // text clipped, and a line's pieces painted (when it's within a screen of view)
  const running = !!reveal && CSS.supports("animation-timeline: view()") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const display = getComputedStyle(element).display;
  // the lines carry copies of the text when the ink uncovers it, or when
  // they're indented (stagger), which needs no motion
  const clipping = (running || stagger > 0) && clipText && !(display.startsWith("inline") && display !== "inline-block");
  const drawing = running && reveal === "draw";

  let chosen = [];
  let version = 0;
  let frame = 0;
  let laidOut;
  const ready = new Promise((done) => (laidOut = done));
  const state = new WeakMap(); // line → { stroke, box, film }

  // a line's place, and where its pieces and text copy sit in it
  const place = (line) => {
    const { stroke: s, box, film } = state.get(line);
    const k = box.h / s.height;
    const W = s.ratio * s.height;
    const middle = W - s.left - s.right;
    const stretch = box.w - (s.left + s.right) * k;
    const mapX = (x) =>
      middle <= 0 || stretch <= 0 ? (x / W) * box.w
      : x <= s.left ? x * k
      : x >= W - s.right ? box.w - (W - x) * k
      : s.left * k + ((x - s.left) * stretch) / middle;
    if (film) {
      film.pieces.forEach((p, i) => {
        const left = mapX(p.box[0]);
        Object.assign(line.children[i].style, {
          left: `${left}px`,
          top: `${p.box[1] * k}px`,
          width: `${mapX(p.box[0] + p.box[2]) - left}px`,
          height: `${p.box[3] * k}px`,
        });
      });
    }
    const copy = line.querySelector(".pt-stroke-copy");
    if (copy) {
      // the copy shows through a window just its own line tall, so the lines
      // above and below (shifted, if indented) don't show
      // (a box, sized in %, may have moved with its element since it was
      // laid: measured from where it is now, its window the whole element)
      const [x, y] = asBox ? [line.offsetLeft, line.offsetTop] : [box.x, box.y];
      const band = asBox ? [-1, element.clientHeight + 1] : state.get(line).band;
      Object.assign(copy.parentNode.style, { top: `${band[0] - y}px`, height: `${band[1] - band[0]}px` });
      const cs = getComputedStyle(element);
      Object.assign(copy.style, {
        left: `${parseFloat(cs.paddingLeft) - (x - state.get(line).indent)}px`,
        top: `${parseFloat(cs.paddingTop) - band[0]}px`,
        width: `${element.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px`,
      });
    }
  };

  // a line's pieces, once painted: each uncovered from where the pen started
  // in it, the way the pen went, over its share of the line's range
  const attach = (line, stroke) =>
    filmOf(stroke, pieces).then((film) => {
      const st = state.get(line);
      if (!st || st.stroke !== stroke) return;
      line.querySelectorAll(".pt-stroke-piece").forEach((p) => p.remove());
      const [a, b] = st.range;
      const text = line.querySelector(".pt-stroke-text");
      for (const p of film.pieces) {
        const el = document.createElement("span");
        el.className = "pt-stroke-piece";
        const dx = p.to[0] - p.from[0];
        const dy = p.to[1] - p.from[1];
        const fx = clamp((p.from[0] - p.box[0]) / p.box[2], 0, 1);
        const fy = clamp((p.from[1] - p.box[1]) / p.box[3], 0, 1);
        const from = Math.abs(dx) >= Math.abs(dy) * 0.5
          ? `0 ${((1 - fx) * 100).toFixed(1)}% 0 ${(fx * 100).toFixed(1)}%`
          : `${(fy * 100).toFixed(1)}% 0 ${((1 - fy) * 100).toFixed(1)}% 0`;
        el.style.setProperty("--pt-stroke-from", from);
        el.style.backgroundImage = `url("${p.url}")`;
        el.style.animationRange = `cover ${(a + (b - a) * p.start).toFixed(2)}% cover ${(a + (b - a) * p.end).toFixed(2)}%`;
        line.insertBefore(el, text);
      }
      st.film = film;
      if (text) text.style.animationName = film.text;
      line.classList.add("pt-stroke--pieces");
      place(line);
    });

  const near = drawing && new IntersectionObserver((entries) => {
    for (const { target: line, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(line);
      attach(line, state.get(line).stroke);
    }
  }, { rootMargin: "0px 0px 100% 0px" });

  // the text, copied into a line and cut to it
  const copyText = () => {
    const wrap = document.createElement("span");
    wrap.className = "pt-stroke-text";
    const copy = document.createElement("div");
    copy.className = "pt-stroke-copy";
    for (const node of element.childNodes) if (node !== layer) copy.append(node.cloneNode(true));
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    wrap.append(copy);
    return wrap;
  };

  // a box is painted only once it comes within a screen of view: boxes are
  // big, and each is painted for its own element
  let nearView = Promise.resolve();
  let watching = null;
  if (asBox) {
    nearView = new Promise((done) => {
      watching = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          watching.disconnect();
          done();
        }
      }, { rootMargin: "100% 0px 100% 0px" });
      watching.observe(element);
    });
  }

  const draw = async () => {
    const current = ++version;
    await nearView;
    if (current !== version) return;
    const cs = getComputedStyle(element);
    const em = parseFloat(cs.fontSize);
    const lineHeight = cs.lineHeight === "normal" ? em * 1.2 : parseFloat(cs.lineHeight);
    const contentLeft = parseFloat(cs.paddingLeft);
    const contentRight = element.clientWidth - parseFloat(cs.paddingRight);
    // the baseline grid, if there is one: lengths round to it, and edges land
    // on its lines, counted from the content edge
    const g = gridSize(element, grid);
    const snap = (v) => (g ? Math.round(v / g) * g : v);
    const lineBefore = (x) => (g ? contentLeft + Math.floor((x - contentLeft) / g + 1e-6) * g : x);
    const lineAfter = (x) => (g ? contentLeft + Math.ceil((x - contentLeft) / g - 1e-6) * g : x);
    // where each line's ink should be: as tall as the line-height (touching
    // the next; on a grid, exactly the line box) or padY above and below; as
    // much room beside as above
    const targets = asBox
      ? [{ row: { left: 0, right: element.clientWidth, top: 0, bottom: element.clientHeight }, band: [0, element.clientHeight],
          x: 0, y: 0, w: element.clientWidth, h: element.clientHeight }]
      : lines(element, layer).map((row) => {
      const middle = (row.top + row.bottom) / 2;
      const reach = g ? 0.5 : 0.53;
      const [top, bottom] = padY === "touch"
        ? [middle - lineHeight * reach, middle + lineHeight * reach]
        : [row.top - snap(padY * em), row.bottom + snap(padY * em)];
      // the room above the capitals, roughly: the text's own height is about 0.7em
      const room = padX === "auto" ? Math.max(em * 0.2, (bottom - top - em * 0.7) / 2) : padX * em;
      const side = g ? Math.max(g, snap(room)) : room;
      const [x0, x1] = [lineBefore(row.left - side), lineAfter(row.right + side)];
      const band = [middle - lineHeight / 2, middle + lineHeight / 2];
      return { row, band, x: x0, y: top, w: x1 - x0, h: bottom - top };
    });
    // a box maker paints one to fit (between repaints the last one stretches)
    if (asBox && strokes.fit) {
      const [t] = targets;
      const s = t.w > 0 && t.h > 0 ? strokes.fit(t.w, t.h, lineHeight, variant) : null;
      chosen = [];
      await layOut(current, targets, s ? [s] : []);
      return;
    }
    const next = [];
    // what the element before ended on (it may still be laying out: wait)
    const prior = before ? await before() : [];
    if (current !== version) return;
    targets.forEach((t, i) => {
      const recent = [...prior, ...next].slice(-avoid);
      const kept = chosen[i];
      next.push(kept && !recent.includes(kept) && miss(kept, t) < Math.log(1.25) ? kept : choose(strokes, t, recent));
    });
    await layOut(current, targets, next);
  };

  // the strokes, once painted, on their lines (or box)
  const layOut = async (current, targets, next) => {
    const cs = getComputedStyle(element);
    const em = parseFloat(cs.fontSize);
    const contentRight = element.clientWidth - parseFloat(cs.paddingRight);
    const g = gridSize(element, grid);
    const snap = (v) => (g ? Math.round(v / g) * g : v);
    const urls = await Promise.all(next.map((s) => s.url()));
    if (current !== version) return;
    chosen = next;
    while (layer.children.length > targets.length) layer.lastChild.remove();
    while (layer.children.length < targets.length) {
      const line = document.createElement("span");
      line.className = "pt-stroke";
      if (clipping) line.append(copyText());
      layer.append(line);
    }
    targets.forEach((t, i) => {
      const s = next[i];
      const { ink } = s;
      const W = s.ratio * s.height;
      // scaled so the ink is as tall as the target, and placed so it lands on it
      const k = t.h / (ink.bottom - ink.top);
      // an indent now and then, never past the element's edge nor more than a
      // fifth of its width, so narrow columns aren't eaten up
      const r = random(1009 + i)();
      const steps = !clipping || !stagger || !i ? 0 : r < 0.45 ? 0 : r < 0.8 ? 1 : r < 0.95 ? 2 : 3;
      const step = g ? Math.max(g, snap(stagger * em)) : stagger * em;
      const most = Math.min(contentRight - t.row.right, element.clientWidth * 0.2);
      const indent = Math.max(0, g ? Math.floor(Math.min(steps * step, most) / g + 1e-6) * g : Math.min(steps * step, most));
      const box = {
        x: t.x - ink.left * k + indent,
        y: t.y - ink.top * k,
        w: t.w + (ink.left + W - ink.right) * k,
        h: s.height * k,
      };
      const line = layer.children[i];
      const delay = (i * 37) % 7;
      const range = asBox ? (reveal === "draw" ? [2, 32] : [2, 22]) : reveal === "draw" ? [4 + delay, 40 + delay] : [6 + delay, 28 + delay];
      line.style.setProperty("--pt-stroke-range", `cover ${range[0]}% cover ${range[1]}%`);
      line.dataset.stroke = s.id;
      // where its ink is in the line: top, bottom, left, right
      line.dataset.ink = [t.y - box.y, t.y + t.h - box.y, ink.left * k, box.w - (W - ink.right) * k].map((v) => +v.toFixed(2)).join(" ");
      const before = state.get(line);
      if (!before || before.stroke !== s) {
        state.set(line, { stroke: s, box, range, indent, band: t.band, film: null });
        line.classList.remove("pt-stroke--pieces");
        line.querySelectorAll(".pt-stroke-piece").forEach((p) => p.remove());
        const text = line.querySelector(".pt-stroke-text");
        if (text) text.style.animationName = reveal === "fade" ? "pt-stroke-show" : reveal === "draw" && s.film ? "none" : "pt-stroke-wipe";
        if (drawing && s.film) {
          line.style.animationName = "none"; // the pieces do the drawing
          near.unobserve(line);
          near.observe(line);
        } else if (drawing) line.style.animationName = "pt-stroke-wipe"; // images have no pen to follow
      } else Object.assign(before, { box, range, indent, band: t.band });
      // a box in percentages of the element, so it stretches with it at
      // once (and is painted again to fit when the resize settles)
      const [W0, H0] = [element.clientWidth || 1, element.clientHeight || 1];
      const at = (v, of) => (asBox ? `${(v / of) * 100}%` : `${v}px`);
      Object.assign(line.style, {
        left: at(box.x, W0),
        top: at(box.y, H0),
        width: at(box.w, W0),
        height: at(box.h, H0),
        borderImageSource: `url("${urls[i]}")`,
        borderImageSlice: `${s.top ?? 0} ${s.right} ${s.bottom ?? 0} ${s.left} fill`,
        borderImageWidth: `${(s.top ?? 0) * k}px ${s.right * k}px ${(s.bottom ?? 0) * k}px ${s.left * k}px`,
      });
      place(line);
    });
    // the copies are in place: now the element's own text can step aside
    if (clipping) element.classList.add("pt-stroked--clip");
    laidOut();
  };

  // lines follow at once; a box stretches as it is, and is painted again to
  // fit once the resizing has stopped
  let settle = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    if (asBox && chosen !== null && layer.children.length) {
      // the text moves at once (its padding may be what changed); the box
      // follows when it's painted again
      for (const line of layer.children) if (state.has(line)) place(line);
      settle = setTimeout(() => (frame = requestAnimationFrame(draw)), 250);
    } else frame = requestAnimationFrame(draw);
  });
  observer.observe(element);
  document.fonts?.ready.then(() => requestAnimationFrame(draw));

  const stop = () => {
    observer.disconnect();
    if (near) near.disconnect();
    if (watching) watching.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    version++;
    layer.remove();
    element.classList.remove("pt-stroked", "pt-stroked--clip");
    delete element.dataset.ptStrokeReveal;
  };
  stop.strokes = () => chosen;
  stop.ready = ready; // resolves once the lines first have their strokes
  return stop;
}

// The baseline grid in px: `grid` if given (px, or a CSS length), else the
// element's --pt-grid; 0 for none.
function gridSize(element, grid) {
  const value = grid ?? getComputedStyle(element).getPropertyValue("--pt-grid").trim();
  if (typeof value === "number") return Math.max(0, value);
  if (!value || value === "none") return 0;
  const probe = document.createElement("span");
  probe.className = "pt-stroke-probe";
  probe.style.cssText = `position: absolute; visibility: hidden; width: ${value}`;
  element.append(probe);
  const px = parseFloat(getComputedStyle(probe).width);
  probe.remove();
  return px > 0 ? px : 0;
}

// How far a stroke is from fitting a line: the image width its ink would need
// to cover the target at the target's height, against the width it has.
function miss(stroke, target) {
  const { ink } = stroke;
  const W = stroke.ratio * stroke.height;
  const k = target.h / (ink.bottom - ink.top);
  const needs = target.w / k + ink.left + (W - ink.right);
  return Math.abs(Math.log(W / needs));
}

// The closest stroke in length, passing over the recent ones: a recent one
// only wins when every other is more than about 1.6 times off.
function choose(strokes, target, recent) {
  let best = strokes[0];
  let score = Infinity;
  for (const stroke of strokes) {
    const off = miss(stroke, target) + (recent.includes(stroke) ? 0.5 : 0);
    if (off < score) [best, score] = [stroke, off];
  }
  return best;
}

// The element's lines of text, as rows in its padding box: every text
// node's line boxes, merged by line, so markup inside the text is fine.
function lines(element, layer) {
  const base = element.getBoundingClientRect();
  const scale = base.width / element.offsetWidth || 1; // under a scale transform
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
  const x = (v) => (v - base.left) / scale - element.clientLeft;
  const y = (v) => (v - base.top) / scale - element.clientTop;
  return rows.map((r) => ({ left: x(r.left), right: x(r.right), top: y(r.top), bottom: y(r.bottom) }));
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
// its width, the part that runs along the stroke, and tall its height, the
// thickness of the line it draws.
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
  if (x1 < x0) return { extent: 1, wide: 1, tall: 1 };
  return {
    extent: clamp(Math.max(x1 - x0, y1 - y0) / n, 0.05, 1),
    wide: clamp((x1 - x0) / n, 0.02, 1),
    tall: clamp((y1 - y0) / n, 0.02, 1),
  };
}

// Where a stroke's ink is, in px of its image: the first and last columns
// (across the middle rows) and rows (across the middle columns) at least
// `level` inked (a fifth, so a ragged edge counts where it starts to read).
function inkOf(c, level = 0.2) {
  const { width: W, height: H } = c;
  const px = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const inked = (x, y) => px[(y * W + x) * 4 + 3] > 96;
  const [y0, y1] = [Math.floor(H * 0.3), Math.ceil(H * 0.7)];
  const [x0, x1] = [Math.floor(W * 0.3), Math.ceil(W * 0.7)];
  const col = (x) => { let n = 0; for (let y = y0; y < y1; y++) n += inked(x, y); return n / (y1 - y0); };
  const row = (y) => { let n = 0; for (let x = x0; x < x1; x += 2) n += inked(x, y); return n / ((x1 - x0) / 2); };
  let left = 0, right = W, top = 0, bottom = H;
  while (left < W - 1 && col(left) < level) left++;
  while (right > left + 1 && col(right - 1) < level) right--;
  while (top < H - 1 && row(top) < level) top++;
  while (bottom > top + 1 && row(bottom - 1) < level) bottom--;
  return { left, right, top, bottom };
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
