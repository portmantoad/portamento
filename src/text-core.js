// text(): text on the type scale, with strokes behind its lines. <pt-text>
// (text.js), the Svelte action and component and the React component all use
// it. No side effects, so bundles that don't use it leave it out. Docs:
// README.md (Strokes behind text) and docs/plans/text.md.
import { imageStrokes, packStrokes, strokeText } from "./strokes.js";
import { paperBoxes, paperStrokes, tapeBoxes, tapeStrokes } from "./surfaces.js";
import { BUILT_IN_PACKS, packURL } from "./packs.js";
import { inkFilter } from "./ink.js";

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
const LOOK_KEYS = ["images", "paper", "edge", "color", "seed"];
const SET_KEYS = ["lines", "box", ...LOOK_KEYS];
const LAY_KEYS = ["reveal", "stagger", "grid", "padX", "padY", "clipText", "avoid", "ink"];

// The WebGL effects (effects.js, loaded only when one is used).
const FX_KEYS = ["effect", "intensity", "effectWhen", "effectRest"];
const FX_NAMES = ["aberration", "fluid", "mosh"];

/** Every option `text()` and `<pt-text>` take, as options (attributes are kebab-case). */
export const TEXT_KEYS = ["size", "leading", "pad", ...SET_KEYS, ...LAY_KEYS, ...FX_KEYS];

// ----------------------------------------------------------- stroke sets --

// One set of strokes per source and look, for the whole page: painted once,
// and every element using it knows what the one before it used.
const sets = new Map();
const users = new Map(); // set key → Set of { element, strokes() }

// The set for `lines` or `box`: what it is, by its source and look.
function setOf(kind, o) {
  const key = JSON.stringify([kind, o[kind], ...LOOK_KEYS.map((k) => o[k] ?? null)]);
  if (!sets.has(key)) sets.set(key, makeSet(kind, o));
  return { key, strokes: sets.get(key) };
}

async function makeSet(kind, o) {
  const value = o[kind];
  // no source named: the hand-drawn marker for lines; for a box, torn paper,
  // painted to fit
  const source = value === true || value === "" ? (o.images ? "images" : kind === "box" ? "paper" : "marker") : value;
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
  if (pack && kind === "box") {
    // a pack's strokes are lines' strokes: stretched over a box, they blur and
    // seam. A box is painted to fit instead
    console.warn(`portamento: box="${source}" can't be a box (a pack is strokes for lines); using box="paper"`);
    return makeSet(kind, { ...o, box: "paper" });
  }
  if (pack) return packStrokes(pack, { color: o.color });
  // masking tape (cream unless a colour's given) and paper, painted to fit
  if (source === "tape" || source === "paper") {
    const look = { seed: o.seed == null ? 1 : +o.seed, ...(o.color ? { color: o.color } : {}) };
    if (source === "tape") return kind === "box" ? tapeBoxes(look) : tapeStrokes(look);
    // which paper: a blank sheet rendered with patina (white unless said);
    // torn, or cut with scissors
    if (o.paper) look.paper = o.paper;
    if (o.edge) look.edge = o.edge;
    return kind === "box" ? paperBoxes(look) : paperStrokes(look);
  }
  const kinds = kind === "box" ? "tape, paper, images" : `${BUILT_IN_PACKS.join(", ")}, pack:…, tape, paper, images`;
  throw new Error(`portamento: no ${kind} "${source}" (${kinds})`);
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
// printed ink's strength: on (1), a number, or off (0)
const inkOf = (v) => (!isOn(v) || v === "none" ? 0 : v === true || v === "" || v === "true" ? 1 : Math.max(0, parseFloat(v) || 0));
const num = (v) => (v == null || v === "" ? undefined : +v);

/**
 * Puts an element on the type scale (`size`, with `leading` grid lines added
 * to its line-height), with strokes behind its lines (`lines`) or a box
 * behind the whole of it (`box`, padded by `pad` from the spacing scale):
 * each a pack (lines), tape, paper, or "images" with `images`. Lines add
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
  // lines or a box, not both: a box wins
  const wants = (kind) =>
    kind === "box" ? isOn(o.box) : !isOn(o.box) && (isOn(o.lines) || (o.lines == null && o.box == null && !!o.images));
  // printed ink, for the text at its size now (a fluid rem changes it)
  const ink = () => inkFilter(parseFloat(getComputedStyle(element).fontSize), inkOf(o.ink));
  let warned = false;
  // the effects asked for, known ones only
  const effects = () => {
    const asked = String(o.effect ?? "").split(/[\s,]+/).filter((k) => k && k !== "none" && k !== "false");
    for (const k of asked) if (!FX_NAMES.includes(k)) console.warn(`portamento: no effect "${k}" (${FX_NAMES.join(", ")})`);
    return asked.filter((k) => FX_NAMES.includes(k));
  };
  let fx = null; // the effect's handle, once its module has loaded
  let fxWanted = 0;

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
    // printed ink: on the element, with nothing behind its text; with lines or
    // a box, on the lines' copies of the text instead, not on the strokes
    if (inkOf(o.ink) && !wants("lines") && !wants("box") && !effects().length) {
      const cs = getComputedStyle(element);
      if (!warned && (cs.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor))) {
        warned = true;
        console.warn("portamento: ink prints the whole element, background too: put the background on a parent", element);
      }
      put("filter", ink());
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
    if (isOn(o.lines) && isOn(o.box)) console.warn("portamento: <pt-text> takes lines or a box, not both; using the box", element);
    const found = kinds.map((kind) => [kind, setOf(kind, o)]);
    const lists = await Promise.all(found.map(([, set]) => set.strokes));
    if (mine !== pending) return;
    let reveal = o.reveal === "none" || o.reveal === "false" ? false : o.reveal ?? "wipe";
    if (reveal === "draw") {
      // it replayed a stroke painted in the page; strokes made ahead of time
      // have no record of how they were made
      console.warn('portamento: reveal="draw" is gone (it drew strokes painted in the page); using "wipe"');
      reveal = "wipe";
    }
    const lay = { reveal, grid: o.grid ?? undefined, ink: inkOf(o.ink) ? ink : undefined };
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
            clipText: o.clipText == null ? true : isOn(o.clipText),
          });
      surfaces.push({ stop: current, key: set.key, user });
    });
  };

  // the WebGL effects: the text drawn on a canvas, printed ink on that
  const refx = () => {
    const kinds = effects();
    const look = {
      kinds,
      intensity: o.intensity == null || o.intensity === "" ? 1 : Math.max(0, +o.intensity || 0),
      when: o.effectWhen ?? undefined,
      rest: o.effectRest ?? undefined,
      filter: inkOf(o.ink) ? ink() : "",
    };
    const mine = ++fxWanted;
    if (!kinds.length) {
      fx?.destroy();
      fx = null;
    } else if (fx) fx.update(look);
    else {
      import("./effects.js").then(({ textEffect }) => {
        if (mine === fxWanted && !fx) fx = textEffect(element, look);
      }).catch((error) => console.error(error));
    }
  };

  const update = (next = {}) => {
    const before = o;
    o = { ...next };
    style();
    // only what changes the strokes, or how they're laid, strokes it again
    const changed = [...SET_KEYS, ...LAY_KEYS].some((k) => String(before[k]) !== String(o[k]));
    if (changed) restroke().catch((error) => console.error(error));
    if ([...FX_KEYS, "ink"].some((k) => String(before[k]) !== String(o[k]))) refx();
  };

  // without a size, the leading is added to a line-height worked out in px:
  // again when the element changes size, as a fluid rem will
  const resized = new ResizeObserver(() => {
    if ((!o.size && set.has("line-height")) || set.has("filter")) style();
  });
  resized.observe(element);

  // the text inside changed (a framework re-rendering it, say): stroke it
  // again, the strokes' own layer and probe aside
  const ours = (node) => node.nodeType === 1 && (node.classList.contains("pt-stroke-layer") || node.classList.contains("pt-stroke-probe") || node.classList.contains("pt-fx-canvas"));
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
      fxWanted++;
      fx?.destroy();
      fx = null;
    },
  };
}
