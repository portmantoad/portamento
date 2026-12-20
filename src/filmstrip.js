// Filmstrips: a short animation from one image — either a vertical strip or a
// 2D sprite grid (`columns`), played like film or scrubbed by scroll
// (filmstrip.css plays them). <pt-filmstrip>, Svelte, and React all use this.
import { toVars } from "./props.js";

/** The options a filmstrip takes (attributes are kebab-case). */
export const FILMSTRIP_KEYS = [
  "src", "frames", "columns", "fps", "ratio", "fit", "focusX", "focusY",
  "scrub", "loops", "still", "scrubRange", "scrubTimeline", "shuffle", "jitter",
];
// the ones that map directly to custom properties
const VAR_KEYS = ["frames", "columns", "fps", "ratio", "focusX", "focusY", "loops", "still", "scrubRange", "scrubTimeline"];

// one observer for every filmstrip: paused while off the screen
let seen = null;
const watch = (node) => {
  seen ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.toggleAttribute("data-pt-paused", !isIntersecting);
  }, { rootMargin: "10% 0px" });
  seen.observe(node);
};

// each image's size, read once
const sizes = new Map();
const sizeOf = (url) => {
  if (!sizes.has(url)) {
    sizes.set(url, new Promise((done) => {
      const img = new Image();
      img.onload = () => done([img.naturalWidth, img.naturalHeight]);
      img.onerror = () => done(null);
      img.src = url;
    }));
  }
  return sizes.get(url);
};

const isOn = (v) => v != null && v !== false && v !== "false";

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let sheet = null;
const ensureSheet = () => {
  if (!sheet) {
    const style = document.createElement("style");
    style.id = "pt-filmstrip-keyframes";
    document.head.append(style);
    sheet = style.sheet;
  }
  return sheet;
};

function framePos(f, cols, rows) {
  const x = cols > 1 ? ((f % cols) / (cols - 1)) * 100 : 0;
  const y = rows > 1 ? (Math.floor(f / cols) / (rows - 1)) * 100 : 0;
  return [x, y];
}

function posCss(f, cols, rows) {
  const [x, y] = framePos(f, cols, rows);
  return cols > 1 ? `background-position: ${x}% ${y}%` : `background-position-y: ${y}%`;
}

// Cached keyframe rule for a sequence of frame indices (used for shuffle and
// for 2D grids whose last row is partially filled).
const sequences = new Map();
function sequenceRule(name, order, cols, rows) {
  if (!sequences.has(name)) {
    const pct = (i) => ((i / order.length) * 100).toFixed(4);
    const steps =
      order.map((f, i) => `${pct(i)}% { ${posCss(f, cols, rows)}; }`).join(" ") +
      ` 100% { ${posCss(order.at(-1), cols, rows)}; }`;
    const s = ensureSheet();
    s.insertRule(`@keyframes ${name} { ${steps} }`, s.cssRules.length);
    sequences.set(name, { name, length: order.length });
  }
  return sequences.get(name);
}

// Eulerian circuit of the complete directed graph on `frames` (Hierholzer's
// algorithm, seeded): every transition between two different frames once.
function shuffled(frames, seed, cols, rows) {
  const key = `pt-filmstrip-shuffle-${frames}-${cols}-${seed}`;
  if (!sequences.has(key)) {
    const rand = random(seed * 7919 + frames);
    const out = [...Array(frames).keys()].map((a) => {
      const to = [...Array(frames).keys()].filter((b) => b !== a);
      for (let i = to.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [to[i], to[j]] = [to[j], to[i]];
      }
      return to;
    });
    const stack = [Math.floor(rand() * frames)];
    const circuit = [];
    while (stack.length) {
      const at = stack.at(-1);
      if (out[at].length) stack.push(out[at].pop());
      else circuit.push(stack.pop());
    }
    const order = circuit.reverse().slice(0, -1);
    return sequenceRule(key, order, cols, rows);
  }
  return sequences.get(key);
}

function frameTranslate(f, cols, rows) {
  const x = cols > 1 ? (-(f % cols) / cols) * 100 : 0;
  const y = rows > 1 ? (-Math.floor(f / cols) / rows) * 100 : 0;
  return [x, y];
}

function translateCss(f, cols, rows) {
  const [x, y] = frameTranslate(f, cols, rows);
  return `transform: translate3d(${+x.toFixed(4)}%, ${+y.toFixed(4)}%, 0)`;
}

function reelRule(name, order, cols, rows) {
  if (!sequences.has(name)) {
    const pct = (i) => ((i / order.length) * 100).toFixed(4);
    const steps =
      order.map((f, i) => `${pct(i)}% { ${translateCss(f, cols, rows)}; }`).join(" ") +
      ` 100% { ${translateCss(order.at(-1), cols, rows)}; }`;
    const s = ensureSheet();
    s.insertRule(`@keyframes ${name} { ${steps} }`, s.cssRules.length);
    sequences.set(name, { name, length: order.length });
  }
  return sequences.get(name);
}

// Sequential transform keyframe rule for scroll-scrubbed <img> reels (loops baked in).
function scrubbedReel(frames, cols, rows, loops, shuffleSeed) {
  const count = Math.max(1, Math.round(frames * loops));
  const key = `pt-filmstrip-scrub-${frames}-${cols}-${count}-${shuffleSeed ?? 0}`;
  if (!sequences.has(key)) {
    let base;
    if (shuffleSeed != null) {
      const rand = random(shuffleSeed * 7919 + frames);
      const out = [...Array(frames).keys()].map((a) => {
        const to = [...Array(frames).keys()].filter((b) => b !== a);
        for (let i = to.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [to[i], to[j]] = [to[j], to[i]];
        }
        return to;
      });
      const stack = [Math.floor(rand() * frames)];
      const circuit = [];
      while (stack.length) {
        const at = stack.at(-1);
        if (out[at].length) stack.push(out[at].pop());
        else circuit.push(stack.pop());
      }
      base = circuit.reverse().slice(0, -1);
    } else {
      base = [...Array(frames).keys()];
    }
    const order = Array.from({ length: shuffleSeed != null ? Math.max(1, Math.round(base.length * loops)) : count }, (_, i) => base[i % base.length]);
    return reelRule(key, order, cols, rows);
  }
  return sequences.get(key);
}

// Sequential keyframe rule for a 2D grid with a partially filled last row.
function partialGrid(frames, cols, rows) {
  const key = `pt-filmstrip-grid-${frames}-${cols}`;
  if (!sequences.has(key)) {
    return sequenceRule(key, [...Array(frames).keys()], cols, rows);
  }
  return sequences.get(key);
}

// Prime-length (17-step) flipbook misalignment cycle: coprime to common frame
// counts so the same jitter offset rarely lands on the same frame twice.
const JITTER_STEPS = 17;
function jitterRule(strength, seed, cover) {
  const s = Math.round(strength * 100);
  const key = `pt-filmstrip-jitter-${s}-${seed}-${cover ? 1 : 0}`;
  if (!sequences.has(key)) {
    const rand = random(seed * 104729 + s * 31 + 7);
    const scale = cover ? (1 + Math.min(0.15, 0.025 * strength)).toFixed(3) : null;
    const stepCss = () => {
      const dx = ((rand() - 0.5) * 3 * strength).toFixed(2);
      const dy = ((rand() - 0.5) * 3 * strength).toFixed(2);
      const rot = ((rand() - 0.5) * 0.5 * strength).toFixed(2);
      return `transform: translate(${dx}px, ${dy}px) rotate(${rot}deg)${scale ? ` scale(${scale})` : ""}`;
    };
    const vals = [...Array(JITTER_STEPS)].map(stepCss);
    const pct = (i) => ((i / JITTER_STEPS) * 100).toFixed(4);
    const css = vals.map((v, i) => `${pct(i)}% { ${v}; }`).join(" ") + ` 100% { ${vals[0]}; }`;
    const sheet = ensureSheet();
    sheet.insertRule(`@keyframes ${key} { ${css} }`, sheet.cssRules.length);
    sequences.set(key, { name: key, length: JITTER_STEPS });
  }
  return sequences.get(key);
}

/**
 * Makes `node` a filmstrip: `src` (a vertical strip or 2D sprite grid with
 * `columns`) of `frames` frames at `fps`; `fit: "cover"` to fill it, cropped
 * around `focusX`/`focusY`; `scrub` to follow the scroll (auto-binding to
 * `--pt-scene` inside a pinned layer); `shuffle` (on, or a seed) to play every
 * transition between frames once. Returns `update(options)` and `destroy()`.
 */
export function filmstrip(node, options = {}) {
  let set = [];
  let asked = 0;
  let reel = null;
  const apply = (o = {}) => {
    const mine = ++asked;
    for (const name of set) node.style.removeProperty(name);
    set = [];
    const put = (name, value) => {
      node.style.setProperty(name, value);
      set.push(name);
    };
    for (const [name, value] of Object.entries(toVars(o, VAR_KEYS))) put(name, value);
    const frames = Math.max(1, Math.round(parseFloat(o.frames) || 1));
    const cols = Math.max(1, Math.min(frames, Math.round(parseFloat(o.columns) || 1)));
    const rows = Math.ceil(frames / cols);
    const isGrid = cols > 1;
    const partial = isGrid && frames !== cols * rows;
    const isScrub = isOn(o.scrub);
    const isShuffle = isOn(o.shuffle) && frames > 1;
    const useReel = isScrub && frames > 1;
    const useSeq = isShuffle || partial;

    if (isGrid) put("--_pt-rows", String(rows));
    node.classList.add("pt-filmstrip");
    node.classList.toggle("pt-filmstrip--cover", o.fit === "cover");
    node.classList.toggle("pt-filmstrip--scrub", isScrub);
    node.classList.toggle("pt-filmstrip--grid", isGrid);
    node.classList.toggle("pt-filmstrip--seq", useSeq);
    node.classList.toggle("pt-filmstrip--reel", useReel);

    if (useReel && !reel) {
      reel = document.createElement("img");
      reel.className = "pt-filmstrip__reel";
      reel.alt = "";
      reel.draggable = false;
      reel.decoding = "async";
      reel.setAttribute("aria-hidden", "true");
      node.prepend(reel);
    } else if (!useReel && reel) {
      reel.remove();
      reel = null;
    }

    const stillFrame = Math.max(0, Math.min(frames - 1, Math.round(parseFloat(o.still) || 0)));
    if (useReel) {
      const [tx, ty] = frameTranslate(stillFrame, cols, rows);
      put("--_pt-still-tx", `${+tx.toFixed(4)}%`);
      put("--_pt-still-ty", `${+ty.toFixed(4)}%`);
      const loops = Math.max(0.01, parseFloat(o.loops) || 1);
      const seed = isShuffle ? (Number.isFinite(parseFloat(o.shuffle)) ? parseFloat(o.shuffle) : 1) : null;
      const run = scrubbedReel(frames, cols, rows, loops, seed);
      put("--_pt-film-keyframes", run.name);
    } else if (isGrid) {
      const [sx, sy] = framePos(stillFrame, cols, rows);
      put("--_pt-still-x", `${sx}%`);
      put("--_pt-still-y", `${sy}%`);
    }

    if (!useReel && isShuffle) {
      const seed = Number.isFinite(parseFloat(o.shuffle)) ? parseFloat(o.shuffle) : 1;
      const run = shuffled(frames, seed, cols, rows);
      put("--_pt-film-keyframes", run.name);
      put("--_pt-film-length", String(run.length));
      put("--_pt-film-ease", "step-end");
    } else if (!useReel && partial) {
      const run = partialGrid(frames, cols, rows);
      put("--_pt-film-keyframes", run.name);
      put("--_pt-film-length", String(run.length));
      put("--_pt-film-ease", "step-end");
    }

    if (isOn(o.jitter)) {
      const parsed = parseFloat(o.jitter);
      const strength = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
      const seed = Number.isFinite(parseFloat(o.shuffle)) ? parseFloat(o.shuffle) : 1;
      const j = jitterRule(strength, seed, o.fit === "cover");
      put("--_pt-jitter-keyframes", j.name);
      put("--_pt-jitter-length", String(j.length));
    }

    if (!o.src) return;
    const url = new URL(o.src, document.baseURI).href;
    put("--pt-src", `url("${url.replace(/"/g, '\\"')}")`);
    if (reel && reel.src !== url) reel.src = url;
    if (o.ratio == null || o.ratio === "") {
      sizeOf(url).then((size) => {
        if (!size || mine !== asked) return;
        put("--pt-ratio", String((size[0] / cols) / (size[1] / rows)));
      });
    }
  };
  apply(options);
  watch(node);
  return {
    update: apply,
    destroy() {
      asked++;
      seen?.unobserve(node);
      reel?.remove();
      reel = null;
      for (const name of set) node.style.removeProperty(name);
      node.classList.remove("pt-filmstrip", "pt-filmstrip--cover", "pt-filmstrip--scrub", "pt-filmstrip--grid", "pt-filmstrip--seq", "pt-filmstrip--reel");
      node.removeAttribute("data-pt-paused");
    },
  };
}
