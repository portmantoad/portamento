import { mkdirSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// demo/compare/check.html posts its report here, so a run in any browser
// (Firefox, Safari, a phone on the LAN) lands in .pt-check/<browser>.json.
function checkReports() {
  return {
    name: "pt-check-reports",
    configureServer(server) {
      server.middlewares.use("/__pt-check", (req, res) => {
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
          const report = JSON.parse(body);
          const name = String(report.browser).replace(/[^\w.-]/g, "_");
          mkdirSync(".pt-check", { recursive: true });
          writeFileSync(`.pt-check/${name}.json`, JSON.stringify(report, null, 1));
          server.config.logger.info(`[pt-check] ${report.browser}: ${report.passed}/${report.total} passed`);
          res.end("ok");
        });
      });
    },
  };
}

// Dev server for the demos only; the package itself ships unbuilt source.
export default defineConfig({
  plugins: [svelte(), checkReports()],
  server: { port: 4321, open: false },
});
