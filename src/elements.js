// Custom elements: <pt-scene>, <pt-frame>, <pt-row>, <pt-grid>, <pt-layer>,
// <pt-anim>, <pt-filmstrip>. Docs: README.md.
import {
  ANIM_KEYS, FRAME_KEYS, GRID_KEYS, LAYER_ANIM_KEYS, LAYER_KEYS, ROW_KEYS, SCENE_KEYS,
  animChannels, checkLayerConflicts, hasMappedCols, observeSlowLayer, slowParallaxMode, staticTransforms, toVars,
} from "./props.js";
import { FILMSTRIP_KEYS, filmstrip } from "./filmstrip.js";

const LAYER_ALL_KEYS = [...LAYER_KEYS, ...LAYER_ANIM_KEYS];

export { defineWidths } from "./props.js";
export { filmstrip, FILMSTRIP_KEYS } from "./filmstrip.js";

const toAttr = (key) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// Each element type's attribute name -> option, worked out once.
const attrMaps = new WeakMap();
const attrMap = (keys) => {
  let map = attrMaps.get(keys);
  if (!map) attrMaps.set(keys, (map = new Map(keys.map((key) => [toAttr(key), key]))));
  return map;
};

// What each element set from attributes, so removing one never clears the author's own styles.
const applied = new WeakMap();

// Before Chrome 111 there's no tan(), so fluid stops step on resize instead.
const slides = typeof CSS === "undefined" || CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))");
const stepped = new Map();
let resizing = 0;
if (!slides) {
  addEventListener("resize", () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      for (const [el, keys] of stepped) el.isConnected ? syncVars(el, keys) : stepped.delete(el);
    });
  });
}

function setDataAttr(el, name, value) {
  if (value != null) {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  } else {
    el.removeAttribute(name);
  }
}

// Reads the attributes the element has, writes the custom properties that changed,
// removes the ones no longer set, and returns the options it read.
function syncVars(el, keys) {
  const names = attrMap(keys);
  const options = {};
  for (const { name, value } of el.attributes) {
    const key = names.get(name);
    if (key) options[key] = value;
  }
  const vars = toVars(options, keys, slides ? {} : { width: innerWidth });
  if (!slides) {
    if (Object.values(options).some((value) => value.includes(":"))) stepped.set(el, keys);
    else stepped.delete(el);
  }
  const mine = applied.get(el) ?? new Set();
  applied.set(el, mine);
  for (const name of mine) {
    if (!(name in vars)) {
      el.style.removeProperty(name);
      mine.delete(name);
    }
  }
  for (const name in vars) {
    if (el.style.getPropertyValue(name) !== vars[name]) el.style.setProperty(name, vars[name]);
    mine.add(name);
  }
  setDataAttr(el, "data-pt-width-keyframes", options.widthKeyframes ? "" : null);
  return options;
}

const isBlankText = (node) =>
  node.nodeType === Node.TEXT_NODE && !node.textContent.trim();

// Light-DOM .pt-layer__inner wrapper so CSS, blend modes, and named scroll
// timelines (--pt-scene, --pt-frame) reach inside in every browser (including Firefox).
function wrap(layer) {
  let inner = null;
  for (const child of layer.children) {
    if (child.classList.contains("pt-layer__inner")) {
      inner = child;
      break;
    }
  }
  const strays = Array.from(layer.childNodes).filter(
    (node) => node !== inner && !isBlankText(node),
  );
  if (inner && strays.length === 0) return;
  if (!inner) {
    inner = document.createElement("div");
    inner.className = "pt-layer__inner";
  }
  inner.append(...strays);
  if (inner.parentNode !== layer) layer.append(inner);
}
let layerObserver = null;
const waiting = new Set();

// The elements are hidden until defined; fade them in rather than snap
// (layout.css), for as long as --pt-upgrade-duration, then drop the transition.
function upgradeReveal() {
  const html = document.documentElement;
  if (customElements.get("pt-layer")) return;
  html.setAttribute("data-pt-upgrading", "");
  const value = getComputedStyle(html).getPropertyValue("--pt-upgrade-duration").trim();
  const ms = value.endsWith("ms") ? parseFloat(value) : value ? parseFloat(value) * 1000 : 600;
  setTimeout(() => html.removeAttribute("data-pt-upgrading"), (Number.isFinite(ms) ? ms : 600) + 100);
}

export function defineElements() {
  if (typeof customElements === "undefined") return;
  upgradeReveal();

  class PtElement extends HTMLElement {
    #connected = false;
    connectedCallback() {
      this.#connected = true;
      this.sync();
    }
    attributeChangedCallback() {
      if (this.#connected) this.sync();
    }
    sync() {
      syncVars(this, this.constructor.keys);
    }
  }
  const observing = (keys) => [...attrMap(keys).keys()];

  class PtScene extends PtElement {
    static keys = SCENE_KEYS;
    static observedAttributes = observing(SCENE_KEYS);
  }

  class PtFrame extends PtElement {
    static keys = FRAME_KEYS;
    static observedAttributes = observing(FRAME_KEYS);
  }

  class PtRow extends PtElement {
    static keys = ROW_KEYS;
    static observedAttributes = observing(ROW_KEYS);
  }

  class PtGrid extends PtElement {
    static keys = GRID_KEYS;
    static observedAttributes = observing(GRID_KEYS);
  }

  const LAYER_ANIM_SET = new Set(LAYER_ANIM_KEYS);
  class PtLayer extends PtElement {
    static keys = LAYER_ALL_KEYS;
    static observedAttributes = [...observing(LAYER_ALL_KEYS), "pinned"];
    #animClass = false;
    #slow = false;
    #slowStop = null;

    #syncSlow() {
      if (this.#slow && !this.#slowStop && this.querySelector(":scope > .pt-layer__inner")) {
        this.#slowStop = observeSlowLayer(this);
      } else if (!this.#slow && this.#slowStop) {
        this.#slowStop();
        this.#slowStop = null;
      }
    }

    sync() {
      const options = syncVars(this, LAYER_ALL_KEYS);
      checkLayerConflicts(options);
      setDataAttr(this, "data-pt-static", staticTransforms(options) ?? null);
      setDataAttr(this, "data-pt-mapped-cols", hasMappedCols(options) ? "" : null);
      const pinned = this.hasAttribute("pinned") || this.classList.contains("pt-layer--pinned");
      const slowMode = slowParallaxMode(options.parallax, pinned);
      this.#slow = slowMode != null;
      setDataAttr(this, "data-pt-slow-parallax", slowMode);
      const animated = Object.keys(options).some((key) => LAYER_ANIM_SET.has(key));
      setDataAttr(this, "data-pt-channels", animated ? (animChannels(options) ?? null) : null);
      if (animated && !this.classList.contains("pt-anim")) {
        this.classList.add("pt-anim");
        this.#animClass = true;
      } else if (!animated && this.#animClass) {
        this.classList.remove("pt-anim");
        this.#animClass = false;
      }
      this.#syncSlow();
    }

    connectedCallback() {
      super.connectedCallback();
      if (document.readyState === "loading") {
        if (waiting.size === 0) {
          document.addEventListener("DOMContentLoaded", () => {
            for (const layer of waiting) {
              wrap(layer);
              layer.#syncSlow();
            }
            waiting.clear();
          }, { once: true });
        }
        waiting.add(this);
      } else {
        wrap(this);
        this.#syncSlow();
      }
      layerObserver ??= new MutationObserver((records) => {
        for (const layer of new Set(records.map((record) => record.target))) {
          wrap(layer);
          layer.#syncSlow?.();
        }
      });
      layerObserver.observe(this, { childList: true });
    }

    disconnectedCallback() {
      this.#slowStop?.();
      this.#slowStop = null;
    }
  }

  class PtAnim extends PtElement {
    static keys = ANIM_KEYS;
    static observedAttributes = observing(ANIM_KEYS);
    sync() {
      const options = syncVars(this, ANIM_KEYS);
      setDataAttr(this, "data-pt-channels", animChannels(options) ?? null);
    }
  }

  class PtFilmstrip extends HTMLElement {
    static observedAttributes = observing(FILMSTRIP_KEYS);
    #film = null;
    options() {
      const o = {};
      for (const [attr, key] of attrMap(FILMSTRIP_KEYS)) if (this.hasAttribute(attr)) o[key] = this.getAttribute(attr);
      return o;
    }
    connectedCallback() {
      this.#film = filmstrip(this, this.options());
    }
    attributeChangedCallback() {
      this.#film?.update(this.options());
    }
    disconnectedCallback() {
      this.#film?.destroy();
      this.#film = null;
    }
  }

  for (const [name, ctor] of [
    ["pt-filmstrip", PtFilmstrip],
    ["pt-scene", PtScene],
    ["pt-frame", PtFrame],
    ["pt-row", PtRow],
    ["pt-grid", PtGrid],
    ["pt-layer", PtLayer],
    ["pt-anim", PtAnim],
  ]) {
    if (!customElements.get(name)) customElements.define(name, ctor);
  }
}

defineElements();
