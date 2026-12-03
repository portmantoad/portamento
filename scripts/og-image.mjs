// Renders scripts/og-image.html to img/og-image.jpg (the 1200x630 social share
// card) in headless Chrome, once its fonts, images and pen strokes are in.
// Needs the dev server running (npm run demo):
//
//   node scripts/og-image.mjs [url] [out.jpg]
//
// Reduced motion is emulated so the filmstrip letters hold their still frame
// and every render comes out the same. CHROME overrides the browser path.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:4321/scripts/og-image.html";
const out = process.argv[3] ?? "img/og-image.jpg";
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const [width, height] = [1200, 630];

const profile = mkdtempSync(join(tmpdir(), "pt-og-"));
const browser = spawn(chrome, [
  "--headless",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "--hide-scrollbars",
  `--window-size=${width},${height}`,
  "about:blank",
]);

try {
  // Chrome prints its DevTools address on stderr once it's listening
  const port = await new Promise((resolve, reject) => {
    let log = "";
    browser.stderr.on("data", (chunk) => {
      log += chunk;
      const m = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(log);
      if (m) resolve(m[1]);
    });
    browser.on("exit", () => reject(new Error(`Chrome exited before listening:\n${log}`)));
  });
  const [page] = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === "page");

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", ({ data }) => {
    const msg = JSON.parse(data);
    if (!pending.has(msg.id)) return;
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });

  // ready: fonts loaded, every image decoded, every <pt-text> stroked
  const ready = `(async () => {
    if (document.readyState !== "complete") return false;
    await document.fonts.ready;
    const images = [...document.images].every((img) => img.complete && img.naturalWidth);
    const texts = [...document.querySelectorAll("pt-text")].every((t) => t.querySelector(".pt-stroke"));
    return images && texts;
  })()`;
  const deadline = Date.now() + 30_000;
  for (;;) {
    const { result } = await send("Runtime.evaluate", { expression: ready, awaitPromise: true }).catch(() => ({ result: {} }));
    if (result.value === true) break;
    if (Date.now() > deadline) throw new Error(`${url} wasn't ready within 30s`);
    await new Promise((r) => setTimeout(r, 250));
  }
  await new Promise((r) => setTimeout(r, 300)); // a last paint

  const { data } = await send("Page.captureScreenshot", {
    format: "jpeg",
    quality: 88,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  writeFileSync(out, Buffer.from(data, "base64"));
  console.log(`wrote ${out}`);
  ws.close();
} finally {
  // (Chrome's helpers write to its profile for a moment as they shut down)
  const exited = new Promise((resolve) => browser.once("exit", resolve));
  browser.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
