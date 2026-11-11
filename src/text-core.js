// text(): text on the type scale, with strokes behind its lines. <pt-text>
// (text.js), the Svelte action and component and the React component all use
// it. No side effects, so bundles that don't use it leave it out. Docs:
// README.md (Brush strokes behind text) and docs/plans/text.md.
import {
  BUILT_IN_BRUSHES, brushStrokes, builtInBrush, imageStrokes, loadBrushes, strokeText,
} from "./strokes.js";

// The type scale's values, for pages without typography.css loaded.
const SIZES = {
  xs: [0.625, 1], sm: [0.75, 1.25], base: [1, 1.5], lg: [1.25, 1.75], xl: [1.5, 2], "2xl": [2, 2.5],
  "3xl": [2.5, 3], "4xl": [3.25, 3.75], "5xl": [4.25, 4.5], "6xl": [5.5, 5.5], "7xl": [7, 7], "8xl": [9, 9],
};

// The options that change which strokes a set holds (the rest change how
// they're laid on the text).
const SET_KEYS = ["lines", "images", "pick", "color", "brushSize", "scribble", "coverage", "seed"];
const LAY_KEYS = ["reveal", "pieces", "stagger", "grid", "padX", "padY", "clipText", "avoid"];

/** Every option `text()` and `<pt-text>` take, as options (attributes are kebab-case). */
export const TEXT_KEYS = ["size", "leading", ...SET_KEYS, ...LAY_KEYS];

// ----------------------------------------------------------- stroke sets --

// One set of strokes per source and look, for the whole page: painted once,
// and every element using it knows what the one before it used.
const sets = new Map();
const users = new Map(); // set key → Set of { element, strokes() }

function setOf(o) {
  const key = JSON.stringify(SET_KEYS.map((k) => o[k] ?? null));
  if (!sets.has(key)) sets.set(key, makeSet(o));
  return { key, strokes: sets.get(key) };
}

async function makeSet(o) {
  const source = o.lines === true || o.lines === "" ? (o.images ? "images" : "marker") : o.lines;
  if (source === "images" || (!source && o.images)) {
    const list = Array.isArray(o.images) ? o.images : String(o.images ?? "").split(/\s+/).filter(Boolean);
    if (!list.length) throw new Error('portamento: lines="images" needs images="…" (image URLs)');
    return imageStrokes(list);
  }
  let b;
  if (BUILT_IN_BRUSHES.includes(source)) b = builtInBrush(source);
  else {
    const found = await loadBrushes(source);
    b = o.pick ? found.find((x) => x.name === o.pick) : found[0];
    if (!b) throw new Error(`portamento: no brush${o.pick ? ` "${o.pick}"` : ""} in ${source}`);
  }
  return brushStrokes(b, {
    color: o.color ?? "#fff",
    size: o.brushSize == null ? undefined : +o.brushSize,
    scribble: o.scribble ?? undefined,
    coverage: o.coverage == null ? undefined : +o.coverage,
    seed: o.seed == null ? 1 : +o.seed,
  });
}

// The strokes the element before this one (in the page, sharing the set)
// ended on, once it has them (but not waiting more than a second: it may be
// hidden, and never lay out).
async function strokesBefore(key, element) {
  let prior = null;
  for (const user of users.get(key) ?? []) {
    if (user.element === element) continue;
    // before this element in the page, and the latest such
    if (user.element.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) {
      if (!prior || prior.element.compareDocumentPosition(user.element) & Node.DOCUMENT_POSITION_FOLLOWING) prior = user;
    }
  }
  if (!prior) return [];
  await Promise.race([prior.ready(), new Promise((done) => setTimeout(done, 1000))]);
  return prior.strokes();
}

// ------------------------------------------------------------- the text --

const isOn = (v) => v != null && v !== false && v !== "false";
const num = (v) => (v == null || v === "" ? undefined : +v);

/**
 * Puts an element on the type scale (`size`, with `leading` grid lines added
 * to its line-height) and strokes behind its lines (`lines`: a built-in
 * brush, a brush file, or "images" with `images`). Lines add two grid lines
 * of leading unless `leading` says otherwise. Returns `update(options)` and
 * `destroy()`.
 */
export function text(element, options = {}) {
  let o = {};
  let stop = null;
  let setKey = null;
  let user = null;
  let pending = 0;
  const set = new Set(); // the inline properties this has set

  const put = (name, value) => {
    element.style.setProperty(name, value);
    set.add(name);
  };
  const clear = () => {
    for (const name of set) element.style.removeProperty(name);
    set.clear();
  };

  const style = () => {
    const strokes = isOn(o.lines) || (o.lines == null && o.images);
    const leading = o.leading == null || o.leading === "" ? (strokes ? 2 : 0) : parseFloat(o.leading);
    const grid = "var(--pt-grid, 0.25rem)";
    if (o.size) {
      const [fs, lh] = SIZES[o.size] ?? [];
      if (!fs) throw new Error(`portamento: no size "${o.size}" (${Object.keys(SIZES).join(", ")})`);
      put("font-size", `var(--font-size--${o.size}, ${fs}rem)`);
      put("line-height", `calc(var(--font-lh--${o.size}, ${lh}rem) + ${leading} * ${grid})`);
    } else {
      clear();
      // no size: the line-height it would have, plus the leading
      if (leading) {
        const cs = getComputedStyle(element);
        const base = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
        put("line-height", `calc(${base}px + ${leading} * ${grid})`);
      }
    }
  };

  const restroke = async () => {
    const mine = ++pending;
    if (stop) stop();
    stop = null;
    if (user) users.get(setKey)?.delete(user);
    user = null;
    const strokes = isOn(o.lines) || (o.lines == null && o.images);
    if (!strokes) return;
    const set = setOf(o);
    const list = await set.strokes;
    if (mine !== pending) return;
    setKey = set.key;
    let current = null;
    user = {
      element,
      strokes: () => (current ? current.strokes() : []),
      ready: () => (current ? current.ready : Promise.resolve()),
    };
    if (!users.has(setKey)) users.set(setKey, new Set());
    users.get(setKey).add(user);
    current = stop = strokeText(element, {
      strokes: list,
      reveal: o.reveal === "none" || o.reveal === "false" ? false : o.reveal ?? "wipe",
      pieces: num(o.pieces),
      stagger: num(o.stagger) ?? 0,
      grid: o.grid ?? undefined,
      padX: o.padX == null || o.padX === "auto" ? "auto" : +o.padX,
      padY: o.padY == null || o.padY === "touch" ? "touch" : +o.padY,
      clipText: o.clipText == null ? true : isOn(o.clipText),
      avoid: num(o.avoid),
      before: () => strokesBefore(setKey, element),
    });
  };

  const update = (next = {}) => {
    const before = o;
    o = { ...next };
    style();
    // only what changes the strokes, or how they're laid, strokes it again
    const changed = [...SET_KEYS, ...LAY_KEYS].some((k) => String(before[k]) !== String(o[k]));
    if (changed) restroke().catch((error) => console.error(error));
  };

  // without a size, the leading is added to a line-height worked out in px:
  // again when the element changes size, as a fluid rem will
  const resized = new ResizeObserver(() => {
    if (!o.size && set.has("line-height")) style();
  });
  resized.observe(element);

  // the text inside changed (a framework re-rendering it, say): stroke it
  // again, the strokes' own layer and probe aside
  const ours = (node) => node.nodeType === 1 && (node.classList.contains("pt-stroke-layer") || node.classList.contains("pt-stroke-probe"));
  let frame = 0;
  const edited = new MutationObserver((records) => {
    const real = records.some((r) =>
      !(r.target.closest?.(".pt-stroke-layer") || r.target.parentElement?.closest(".pt-stroke-layer")) &&
      (r.type === "characterData" || [...r.addedNodes, ...r.removedNodes].some((n) => !ours(n))));
    if (!real || !stop) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => restroke().catch((error) => console.error(error)));
  });
  edited.observe(element, { childList: true, subtree: true, characterData: true });

  update(options);
  return {
    update,
    destroy() {
      pending++;
      resized.disconnect();
      edited.disconnect();
      cancelAnimationFrame(frame);
      if (stop) stop();
      if (user) users.get(setKey)?.delete(user);
      clear();
    },
  };
}
