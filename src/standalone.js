// One classic script for pages without a bundler or a server: defines the
// custom elements and exposes the helpers as window.portamento. Built to
// dist/portamento.js. Docs: README.md.
export { defineWidths, filmstrip } from "./elements.js";
export { initFallback } from "./fallback.js";
export { keepPlaceOnResize } from "./anchor.js";
