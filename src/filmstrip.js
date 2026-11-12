// Filmstrips: a short animation from one image, its frames stacked top to
// bottom (filmstrip.css plays them). This sets an element up for one: the
// image, its frame shape (worked out from the image if not given), and
// pausing it while it's off the screen. <pt-filmstrip>, the Svelte action and
// component and the React component all use it. Docs: README.md (Filmstrips).
import { toVars } from "./props.js";

/** The options a filmstrip takes (attributes are kebab-case). */
export const FILMSTRIP_KEYS = [
  "src", "frames", "fps", "ratio", "fit", "focusX", "focusY", "scrub", "loops", "still", "scrubRange", "scrubTimeline",
  "shuffle",
];
// the ones that are custom properties (src, fit and scrub are handled here)
const VAR_KEYS = ["frames", "fps", "ratio", "focusX", "focusY", "loops", "still", "scrubRange", "scrubTimeline"];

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

// mulberry32: the same seed, the same order
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A shuffled run: `rounds` rounds, each every frame once in a new order, no
// frame twice in a row (across rounds either), as keyframes, a frame each.
// Made once per frame count and seed.
let sheet = null;
const shuffles = new Map();
function shuffled(frames, seed, rounds = 8) {
  const key = `${frames}-${seed}`;
  if (!shuffles.has(key)) {
    const rand = random(seed * 7919 + frames);
    const order = [];
    for (let r = 0; r < rounds; r++) {
      let round;
      do {
        round = [...Array(frames).keys()];
        for (let i = frames - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [round[i], round[j]] = [round[j], round[i]];
        }
      } while (frames > 1 && order.length && round[0] === order.at(-1)); // (and back round to the start)
      order.push(...round);
    }
    if (frames > 1 && order[0] === order.at(-1)) order.push(order[1]);
    const pct = (i) => ((i / order.length) * 100).toFixed(4);
    const at = (f) => `background-position-y: ${frames > 1 ? (f / (frames - 1)) * 100 : 0}%`;
    const name = `pt-filmstrip-shuffle-${key}`;
    const steps = order.map((f, i) => `${pct(i)}% { ${at(f)}; }`).join(" ") + ` 100% { ${at(order.at(-1))}; }`;
    if (!sheet) {
      const style = document.createElement("style");
      style.id = "pt-filmstrip-shuffles";
      document.head.append(style);
      sheet = style.sheet;
    }
    sheet.insertRule(`@keyframes ${name} { ${steps} }`, sheet.cssRules.length);
    shuffles.set(key, { name, length: order.length });
  }
  return shuffles.get(key);
}

/**
 * Makes `node` a filmstrip: `src` (an image of `frames` frames, top to
 * bottom) at `fps`; `fit: "cover"` to fill it, cropped around
 * `focusX`/`focusY`; `scrub` to follow the scroll instead; `shuffle` (on,
 * or a seed) for a new order each time round. Returns
 * `update(options)` and `destroy()`.
 */
export function filmstrip(node, options = {}) {
  let set = [];
  let asked = 0;
  const apply = (o = {}) => {
    const mine = ++asked;
    for (const name of set) node.style.removeProperty(name);
    set = [];
    const put = (name, value) => {
      node.style.setProperty(name, value);
      set.push(name);
    };
    for (const [name, value] of Object.entries(toVars(o, VAR_KEYS))) put(name, value);
    node.classList.add("pt-filmstrip");
    node.classList.toggle("pt-filmstrip--cover", o.fit === "cover");
    node.classList.toggle("pt-filmstrip--scrub", isOn(o.scrub)); // (a bare attribute is "": on)
    // shuffled: its own keyframes, each frame held until the next
    const frames = Math.max(1, Math.round(parseFloat(o.frames) || 1));
    if (isOn(o.shuffle) && frames > 1) {
      const seed = Number.isFinite(parseFloat(o.shuffle)) ? parseFloat(o.shuffle) : 1;
      const run = shuffled(frames, seed);
      put("--_pt-film-keyframes", run.name);
      put("--_pt-film-length", String(run.length));
      put("--_pt-film-ease", "step-end");
    }
    if (!o.src) return;
    const url = new URL(o.src, document.baseURI).href;
    put("--pt-src", `url("${url.replace(/"/g, '\\"')}")`);
    // the frame's shape, from the image, unless given
    if (o.ratio == null || o.ratio === "") {
      sizeOf(url).then((size) => {
        if (!size || mine !== asked) return;
        const frames = Math.max(1, parseFloat(o.frames) || 1);
        put("--pt-ratio", String(size[0] / (size[1] / frames)));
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
      for (const name of set) node.style.removeProperty(name);
      node.classList.remove("pt-filmstrip", "pt-filmstrip--cover", "pt-filmstrip--scrub");
      node.removeAttribute("data-pt-paused");
    },
  };
}
