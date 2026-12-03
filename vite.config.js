import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build, defineConfig } from "vite";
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

// The demos load the script-tag bundles from dist/ (so they also open from
// disk); rebuild them whenever a file they bundle changes.
const BUNDLES = {
  "vite.standalone.config.js": "dist/portamento.js",
  "vite.text.config.js": "dist/text.js",
  "vite.markers.config.js": "dist/markers.js",
};

function standaloneBuild() {
  let queue = Promise.resolve();
  const rebuild = () =>
    (queue = queue.then(() =>
      Promise.all(Object.keys(BUNDLES).map((configFile) => build({ configFile, logLevel: "warn" }))),
    ));
  return {
    name: "pt-standalone",
    apply: "serve",
    async configureServer(server) {
      await rebuild();
      server.watcher.on("change", async (file) => {
        if (!/[\\/]src[\\/][^\\/]+\.js$/.test(file)) return;
        await rebuild();
        // the dev server caches its transform of the old file, and doesn't watch dist/
        for (const bundle of Object.values(BUNDLES)) {
          for (const mod of server.moduleGraph.getModulesByFile(resolve(bundle)) ?? []) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}

// Dev server for the demos only; the package ships unbuilt source, plus dist/portamento.js.
export default defineConfig({
  plugins: [svelte(), checkReports(), standaloneBuild()],
  server: { port: 4321, open: false },
});
