// One classic script for pages without a bundler or a server (a page opened
// from disk can't load modules): defines the elements and exposes the helpers
// as window.portamento. Built to dist/portamento.js. Docs: README.md.
export { defineWidths } from "./elements.js";
export { initScrollFallback } from "./fallback.js";
export { keepPlaceOnResize } from "./anchor.js";
