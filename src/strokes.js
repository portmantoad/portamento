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
  const texture = grain
    ? mask(grain, 512, (l) => 255 * (1 - depth * (1 - (invertGrain ? 255 - l : l) / 255)))
    : null;
  const settings = {
    size, scribble, coverage, spacing, jitter, scatter, follow, randomTurn, roundness,
    sizeJitter, opacityJitter, taper, endOpacity, grainScale, grainFixed,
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
function paintedStroke(brush, width, height, color, seed, size, scribble, coverage) {
  const s = brush.settings;
  const scribbles = size < 0.6;
  // the tip's visible size: a pen keeps its own; a broad brush fills the line,
  // leaving room to wobble
  const vis = scribbles ? Math.max(2, size * height) : height * 0.74;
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
    shape = scribblePath(width, height, vis, style, across);
  }
  // a pen may go over the line several times; a broad brush rarely needs to
  const passes = !scribbles ? 3 : size < 0.25 ? 5 : 3;
  const run = (film) => paint(brush, width, height, vis, reach, shape, color, seed, coverage, passes, film);
  let url;
  let stamps = 0;
  const films = new Map();
  const finished = () =>
    (url ??= (() => {
      const { out, stamped } = run();
      stamps = stamped;
      return toURL(out);
    })());
  return {
    height,
    left: Math.round(shape.left),
    right: Math.round(shape.right),
    url: finished,
    // the stroke as it's being drawn, `n` frames of it, the last the finished
    // stroke: painted again (the same seed paints the same stroke), with a
    // snapshot every so many stamps
    frames(n = 12) {
      if (!films.has(n)) {
        films.set(n, (async () => {
          const last = await finished();
          const film = { every: stamps / n, next: stamps / n, shots: [] };
          run(film);
          const shots = await Promise.all(film.shots.slice(0, n - 1).map(toURL));
          return [...shots, last];
        })());
      }
      return films.get(n);
    },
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
function scribblePath(width, height, pen, style, across = pen) {
  const top = height * 0.09 + across / 2;
  const bottom = height * 0.91 - across / 2;
  const band = Math.max(1, bottom - top);
  const mid = (top + bottom) / 2;
  const margin = pen / 2 + height * 0.03;
  const line = (from, to, n, at) => {
    const out = [];
    for (let i = 0; i <= n; i++) out.push(at(from + ((to - from) * i) / n, i / n));
    return out;
  };

  if (style === "stacked") {
    const ragged = height * 0.14; // how unevenly the strokes start and end
    const x0 = Math.max(pen * 0.35, height * 0.04);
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
          const wave = { a: pen * (0.04 + rand() * 0.06), f: (b - a) / (height * (3 + rand() * 4)), p: rand() * Math.PI * 2 };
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
    const ragged = height * 0.22; // how unevenly the rows end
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
        const reach = height * (4 + rand() * 5);
        const bursts = Math.max(1, Math.round((x1 - x0) / reach));
        const span = (x1 - x0) / bursts;
        let rightward = rand() < 0.8; // most hands start at the left
        for (let k = 0; k < bursts; k++) {
          const from = x0 + span * k - (k ? span * (0.1 + rand() * 0.15) : 0);
          const to = x0 + span * (k + 1);
          const rows = Math.max(2, Math.round(band / (across * (0.55 + rand() * 0.3))) + 1);
          const gap = band / (rows - 1);
          const downward = rand() < 0.6;
          const slant = (rand() - 0.5) * gap * 1.6;
          const burst = [];
          for (let i = 0; i < rows; i++) {
            // rows unevenly spaced, bowed, drifting enough now and then to cross
            const base = clamp((downward ? top + i * gap : bottom - i * gap) + (rand() - 0.5) * gap * 0.7, top, bottom);
            const bow = (rand() - 0.5) * gap * 1.4;
            const drift = wobble(rand);
            const a = (k ? from : from + rand() * ragged) + (k ? rand() * span * 0.1 : 0);
            const b = (k === bursts - 1 ? to - rand() * ragged : to - rand() * span * 0.1);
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
          tips.push([x + (lean + leaning(x / height / 2) * 0.1) * off, mid + off + drift(x / height) * band * 0.06]);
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
    left: x0 + height * 0.35,
    right: x0 + height * 0.35,
    taper: [pen * 1.5, pen * 2.5],
    strokes(rand) {
      const rows = Math.max(2, Math.round(band / (across * (0.6 + rand() * 0.25))) + 1);
      const gap = band / (rows - 1);
      const marks = [];
      for (let r = 0; r < rows; r++) {
        const base = top + r * gap;
        const drift = wobble(rand);
        let x = x0 + rand() * height * 0.3;
        while (x < x1 - pen) {
          const end = Math.min(x1, x + height * (0.35 + rand() * 1.4));
          const tilt = (rand() - 0.5) * gap * 0.8;
          const dash = line(x, end, Math.max(2, Math.ceil((end - x) / 3)), (dx, t) => [dx, base + tilt * (t - 0.5) + drift(dx / height) * gap * 0.25]);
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
function paint(brush, width, height, vis, reach, shape, color, seed, coverage, passes, film) {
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
  const grainScale = brush.texture && (height * 2.2 * clamp(s.grainScale ?? 1, 0.2, 4)) / brush.texture.width;
  const paper = [rand() * 512, rand() * 512]; // where fixed grain sits

  // how much of the part behind the text is inked: the middle of the stroke,
  // between its ends, sampled every few px
  const core = {
    x: Math.round(Math.min(shape.left, width * 0.3)),
    y: Math.round(height * 0.2),
    w: Math.max(1, Math.round(width - Math.min(shape.left, width * 0.3) - Math.min(shape.right, width * 0.3))),
    h: Math.round(height * 0.6),
  };
  // a snapshot of the stroke so far: what's down, plus the mark under way with
  // its grain, in the stroke's colour
  const snapshot = (box, at) => {
    const shot = canvas(width, height);
    const sg = shot.getContext("2d");
    sg.drawImage(out, 0, 0);
    const part = canvas(box[2], box[3]);
    const pg = part.getContext("2d");
    pg.drawImage(mark, box[0], box[1], box[2], box[3], 0, 0, box[2], box[3]);
    if (grain) {
      const pattern = pg.createPattern(brush.texture, "repeat");
      pattern.setTransform(new DOMMatrix().translate(at[0] - box[0], at[1] - box[1]).scale(grainScale));
      pg.globalCompositeOperation = "destination-in";
      pg.fillStyle = pattern;
      pg.fillRect(0, 0, box[2], box[3]);
    }
    sg.drawImage(part, box[0], box[1]);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = color;
    sg.fillRect(0, 0, width, height);
    return shot;
  };
  let stamped = 0;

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

  for (let pass = 0; pass < passes; pass++) {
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
          const k = size / vis;
          m.globalAlpha = clamp(alpha, 0, 1);
          m.setTransform(1, 0, 0, 1, ax + (bx - ax) * f - Math.sin(direction) * side, ay + (by - ay) * f + Math.cos(direction) * side);
          m.rotate(turn + follow * direction + (rand() - 0.5) * scatter);
          m.scale(k, k * roundness);
          m.drawImage(tip, -d / 2, -d / 2);
          if (film && ++stamped >= film.next) {
            m.setTransform(1, 0, 0, 1, 0, 0);
            film.shots.push(snapshot(box, at));
            film.next += film.every;
          } else if (!film) stamped++;
        }
        walked += length;
      }
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.globalAlpha = 1;

      // the grain, where it fell for this touch of the pen
      if (grain) {
        grain.setTransform(new DOMMatrix().translate(at[0], at[1]).scale(grainScale));
        m.globalCompositeOperation = "destination-in";
        m.fillStyle = grain;
        m.fillRect(...box);
        m.globalCompositeOperation = "source-over";
      }
      g.drawImage(mark, box[0], box[1], box[2], box[3], box[0], box[1], box[2], box[3]);
    }
    if (covered() >= coverage) break;
  }

  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, width, height);
  return { out, stamped };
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
    /* draw: the stroke's own frames, as the pen made it, at the pen's pace */
    :where([data-pt-stroke-reveal="draw"]) > .pt-stroke-layer > .pt-stroke {
      animation-name: var(--pt-stroke-draw, none);
      animation-timing-function: linear;
      animation-range: cover calc(4% + var(--pt-stroke-delay, 0%)) cover calc(36% + var(--pt-stroke-delay, 0%));
    }
  }
}`;

// Each painted stroke's frames as keyframes that step its border image
// through them, made once per stroke and frame count.
const drawings = new WeakMap();
let drawSheet = null;
let drawCount = 0;
function drawKeyframes(stroke, n) {
  let byCount = drawings.get(stroke);
  if (!byCount) drawings.set(stroke, (byCount = new Map()));
  if (!byCount.has(n)) {
    byCount.set(n, stroke.frames(n).then((urls) => {
      if (!drawSheet) {
        const style = document.createElement("style");
        style.id = "pt-strokes-draw";
        document.head.append(style);
        drawSheet = style.sheet;
      }
      const name = `pt-stroke-draw-${++drawCount}`;
      const steps = urls.map((url, i) => `${(((i + 1) / urls.length) * 100).toFixed(2)}% { border-image-source: url("${url}"); }`);
      drawSheet.insertRule(`@keyframes ${name} { 0% { border-image-source: none; } ${steps.join(" ")} }`, drawSheet.cssRules.length);
      return name;
    }));
  }
  return byCount.get(n);
}

/**
 * Puts a stroke behind each line of an element's text, and does it again
 * when the element changes size. Lines keep their stroke while it still
 * fits, and no line gets a stroke used in the `avoid` lines before it
 * unless nothing else comes close. `reveal` brings each line's stroke in as
 * it scrolls into view: "wipe" uncovers it left to right, "fade" fades it in,
 * "draw" draws it as the pen made it (painted strokes; image strokes wipe),
 * in `frames` steps; false shows it as it is. Returns a function that takes
 * the strokes away.
 */
export function strokeText(element, { strokes, padX = 0.45, padY = 0.3, avoid = 3, reveal = "wipe", frames = 12 } = {}) {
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

  // draw: a line's frames are painted when it comes within a screen of view,
  // and only where the reveal will run
  const drawing = reveal === "draw" && CSS.supports("animation-timeline: view()") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drawn = new WeakMap(); // line → the stroke its frames are for
  const near = drawing && new IntersectionObserver((entries) => {
    for (const { target: line, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(line);
      const stroke = drawn.get(line);
      drawKeyframes(stroke, frames).then((name) => {
        if (drawn.get(line) === stroke) line.style.setProperty("--pt-stroke-draw", name);
      });
    }
  }, { rootMargin: "0px 0px 100% 0px" });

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
      if (drawing && drawn.get(line) !== s) {
        drawn.set(line, s);
        if (s.frames) {
          line.style.setProperty("--pt-stroke-draw", "none");
          near.unobserve(line);
          near.observe(line);
        } else line.style.setProperty("--pt-stroke-draw", "pt-stroke-wipe"); // images have no pen to follow
      }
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
    if (near) near.disconnect();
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
