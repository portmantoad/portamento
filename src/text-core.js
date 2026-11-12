// text(): text on the type scale, with strokes behind its lines. <pt-text>
// (text.js), the Svelte action and component and the React component all use
// it. No side effects, so bundles that don't use it leave it out. Docs:
// README.md (Brush strokes behind text) and docs/plans/text.md.
import {
  BUILT_IN_BRUSHES, brushBoxes, brushStrokes, builtInBrush, imageStrokes, loadBrushes, packStrokes, strokeText,
} from "./strokes.js";
import { paperBoxes, paperStrokes, tapeBoxes, tapeStrokes } from "./surfaces.js";
import { BUILT_IN_PACKS, packURL } from "./packs.js";

// The type scale's values, for pages without typography.css loaded.
const SIZES = {
  xs: [0.625, 1], sm: [0.75, 1.25], base: [1, 1.5], lg: [1.25, 1.75], xl: [1.5, 2], "2xl": [2, 2.5],
  "3xl": [2.5, 3], "4xl": [3.25, 3.75], "5xl": [4.25, 4.5], "6xl": [5.5, 5.5], "7xl": [7, 7], "8xl": [9, 9],
};

// The spacing scale's values, likewise, for a box's padding.
const SPACES = {
  xs: 0.5, sm: 0.75, base: 1, lg: 1.25, xl: 1.5, "2xl": 2, "3xl": 2.5, "4xl": 3.25, "5xl": 4, "6xl": 5.5,
  "7xl": 7, "8xl": 8.5, "9xl": 11, "10xl": 14,
};

// The options that change which strokes a set holds (the rest change how
// they're laid on the text).
const LOOK_KEYS = ["images", "pick", "paper", "edge", "color", "brushSize", "scribble", "coverage", "seed"];
// what the lines and the box may each have their own of (lines-color,
// box-paper): unless said, both use the shared one (color, paper)
const OWN_KEYS = ["color", "paper", "edge"];
const own = (kind, key) => kind + key[0].toUpperCase() + key.slice(1);
const SET_KEYS = ["lines", "box", ...LOOK_KEYS, ...["lines", "box"].flatMap((kind) => OWN_KEYS.map((key) => own(kind, key)))];
const LAY_KEYS = ["reveal", "pieces", "stagger", "grid", "padX", "padY", "clipText", "avoid"];

/** Every option `text()` and `<pt-text>` take, as options (attributes are kebab-case). */
export const TEXT_KEYS = ["size", "leading", "pad", ...SET_KEYS, ...LAY_KEYS];

// ----------------------------------------------------------- stroke sets --

// One set of strokes per source and look, for the whole page: painted once,
// and every element using it knows what the one before it used.
const sets = new Map();
const users = new Map(); // set key → Set of { element, strokes() }

// The set for `lines` or `box`: what it is, by its source and look.
function setOf(kind, shared) {
  const o = { ...shared };
  for (const key of OWN_KEYS) o[key] = shared[own(kind, key)] ?? shared[key];
  const key = JSON.stringify([kind, o[kind], ...LOOK_KEYS.map((k) => o[k] ?? null)]);
  if (!sets.has(key)) sets.set(key, makeSet(kind, o));
  return { key, strokes: sets.get(key) };
}

async function makeSet(kind, o) {
  const value = o[kind];
  // no source named: the hand-drawn marker for lines; for a box, the marker
  // drawn in code, since a box is painted to fit
  const source = value === true || value === "" ? (o.images ? "images" : kind === "box" ? "dry-marker" : "marker") : value;
  if (source === "images" || (!source && o.images)) {
    const list = Array.isArray(o.images) ? o.images : String(o.images ?? "").split(/\s+/).filter(Boolean);
    if (!list.length) throw new Error(`portamento: ${kind}="images" needs images="…" (image URLs)`);
    const strokes = await imageStrokes(list);
    // as boxes, their tops and bottoms keep their shape too
    return kind === "box" ? strokes.map((s) => ({ ...s, top: s.left, bottom: s.right })) : strokes;
  }
  // a pack: strokes made ahead of time, as a sprite and a manifest; the
  // built-in ones by name (marker, watercolor, pen: hand-drawn)
  const pack = BUILT_IN_PACKS.includes(source) ? packURL(source)
    : typeof source === "string" && source.startsWith("pack:") ? source.slice(5) : null;
  if (pack) {
    const strokes = await packStrokes(pack, { color: o.color });
    return kind === "box" ? strokes.map((s) => ({ ...s, top: s.left, bottom: s.right })) : strokes;
  }
  // surfaces that aren't brushes: masking tape (cream unless a colour's given)
  if (source === "tape" || source === "paper") {
    const look = { seed: o.seed == null ? 1 : +o.seed, ...(o.color ? { color: o.color } : {}) };
    if (source === "tape") return kind === "box" ? tapeBoxes(look) : tapeStrokes(look);
    // which paper: a blank sheet rendered with patina (white unless said);
    // torn, or cut with scissors
    if (o.paper) look.paper = o.paper;
    if (o.edge) look.edge = o.edge;
    return kind === "box" ? paperBoxes(look) : paperStrokes(look);
  }
  let b;
  if (BUILT_IN_BRUSHES.includes(source)) b = builtInBrush(source);
  else {
    const found = await loadBrushes(source);
    b = o.pick ? found.find((x) => x.name === o.pick) : found[0];
    if (!b) throw new Error(`portamento: no brush${o.pick ? ` "${o.pick}"` : ""} in ${source}`);
  }
  const look = {
    color: o.color ?? "#fff",
    size: o.brushSize == null ? undefined : +o.brushSize,
    scribble: o.scribble ?? undefined,
    coverage: o.coverage == null ? undefined : +o.coverage,
    seed: o.seed == null ? 1 : +o.seed,
  };
  return kind === "box" ? brushBoxes(b, look) : brushStrokes(b, look);
}

// Each element's own box, different from others the same size.
const variants = new Map(); // set key → how many elements have had one
const variantOf = new WeakMap(); // element → its number
function variant(key, element) {
  if (!variantOf.has(element)) {
    const n = variants.get(key) ?? 0;
    variants.set(key, n + 1);
    variantOf.set(element, n);
  }
  return variantOf.get(element);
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
 * to its line-height), with strokes behind its lines (`lines`) and/or a box
 * behind the whole of it (`box`, padded by `pad` from the spacing scale):
 * each a built-in brush, a brush file, or "images" with `images`. Lines add
 * two grid lines of leading unless `leading` says otherwise. Returns
 * `update(options)` and `destroy()`.
 */
export function text(element, options = {}) {
  let o = {};
  let pending = 0;
  const surfaces = []; // { stop, key, user } for the lines and the box
  const set = new Set(); // the inline properties this has set

  const put = (name, value) => {
    element.style.setProperty(name, value);
    set.add(name);
  };
  const clear = () => {
    for (const name of set) element.style.removeProperty(name);
    set.clear();
  };
  const wants = (kind) => isOn(o[kind]) || (kind === "lines" && o.lines == null && o.box == null && o.images);

  const style = () => {
    const leading = o.leading == null || o.leading === "" ? (wants("lines") ? 2 : 0) : parseFloat(o.leading);
    const grid = "var(--pt-grid, 0.25rem)";
    clear();
    if (o.size) {
      const [fs, lh] = SIZES[o.size] ?? [];
      if (!fs) throw new Error(`portamento: no size "${o.size}" (${Object.keys(SIZES).join(", ")})`);
      put("font-size", `var(--font-size--${o.size}, ${fs}rem)`);
      put("line-height", `calc(var(--font-lh--${o.size}, ${lh}rem) + ${leading} * ${grid})`);
    } else if (leading) {
      // no size: the line-height it would have, plus the leading
      const cs = getComputedStyle(element);
      const base = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      put("line-height", `calc(${base}px + ${leading} * ${grid})`);
    }
    // a box's padding, from the spacing scale (1rem unless said)
    const pad = o.pad ?? (wants("box") ? "base" : null);
    if (pad != null && pad !== "none") {
      put("padding", SPACES[pad] != null ? `var(--spacing--${pad}, ${SPACES[pad]}rem)` : `${parseFloat(pad)}em`);
    }
  };

  const unstroke = () => {
    for (const { stop, key, user } of surfaces.splice(0)) {
      stop();
      users.get(key)?.delete(user);
    }
  };

  const restroke = async () => {
    const mine = ++pending;
    unstroke();
    const kinds = ["lines", "box"].filter(wants);
    if (!kinds.length) return;
    const found = kinds.map((kind) => [kind, setOf(kind, o)]);
    const lists = await Promise.all(found.map(([, set]) => set.strokes));
    if (mine !== pending) return;
    const lay = {
      reveal: o.reveal === "none" || o.reveal === "false" ? false : o.reveal ?? "wipe",
      pieces: num(o.pieces),
      grid: o.grid ?? undefined,
    };
    // lines first: the box's layer then goes in under theirs
    found.forEach(([kind, set], i) => {
      let current = null;
      const user = {
        element,
        strokes: () => (current ? current.strokes() : []),
        ready: () => (current ? current.ready : Promise.resolve()),
      };
      if (!users.has(set.key)) users.set(set.key, new Set());
      users.get(set.key).add(user);
      current = kind === "lines"
        ? strokeText(element, {
            ...lay,
            strokes: lists[i],
            stagger: num(o.stagger) ?? 0,
            padX: o.padX == null || o.padX === "auto" ? "auto" : +o.padX,
            padY: o.padY == null || o.padY === "touch" ? "touch" : +o.padY,
            clipText: o.clipText == null ? true : isOn(o.clipText),
            avoid: num(o.avoid),
            before: () => strokesBefore(set.key, element),
          })
        : strokeText(element, {
            ...lay,
            strokes: lists[i],
            box: true,
            variant: variant(set.key, element),
            // with lines too, they see to the text
            clipText: !kinds.includes("lines") && (o.clipText == null ? true : isOn(o.clipText)),
          });
      surfaces.push({ stop: current, key: set.key, user });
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
    if (!real || !surfaces.length) return;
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
      unstroke();
      clear();
    },
  };
}
