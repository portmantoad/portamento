import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Dev server for the demos only; the package itself ships unbuilt source.
export default defineConfig({
  plugins: [svelte()],
  server: { port: 4321, open: false },
});
