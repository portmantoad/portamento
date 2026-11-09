import { defineConfig } from "vite";

// dist/portamento.js: the script-tag build (src/standalone.js as an IIFE).
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    minify: false,
    lib: {
      entry: "src/standalone.js",
      name: "portamento",
      formats: ["iife"],
      fileName: () => "portamento.js",
    },
  },
});
