// text() and surface(): type scale, line strokes, block surfaces, and printed
// ink. <pt-text>, <pt-surface>, and the React/Svelte wrappers all use these.
// No side effects, so bundles that don't use them leave them out. Docs: README.md.
import { emProbe, imageStrokes, packStrokes, strokeText } from "./strokes.js";
import { paperBoxes, paperStrokes, tapeBoxes, tapeStrokes } from "./surfaces.js";
import { BUILT_IN_PACKS, packURL } from "./packs.js";
import { inkFilter } from "./ink.js";

// The type scale's values, for pages without typography.css loaded.
const SIZES = {
  xs: [0.625, 1], sm: [0.75, 1.25], base: [1, 1.5], lg: [1.25, 1.75], xl: [1.5, 2], "2xl": [2, 2.5],
  "3xl": [2.5, 3], "4xl": [3.25, 3.75], "5xl": [4.25, 4.5], "6xl": [5.5, 5.5], "7xl": [7, 7], "8xl": [9, 9],
};

// The spacing scale's values, likewise, for a surface's padding.
const SPACES = {
  xs: 0.5, sm: 0.75, base: 1, lg: 1.25, xl: 1.5, "2xl": 2, "3xl": 2.5, "4xl": 3.25, "5xl": 4, "6xl": 5.5,
  "7xl": 7, "8xl": 8.5, "9xl": 11, "10xl": 14,
};

const LINE_LOOK_KEYS = ["strokes", "images", "edge", "color", "seed"];
const LINE_LAY_KEYS = ["reveal", "stagger", "grid", "overhangX", "overhangY", "clipText", "avoid", "ink"];
/** Every option `text()` and `<pt-text>` take (attributes are kebab-case). */
export const TEXT_KEYS = ["size", "leading", ...LINE_LOOK_KEYS, ...LINE_LAY_KEYS];

const SURFACE_LOOK_KEYS = ["kind", "images", "edge", "color", "seed"];
const SURFACE_LAY_KEYS = ["reveal", "grid", "clipText", "ink"];
/** Every option `surface()` and `<pt-surface>` take (attributes are kebab-case). */
export const SURFACE_KEYS = ["size", "leading", "pad", ...SURFACE_LOOK_KEYS, ...SURFACE_LAY_KEYS];

// ----------------------------------------------------------- stroke sets --

// One set per source and look for the page; ref-counted so unused sets free
// their blob URLs once all elements using them are destroyed.
const sets = new Map(); // key → Promise<strokes>
const users = new Map(); // key → Set of { element, strokes(), ready() }
const pendingDispose = new Map(); // key → timeout id

function setOf(mode, o) {
  const lookKeys = mode === "surface" ? SURFACE_LOOK_KEYS : LINE_LOOK_KEYS;
  const key = JSON.stringify([mode, ...lookKeys.map((k) => o[k] ?? null)]);
  if (pendingDispose.has(key)) {
    clearTimeout(pendingDispose.get(key));
    pendingDispose.delete(key);
  }
  if (!sets.has(key)) sets.set(key, makeSet(mode, o));
  return { key, strokes: sets.get(key) };
}

function releaseSet(key, user) {
  const group = users.get(key);
  if (!group) return;
  group.delete(user);
  if (group.size === 0) {
    users.delete(key);
    // Defer revocation briefly so rapid re-renders/updates reuse the same set.
    const timer = setTimeout(() => {
      pendingDispose.delete(key);
      if (users.get(key)?.size) return;
      const promise = sets.get(key);
      sets.delete(key);
      promise?.then((list) => list?.revoke?.()).catch(() => {});
    }, 2000);
    pendingDispose.set(key, timer);
  }
}

function parsePaperSource(source) {
  if (source === "paper") return "white";
  if (typeof source === "string" && source.startsWith("paper:")) return source.slice(6) || "white";
  return null;
}

async function makeSet(mode, o) {
  const raw = mode === "surface" ? o.kind : o.strokes;
  const source =
    raw === true || raw === "" || (mode === "surface" && raw == null)
      ? (o.images ? "images" : mode === "surface" ? "paper" : "marker")
      : raw;

  if (source === "images" || (!source && o.images)) {
    const list = Array.isArray(o.images) ? o.images : String(o.images ?? "").split(/\s+/).filter(Boolean);
    if (!list.length) throw new Error(`portamento: ${mode === "surface" ? 'kind="images"' : 'strokes="images"'} needs images="…" (image URLs)`);
    const strokes = await imageStrokes(list);
    return mode === "surface" ? strokes.map((s) => ({ ...s, top: s.left, bottom: s.right })) : strokes;
  }

  const pack = BUILT_IN_PACKS.includes(source) ? packURL(source)
    : typeof source === "string" && source.startsWith("pack:") ? source.slice(5) : null;
  if (pack && mode === "surface") {
    console.warn(`portamento: kind="${source}" can't be a surface (a pack is strokes for lines); using kind="paper"`);
    return makeSet(mode, { ...o, kind: "paper" });
  }
  if (pack) return packStrokes(pack, { color: o.color });

  const look = { seed: o.seed == null ? 1 : +o.seed, ...(o.color ? { color: o.color } : {}) };
  if (source === "tape") {
    return mode === "surface" ? tapeBoxes(look) : tapeStrokes(look);
  }
  const paper = parsePaperSource(source);
  if (paper) {
    look.paper = paper;
    if (o.edge) look.edge = o.edge;
    return mode === "surface" ? paperBoxes(look) : paperStrokes(look);
  }

  const allowed = mode === "surface"
    ? "paper, paper:<stock>, tape, images"
    : `${BUILT_IN_PACKS.join(", ")}, pack:…, tape, paper, paper:<stock>, images`;
  throw new Error(`portamento: unknown ${mode === "surface" ? "surface kind" : "strokes"} "${source}" (${allowed})`);
}

// Each element's own surface variant, different from others the same size.
const variants = new Map();
const variantOf = new WeakMap();
function variant(key, element) {
  if (!variantOf.has(element)) {
    const n = variants.get(key) ?? 0;
    variants.set(key, n + 1);
    variantOf.set(element, n);
  }
  return variantOf.get(element);
}

async function strokesBefore(key, element) {
  let prior = null;
  for (const user of users.get(key) ?? []) {
    if (user.element === element) continue;
    if (user.element.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) {
      if (!prior || prior.element.compareDocumentPosition(user.element) & Node.DOCUMENT_POSITION_FOLLOWING) prior = user;
    }
  }
  if (!prior) return [];
  await Promise.race([prior.ready(), new Promise((done) => setTimeout(done, 1000))]);
  return prior.strokes();
}

// ------------------------------------------------------------- shared impl --

const isOn = (v) => v != null && v !== false && v !== "false";
const inkOf = (v) => (!isOn(v) || v === "none" ? 0 : v === true || v === "" || v === "true" ? 1 : Math.max(0, parseFloat(v) || 0));
const num = (v) => (v == null || v === "" ? undefined : +v);

function mountTypographyOrSurface(element, mode, options = {}) {
  let o = {};
  let pending = 0;
  let active = null; // { stop, key, user }
  const set = new Set();

  const put = (name, value) => {
    element.style.setProperty(name, value);
    set.add(name);
  };
  const clear = () => {
    for (const name of set) element.style.removeProperty(name);
    set.clear();
  };

  const wantsEffect = () =>
    mode === "surface"
      ? o.kind !== false && o.kind !== "false" && o.kind !== "none"
      : isOn(o.strokes) || (o.strokes == null && !!o.images);

  const ink = () => inkFilter(parseFloat(getComputedStyle(element).fontSize), inkOf(o.ink));
  let warned = false;

  const style = () => {
    const leading = o.leading == null || o.leading === "" ? (mode === "text" && wantsEffect() ? 2 : 0) : parseFloat(o.leading);
    const grid = "var(--pt-grid, 0.25rem)";
    clear();
    if (o.size) {
      const [fs, lh] = SIZES[o.size] ?? [];
      if (!fs) throw new Error(`portamento: no size "${o.size}" (${Object.keys(SIZES).join(", ")})`);
      put("font-size", `var(--pt-text-${o.size}, ${fs}rem)`);
      put("line-height", `calc(var(--pt-leading-${o.size}, ${lh}rem) + ${leading} * ${grid})`);
    } else if (leading) {
      const cs = getComputedStyle(element);
      const base = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      put("line-height", `calc(${base}px + ${leading} * ${grid})`);
    }
    if (mode === "surface") {
      const pad = o.pad ?? (wantsEffect() ? "base" : null);
      if (pad != null && pad !== "none") {
        put("padding", SPACES[pad] != null ? `var(--pt-space-${pad}, ${SPACES[pad]}rem)` : `${parseFloat(pad)}em`);
      }
    }
    if (inkOf(o.ink) && !wantsEffect()) {
      const cs = getComputedStyle(element);
      if (!warned && (cs.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor))) {
        warned = true;
        console.warn("portamento: ink prints the whole element, background too: put the background on a parent", element);
      }
      put("filter", ink());
    }
  };

  const unstroke = () => {
    if (!active) return;
    const { stop, key, user } = active;
    active = null;
    stop();
    releaseSet(key, user);
  };

  const restroke = async () => {
    const mine = ++pending;
    unstroke();
    if (!wantsEffect()) return;
    const found = setOf(mode, o);
    const list = await found.strokes;
    if (mine !== pending) return;
    const reveal = o.reveal === "none" || o.reveal === "false" ? false : o.reveal ?? "wipe";
    const lay = { reveal, grid: o.grid ?? undefined, ink: inkOf(o.ink) ? ink : undefined };
    let current = null;
    const user = {
      element,
      strokes: () => (current ? current.strokes() : []),
      ready: () => (current ? current.ready : Promise.resolve()),
    };
    if (!users.has(found.key)) users.set(found.key, new Set());
    users.get(found.key).add(user);
    current = mode === "text"
      ? strokeText(element, {
          ...lay,
          strokes: list,
          stagger: num(o.stagger) ?? 0,
          overhangX: o.overhangX == null || o.overhangX === "auto" ? "auto" : +o.overhangX,
          overhangY: o.overhangY == null || o.overhangY === "touch" ? "touch" : +o.overhangY,
          clipText: o.clipText == null ? true : isOn(o.clipText),
          avoid: num(o.avoid),
          before: () => strokesBefore(found.key, element),
        })
      : strokeText(element, {
          ...lay,
          strokes: list,
          box: true,
          variant: variant(found.key, element),
          clipText: o.clipText == null ? true : isOn(o.clipText),
        });
    active = { stop: current, key: found.key, user };
  };

  const watchKeys = mode === "surface" ? [...SURFACE_LOOK_KEYS, ...SURFACE_LAY_KEYS] : [...LINE_LOOK_KEYS, ...LINE_LAY_KEYS];
  let initialized = false;
  const update = (next = {}) => {
    const before = o;
    o = { ...next };
    style();
    const changed = !initialized || watchKeys.some((k) => String(before[k]) !== String(o[k]));
    initialized = true;
    if (changed) restroke().catch((error) => console.error(error));
  };

  const resized = new ResizeObserver(() => {
    if ((!o.size && set.has("line-height")) || set.has("filter")) style();
  });
  resized.observe(element);
  const em = emProbe(element);
  resized.observe(em);

  const ours = (node) => node.nodeType === 1 && (node.classList.contains("pt-stroke-layer") || node.classList.contains("pt-stroke-probe"));
  let frame = 0;
  const edited = new MutationObserver((records) => {
    const real = records.some((r) =>
      !(r.target.closest?.(".pt-stroke-layer") || r.target.parentElement?.closest(".pt-stroke-layer")) &&
      (r.type === "characterData" || [...r.addedNodes, ...r.removedNodes].some((n) => !ours(n))));
    if (!real || !active) return;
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
      em.remove();
      edited.disconnect();
      cancelAnimationFrame(frame);
      unstroke();
      clear();
    },
  };
}

/**
 * Puts an element on the type scale (`size`, with `leading` grid lines added),
 * with optional per-line strokes (`strokes`: a pack, `"tape"`, `"paper"`,
 * `"paper:<stock>"`, `"pack:…"`, or `"images"`) and printed `ink`.
 */
export function text(element, options = {}) {
  return mountTypographyOrSurface(element, "text", options);
}

/**
 * Places a torn/cut paper, masking tape, or image surface behind a block of
 * content (`kind`: `"paper"`, `"paper:<stock>"`, `"tape"`, or `"images"`),
 * with spacing-scale padding (`pad`), optional type scale (`size`, `leading`),
 * and printed `ink`.
 */
export function surface(element, options = {}) {
  return mountTypographyOrSurface(element, "surface", options);
}
