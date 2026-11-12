// Filmstrips: a short animation from one image, its frames stacked top to
// bottom (filmstrip.css plays them). This sets an element up for one: the
// image, its frame shape (worked out from the image if not given), and
// pausing it while it's off the screen. <pt-filmstrip>, the Svelte action and
// component and the React component all use it. Docs: README.md (Filmstrips).
import { toVars } from "./props.js";

/** The options a filmstrip takes (attributes are kebab-case). */
export const FILMSTRIP_KEYS = [
  "src", "frames", "fps", "ratio", "fit", "focusX", "focusY", "scrub", "loops", "still", "scrubRange", "scrubTimeline",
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

/**
 * Makes `node` a filmstrip: `src` (an image of `frames` frames, top to
 * bottom) at `fps`; `fit: "cover"` to fill it, cropped around
 * `focusX`/`focusY`; `scrub` to follow the scroll instead. Returns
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
