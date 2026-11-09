// Custom elements: <pt-section>, <pt-group>, <pt-row>, <pt-layer>, <pt-anim>. Docs: README.md.
import {
  ANIM_KEYS, GROUP_KEYS, LAYER_ANIM_KEYS, LAYER_KEYS, ROW_KEYS, SECTION_KEYS,
  toVars,
} from "./props.js";

const LAYER_ALL_KEYS = [...LAYER_KEYS, ...LAYER_ANIM_KEYS];

export { defineWidths } from "./props.js";

const toAttr = (key) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// What each element set from attributes, so removing one never clears the author's own styles.
const applied = new WeakMap();

// Before Chrome 111 there's no tan(), so a width map's calc() is invalid; there
// each element with a width map works out its values for the current width,
// and again on resize (old browsers only, so the cost doesn't matter).
const slides = typeof CSS === "undefined" || CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))");
const stepped = new Map(); // element -> its keys, for elements with width maps
let resizing = 0;
if (!slides) {
  addEventListener("resize", () => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      for (const [el, keys] of stepped) el.isConnected ? syncVars(el, keys) : stepped.delete(el);
    });
  });
}

function syncVars(el, keys) {
  const options = {};
  for (const key of keys) {
    const value = el.getAttribute(toAttr(key));
    if (value != null) options[key] = value;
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
  for (const [name, value] of Object.entries(vars)) {
    el.style.setProperty(name, value);
    mine.add(name);
  }
}

const isBlankText = (node) =>
  node.nodeType === Node.TEXT_NODE && !node.textContent.trim();

// The elements are hidden until defined; fade them in rather than snap
// (layout.css), for as long as --pt-reveal-duration, then drop the transition.
function reveal() {
  const html = document.documentElement;
  if (customElements.get("pt-layer")) return;
  html.setAttribute("data-pt-revealing", "");
  const value = getComputedStyle(html).getPropertyValue("--pt-reveal-duration").trim();
  const ms = value.endsWith("ms") ? parseFloat(value) : value ? parseFloat(value) * 1000 : 600;
  setTimeout(() => html.removeAttribute("data-pt-revealing"), (Number.isFinite(ms) ? ms : 600) + 100);
}

export function defineElements() {
  if (typeof customElements === "undefined") return;
  reveal();

  class PtSection extends HTMLElement {
    static observedAttributes = SECTION_KEYS.map(toAttr);
    connectedCallback() {
      syncVars(this, SECTION_KEYS);
    }
    attributeChangedCallback() {
      syncVars(this, SECTION_KEYS);
    }
  }

  class PtGroup extends HTMLElement {
    static observedAttributes = GROUP_KEYS.map(toAttr);
    connectedCallback() {
      syncVars(this, GROUP_KEYS);
    }
    attributeChangedCallback() {
      syncVars(this, GROUP_KEYS);
    }
  }

  class PtRow extends HTMLElement {
    static observedAttributes = ROW_KEYS.map(toAttr);
    connectedCallback() {
      syncVars(this, ROW_KEYS);
    }
    attributeChangedCallback() {
      syncVars(this, ROW_KEYS);
    }
  }

  class PtLayer extends HTMLElement {
    static observedAttributes = LAYER_ALL_KEYS.map(toAttr);
    #observer = null;
    #animClass = false;

    // Animation attributes animate the layer itself, through .pt-anim
    // (added here, and removed only if it was added here).
    #sync() {
      syncVars(this, LAYER_ALL_KEYS);
      const animated = LAYER_ANIM_KEYS.some((key) => this.hasAttribute(toAttr(key)));
      if (animated && !this.classList.contains("pt-anim")) {
        this.classList.add("pt-anim");
        this.#animClass = true;
      } else if (!animated && this.#animClass) {
        this.classList.remove("pt-anim");
        this.#animClass = false;
      }
    }

    connectedCallback() {
      this.#sync();
      // While parsing, children may not exist yet when the layer connects.
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => this.#wrap(), {
          once: true,
        });
      } else {
        this.#wrap();
      }
      this.#observer = new MutationObserver(() => this.#wrap());
      this.#observer.observe(this, { childList: true });
    }

    disconnectedCallback() {
      this.#observer?.disconnect();
      this.#observer = null;
    }

    attributeChangedCallback() {
      this.#sync();
    }

    #wrap() {
      let inner = Array.from(this.children).find((child) =>
        child.classList.contains("pt-layer__inner"),
      );
      const strays = Array.from(this.childNodes).filter(
        (node) => node !== inner && !isBlankText(node),
      );
      if (inner && strays.length === 0) return;
      if (!inner) {
        inner = document.createElement("div");
        inner.className = "pt-layer__inner";
      }
      inner.append(...strays);
      if (inner.parentNode !== this) this.append(inner);
    }
  }

  class PtAnim extends HTMLElement {
    static observedAttributes = ANIM_KEYS.map(toAttr);
    connectedCallback() {
      syncVars(this, ANIM_KEYS);
    }
    attributeChangedCallback() {
      syncVars(this, ANIM_KEYS);
    }
  }

  for (const [name, ctor] of [
    ["pt-section", PtSection],
    ["pt-group", PtGroup],
    ["pt-row", PtRow],
    ["pt-layer", PtLayer],
    ["pt-anim", PtAnim],
  ]) {
    if (!customElements.get(name)) customElements.define(name, ctor);
  }
}

defineElements();
