/**
 * Optional custom elements: nicer markup for plain HTML.
 *
 *   <pt-section>
 *     <pt-layer pinned col-start="2" col-end="9" align-x="0.2">
 *       <p>…</p>
 *     </pt-layer>
 *   </pt-section>
 *
 * Importing this module defines <pt-section>, <pt-group>, <pt-row>,
 * <pt-layer> and <pt-anim>.
 * They use light DOM (no shadow root), so scroll timelines and your own CSS
 * reach inside, and the CSS styles the tags exactly like the classes.
 *
 * What the script adds on top of the CSS:
 *   - attributes become custom properties (`col-start` → `--pt-col-start`),
 *     and `min-height` / `blend` set min-height / mix-blend-mode
 *   - width maps (`col-start="xs:2 900:3 xl:5"`) become a calc() that
 *     slides between the values by viewport width
 *   - <pt-layer> wraps its children in the `.pt-layer__inner` element that
 *     horizontal alignment needs
 *
 * Don't let Svelte/React render children into <pt-layer> directly. Moving
 * them into the inner wrapper confuses the framework. Use the portamento/svelte
 * or portamento/react components instead.
 */
import {
  ANIM_KEYS, GROUP_KEYS, LAYER_KEYS, ROW_KEYS, SECTION_KEYS,
  toVars,
} from "./props.js";

const toAttr = (key) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// Properties each element set from its attributes, so removing an attribute
// only clears what we set, never something written in the element's style.
const applied = new WeakMap();

function syncVars(el, keys) {
  const options = {};
  for (const key of keys) {
    const value = el.getAttribute(toAttr(key));
    if (value != null) options[key] = value;
  }
  const vars = toVars(options, keys);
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

export function defineElements() {
  if (typeof customElements === "undefined") return;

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
    static observedAttributes = LAYER_KEYS.map(toAttr);
    #observer = null;

    connectedCallback() {
      syncVars(this, LAYER_KEYS);
      // While the parser is still running, a layer's children may not exist
      // yet when it connects, so wait for the document to finish parsing.
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => this.#wrap(), {
          once: true,
        });
      } else {
        this.#wrap();
      }
      // Keep children added later inside the wrapper too.
      this.#observer = new MutationObserver(() => this.#wrap());
      this.#observer.observe(this, { childList: true });
    }

    disconnectedCallback() {
      this.#observer?.disconnect();
      this.#observer = null;
    }

    attributeChangedCallback() {
      syncVars(this, LAYER_KEYS);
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

  // <pt-anim x-start="xs:-10vw xl:-30vw" opacity-start="0">: .pt-anim with
  // its options (and width maps) as attributes.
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
