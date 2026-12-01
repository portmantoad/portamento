// Debug markers: each scene's trigger lines (where it enters and exits view),
// the band its scroll-linked fade runs over, and a badge with its live
// --pt-in-view. Off unless asked for: showMarkers(), or <html data-pt-markers>,
// or ?pt-markers in the URL. Docs: README.md.

const FRAMES = ".pt-frame--scene, pt-frame[scene], .pt-frame--triggered, pt-frame[triggered]";
const IN = "#19c37d";
const OUT = "#ff3d9a";

export function showMarkers({ root = document } = {}) {
  if (typeof window === "undefined") return () => {};

  const overlay = document.createElement("div");
  overlay.className = "pt-markers";
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:2147483647;" +
    "font:11px/1.3 ui-monospace,Menlo,monospace;color:#fff";
  document.body.append(overlay);

  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;width:0";
  overlay.append(probe);
  let px = new Map();
  const toPx = (value) => {
    value = value.trim();
    if (!value) return 0;
    if (!px.has(value)) {
      const negative = value.startsWith("-");
      probe.style.height = negative ? value.slice(1) : value;
      const h = probe.getBoundingClientRect().height;
      px.set(value, negative ? -h : h);
    }
    return px.get(value);
  };

  const make = (css, text = "") => {
    const el = document.createElement("div");
    el.style.cssText = "position:absolute;" + css;
    el.textContent = text;
    overlay.append(el);
    return el;
  };
  const label = (color) =>
    `padding:1px 5px;background:${color};color:#000;border-radius:2px;white-space:nowrap`;

  let lines = [];
  let lineKey = "";
  const boxes = new Map();

  const frame = () => {
    const scenes = [...root.querySelectorAll(FRAMES)];
    const vh = innerHeight;

    const pairs = new Map();
    scenes.forEach((scene, i) => {
      const cs = getComputedStyle(scene);
      const exitAt = toPx(cs.getPropertyValue("--_pt-exit-at"));
      const enterAt = toPx(cs.getPropertyValue("--_pt-enter-at"));
      const triggered = scene.matches(".pt-frame--triggered, pt-frame[triggered]");
      const fade = triggered ? 0 : toPx(cs.getPropertyValue("--pt-fade-distance") || "40dvh");
      const key = `${Math.round(exitAt)}|${Math.round(enterAt)}|${Math.round(fade)}`;
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(i + 1);
    });
    const key = [...pairs].map(([k, v]) => `${k}:${v}`).join(";") + `@${vh}`;
    if (key !== lineKey) {
      lineKey = key;
      lines.forEach((el) => el.remove());
      lines = [];
      let row = 0;
      for (const [pair, numbers] of pairs) {
        const [exitAt, enterAt, fade] = pair.split("|").map(Number);
        const which = numbers.length === 1 ? `scene ${numbers[0]}` : `scenes ${numbers.join(", ")}`;
        const inY = vh - enterAt;
        if (fade) {
          lines.push(make(`left:0;right:0;top:${inY - fade / 2}px;height:${fade}px;background:${IN}22`));
          lines.push(make(`left:0;right:0;top:${exitAt - fade / 2}px;height:${fade}px;background:${OUT}22`));
        }
        lines.push(make(`left:0;right:0;top:${inY}px;border-top:1px dashed ${IN}`));
        lines.push(make(`right:4px;top:${inY + 3 + row * 18}px;${label(IN)}`, `enter: top of ${which}`));
        lines.push(make(`left:0;right:0;top:${exitAt}px;border-top:1px dashed ${OUT}`));
        lines.push(make(`right:4px;top:${exitAt - 19 - row * 18}px;${label(OUT)}`, `exit: bottom of ${which}`));
        row++;
      }
    }

    for (const [scene, { box, badge }] of boxes) {
      if (!scenes.includes(scene)) {
        box.remove();
        badge.remove();
        boxes.delete(scene);
      }
    }
    scenes.forEach((scene, i) => {
      let entry = boxes.get(scene);
      if (!entry) {
        entry = {
          box: make("border:1px solid #fff6;border-radius:2px"),
          badge: make(`${label("#fff")}`),
        };
        boxes.set(scene, entry);
      }
      const r = scene.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < vh;
      entry.box.style.display = entry.badge.style.display = visible ? "" : "none";
      if (!visible) return;
      Object.assign(entry.box.style, {
        left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
      });
      const inView = parseFloat(getComputedStyle(scene).getPropertyValue("--pt-in-view"));
      const triggered = scene.matches(".pt-frame--triggered, pt-frame[triggered]");
      entry.badge.textContent =
        `frame ${i + 1}${triggered ? " (triggered)" : ""} · in view ${Number.isFinite(inView) ? inView.toFixed(2) : "1"}`;
      Object.assign(entry.badge.style, {
        left: `${Math.max(r.left, 0) + 4}px`,
        top: `${Math.min(Math.max(r.top, 0), r.bottom - 20) + 4}px`,
        opacity: inView > 0 ? "1" : "0.6",
      });
    });

    raf = requestAnimationFrame(frame);
  };

  const onResize = () => {
    px = new Map();
    lineKey = "";
  };
  addEventListener("resize", onResize);
  let raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("resize", onResize);
    overlay.remove();
  };
}

if (typeof globalThis !== "undefined" && globalThis.portamento) {
  globalThis.portamento.showMarkers = showMarkers;
}

// <html data-pt-markers> or ?pt-markers turns them on without any code.
if (
  typeof document !== "undefined" &&
  (document.documentElement.hasAttribute("data-pt-markers") ||
    /[?&]pt-markers(=|&|$)/.test(location.search))
) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => showMarkers(), { once: true });
  } else {
    showMarkers();
  }
}
