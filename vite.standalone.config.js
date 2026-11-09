import { defineConfig } from "vite";

// dist/portamento.js: the script-tag build (src/standalone.js as an IIFE),
// minified, with a source map for debugging.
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
      formats: ["iife"],
      fileName: () => "portamento.js",
    },
  },
});
