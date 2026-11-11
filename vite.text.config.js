import { defineConfig } from "vite";

// dist/text.js: <pt-text> and the stroke engine as their own script tag, for
// pages that use them (the strokes are a few times the size of the rest).
// Defines <pt-text> and exposes window.portamentoText.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    minify: true,
    sourcemap: true,
    lib: {
      entry: "src/text.js",
      name: "portamentoText",
      formats: ["iife"],
      fileName: () => "text.js",
    },
  },
});
