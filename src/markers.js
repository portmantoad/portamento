// Debug markers: each section's trigger lines (where it comes into view and
// goes out of it), the band its scroll-linked fade runs over, and a badge with
// its live --pt-in-view. Off unless asked for: showMarkers(), or
// <html data-pt-markers>, or ?pt-markers in the URL. Docs: README.md.

const SECTIONS = ".pt-section, pt-section";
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

  // A length as written (50dvh, calc(…)) in px, measured once per value and
  // again on resize, since viewport units change with the window.
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;width:0";
  overlay.append(probe);
  let px = new Map();
  const toPx = (value) => {
    value = value.trim();
    if (!value) return 0;
    if (!px.has(value)) {
      // a height can't be negative, so measure -20dvh as 20dvh and flip it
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

  let lines = []; // [element, …] for the trigger lines, rebuilt when they change
  let lineKey = "";
  const boxes = new Map(); // section -> { box, badge }

  const frame = () => {
    const sections = [...root.querySelectorAll(SECTIONS)];
    const vh = innerHeight;

    // Trigger lines: sections that share a pair share the lines.
    const pairs = new Map(); // "top|bottom|fade" -> [section numbers]
    sections.forEach((section, i) => {
      const cs = getComputedStyle(section);
      const top = toPx(cs.getPropertyValue("--_pt-inset-top"));
      const bottom = toPx(cs.getPropertyValue("--_pt-inset-bottom"));
      const timed = section.matches(".pt-section--timed, pt-section[timed]");
      const fade = timed ? 0 : toPx(cs.getPropertyValue("--pt-fade-distance") || "40dvh");
      const key = `${Math.round(top)}|${Math.round(bottom)}|${Math.round(fade)}`;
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
        const [top, bottom, fade] = pair.split("|").map(Number);
        const which = numbers.length === 1 ? `section ${numbers[0]}` : `sections ${numbers.join(", ")}`;
        const inY = vh - bottom;
        // the fade bands, then the lines and their labels
        if (fade) {
          lines.push(make(`left:0;right:0;top:${inY - fade / 2}px;height:${fade}px;background:${IN}22`));
          lines.push(make(`left:0;right:0;top:${top - fade / 2}px;height:${fade}px;background:${OUT}22`));
        }
        lines.push(make(`left:0;right:0;top:${inY}px;border-top:1px dashed ${IN}`));
        // "in" labels below their line and "out" labels above, since with the
        // default inset both lines are the middle of the screen
        lines.push(make(`right:4px;top:${inY + 3 + row * 18}px;${label(IN)}`, `in: top of ${which}`));
        lines.push(make(`left:0;right:0;top:${top}px;border-top:1px dashed ${OUT}`));
        lines.push(make(`right:4px;top:${top - 19 - row * 18}px;${label(OUT)}`, `out: bottom of ${which}`));
        row++;
      }
    }

    // Each section's outline and badge, where it is now.
    for (const [section, { box, badge }] of boxes) {
      if (!sections.includes(section)) {
        box.remove();
        badge.remove();
        boxes.delete(section);
      }
    }
    sections.forEach((section, i) => {
      let entry = boxes.get(section);
      if (!entry) {
        entry = {
          box: make("border:1px solid #fff6;border-radius:2px"),
          badge: make(`${label("#fff")}`),
        };
        boxes.set(section, entry);
      }
      const r = section.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < vh;
      entry.box.style.display = entry.badge.style.display = visible ? "" : "none";
      if (!visible) return;
      Object.assign(entry.box.style, {
        left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
      });
      const inView = parseFloat(getComputedStyle(section).getPropertyValue("--pt-in-view"));
      const timed = section.matches(".pt-section--timed, pt-section[timed]");
      entry.badge.textContent =
        `section ${i + 1}${timed ? " (timed)" : ""} · in view ${Number.isFinite(inView) ? inView.toFixed(2) : "1"}`;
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
