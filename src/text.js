// <pt-text>: text() as a custom element. Importing this defines it. Docs:
// README.md (Brush strokes behind text).
import { TEXT_KEYS, text } from "./text-core.js";

export { TEXT_KEYS, text } from "./text-core.js";
export { BUILT_IN_PACKS, setPackBase } from "./packs.js";
export { inkFilter } from "./ink.js";

// ----------------------------------------------------------- the element --

const toAttr = (key) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

/** Defines <pt-text>. Runs on import. */
export function defineText() {
  if (typeof customElements === "undefined" || customElements.get("pt-text")) return;
  const style = document.createElement("style");
  style.textContent = ":where(pt-text) { display: block; }";
  document.head.prepend(style);
  class PtText extends HTMLElement {
    static observedAttributes = TEXT_KEYS.map(toAttr);
    #text = null;
    #queued = false;
    options() {
      const o = {};
      for (const key of TEXT_KEYS) {
        const value = this.getAttribute(toAttr(key));
        if (value != null) o[key] = value;
      }
      return o;
    }
    connectedCallback() {
      // wait for the page to finish parsing, so the text inside is all there
      const start = () => {
        if (!this.isConnected || this.#text) return;
        this.#text = text(this, this.options());
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
      else start();
    }
    attributeChangedCallback() {
      if (!this.#text || this.#queued) return;
      this.#queued = true; // several attributes changed at once update once
      queueMicrotask(() => {
        this.#queued = false;
        this.#text?.update(this.options());
      });
    }
    disconnectedCallback() {
      this.#text?.destroy();
      this.#text = null;
    }
  }
  customElements.define("pt-text", PtText);
}

defineText();
