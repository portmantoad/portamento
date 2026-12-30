import { defineConfig } from "vite";

// dist/portamento.js (classic script-tag IIFE) and dist/portamento.esm.js
// (ES module bundle for vendored / bundler setups), both built from
// src/standalone.js, minified with source maps.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    minify: true,
    sourcemap: true,
    lib: {
      entry: "src/standalone.js",
      name: "portamento",
      formats: ["iife", "es"],
      fileName: (format) => (format === "es" ? "portamento.esm.js" : "portamento.js"),
    },
  },
});
