// <pt-text> and <pt-surface>: text() and surface() as custom elements.
// Importing this defines both. Docs: README.md.
import { SURFACE_KEYS, TEXT_KEYS, surface, text } from "./text-core.js";
import { BUILT_IN_PACKS, setPackBase } from "./packs.js";
import { inkFilter } from "./ink.js";

export { SURFACE_KEYS, TEXT_KEYS, surface, text } from "./text-core.js";
export { BUILT_IN_PACKS, setPackBase } from "./packs.js";
export { inkFilter } from "./ink.js";

const toAttr = (key) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

function makeElementClass(keys, mountFn) {
  return class extends HTMLElement {
    static observedAttributes = keys.map(toAttr);
    #handle = null;
    #queued = false;
    options() {
      const o = {};
      for (const key of keys) {
        const value = this.getAttribute(toAttr(key));
        if (value != null) o[key] = value;
      }
      return o;
    }
    connectedCallback() {
      const start = () => {
        if (!this.isConnected || this.#handle) return;
        this.#handle = mountFn(this, this.options());
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
      else start();
    }
    attributeChangedCallback() {
      if (!this.#handle || this.#queued) return;
      this.#queued = true;
      queueMicrotask(() => {
        this.#queued = false;
        this.#handle?.update(this.options());
      });
    }
    disconnectedCallback() {
      this.#handle?.destroy();
      this.#handle = null;
    }
  };
}

/** Defines <pt-text> and <pt-surface>. Runs on import. */
export function defineText() {
  if (typeof customElements === "undefined") return;
  if (!document.getElementById("pt-text-base")) {
    const style = document.createElement("style");
    style.id = "pt-text-base";
    style.textContent = ":where(pt-text, pt-surface) { display: block; }";
    document.head.prepend(style);
  }
  if (!customElements.get("pt-text")) customElements.define("pt-text", makeElementClass(TEXT_KEYS, text));
  if (!customElements.get("pt-surface")) customElements.define("pt-surface", makeElementClass(SURFACE_KEYS, surface));
}

if (typeof globalThis !== "undefined" && globalThis.portamento) {
  Object.assign(globalThis.portamento, { text, surface, inkFilter, setPackBase, BUILT_IN_PACKS });
}

defineText();
