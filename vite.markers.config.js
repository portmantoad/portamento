import { defineConfig } from "vite";

// dist/markers.js: the debug markers as their own script tag, so pages only
// load them while they're being built. Turns itself on with
// <html data-pt-markers> or ?pt-markers, and exposes window.portamentoMarkers.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    minify: true,
    lib: {
      entry: "src/markers.js",
      name: "portamentoMarkers",
      formats: ["iife"],
      fileName: () => "markers.js",
    },
  },
});
