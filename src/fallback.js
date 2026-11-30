// Fallbacks for browsers without scroll timelines, style queries, or tan(). Docs: README.md.
export function initFallback({ root = document, rootMargin } = {}) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    return () => {};
  }

  const hasTimelines = CSS.supports("animation-timeline: view()");
  const hasStyleQueries = supportsStyleQueries();
  const hasTriggeredCss = hasTimelines && hasStyleQueries && supportsAnimatedStyleQueries();
  const cleanups = [];

  if (!hasStyleQueries) cleanups.push(stackFallback(root));
  if (!CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))")) cleanups.push(fullWidthFallback(root));
  if (!hasTriggeredCss) {
    const selector = hasTimelines
      ? ".pt-scene--triggered, pt-scene[triggered]"
      : ".pt-scene, pt-scene";
    cleanups.push(inViewFallback(root, selector, rootMargin));
  }

  return () => cleanups.forEach((stop) => stop());
}

function inViewFallback(root, selector, rootMargin) {
  const observers = new Map();
  const observerFor = (margin) => {
    if (!observers.has(margin)) {
      observers.set(
        margin,
        new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              entry.target.dataset.ptInView = String(entry.isIntersecting);
            }
          },
          { rootMargin: margin },
        ),
      );
    }
    return observers.get(margin);
  };

  for (const scene of root.querySelectorAll(selector)) {
    observerFor(rootMargin ?? triggerToRootMargin(scene)).observe(scene);
  }

  return () => {
    for (const observer of observers.values()) observer.disconnect();
  };
}

function stackFallback(root) {
  const queries = new Map(); // width -> [query, containers]
  const px = new Map();
  const containers = root.querySelectorAll(
    ".pt-frame, .pt-scene, .pt-row, .pt-grid, pt-frame, pt-scene, pt-row, pt-grid",
  );
  for (const container of containers) {
    const value = getComputedStyle(container).getPropertyValue("--pt-stack-below").trim();
    if (!value) continue;
    if (!px.has(value)) px.set(value, lengthToPx(value));
    const width = px.get(value);
    if (!(width > 0)) continue;
    if (!queries.has(width)) queries.set(width, [matchMedia(`(max-width: ${width}px)`), []]);
    queries.get(width)[1].push(container);
  }
  const stops = [];
  for (const [query, members] of queries.values()) {
    const sync = () => {
      for (const el of members) {
        el.toggleAttribute("data-pt-stacked", query.matches);
        if (el.matches(".pt-row, pt-row, .pt-grid, pt-grid")) {
          el.toggleAttribute("data-pt-unstacked", !query.matches);
        }
      }
    };
    sync();
    query.addEventListener("change", sync);
    stops.push(() => {
      query.removeEventListener("change", sync);
      for (const el of members) {
        el.removeAttribute("data-pt-stacked");
        el.removeAttribute("data-pt-unstacked");
      }
    });
  }
  return () => stops.forEach((stop) => stop());
}

function fullWidthFallback(root) {
  const queries = new Map();
  const px = new Map();
  for (const layer of root.querySelectorAll(".pt-layer, pt-layer")) {
    const value = getComputedStyle(layer).getPropertyValue("--pt-full-width-below").trim();
    if (!value) continue;
    if (!px.has(value)) px.set(value, lengthToPx(value));
    const width = px.get(value);
    if (!(width > 0)) continue;
    if (!queries.has(width)) queries.set(width, [matchMedia(`(max-width: ${width}px)`), []]);
    queries.get(width)[1].push(layer);
  }
  const stops = [];
  for (const [query, layers] of queries.values()) {
    const sync = () => layers.forEach((layer) => layer.toggleAttribute("data-pt-full-width", query.matches));
    sync();
    query.addEventListener("change", sync);
    stops.push(() => {
      query.removeEventListener("change", sync);
      layers.forEach((layer) => layer.removeAttribute("data-pt-full-width"));
    });
  }
  return () => stops.forEach((stop) => stop());
}

function lengthToPx(value) {
  value = value.trim();
  if (!value) return 0;
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;height:0;width:${value}`;
  document.body.append(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px;
}

function triggerToRootMargin(scene) {
  const style = getComputedStyle(scene);
  const margin = (name) => {
    const match = /^(-?[\d.]+)(d?vh|svh|lvh|px)?$/.exec(style.getPropertyValue(name).trim());
    if (!match) return "-50%";
    const [, number, unit] = match;
    return `${-parseFloat(number)}${unit === "px" ? "px" : "%"}`;
  };
  return `${margin("--_pt-exit-at")} 0px ${margin("--_pt-enter-at")} 0px`;
}

function supportsStyleQueries() {
  const style = document.createElement("style");
  style.textContent =
    "@container style(--pt-probe: 1) { .pt-probe { --pt-probe-ok: 1; } }";
  const parent = document.createElement("div");
  parent.style.setProperty("--pt-probe", "1");
  const child = parent.appendChild(document.createElement("div"));
  child.className = "pt-probe";
  document.head.append(style);
  document.documentElement.append(parent);
  const ok = getComputedStyle(child).getPropertyValue("--pt-probe-ok").trim() === "1";
  parent.remove();
  style.remove();
  return ok;
}

// Tests whether a keyframe animation setting a custom property actually flips
// a container style query (Firefox/Gecko 160 supports both separately, but
// doesn't trigger @container style() from an animated custom property).
function supportsAnimatedStyleQueries() {
  const style = document.createElement("style");
  style.textContent =
    "@property --_pt-sq { syntax: \"<number>\"; inherits: true; initial-value: 0; }" +
    "@keyframes pt-sq-probe { from, to { --_pt-sq: 1; } }" +
    ".pt-sq-p { --_pt-sq: 0; animation: pt-sq-probe 1s linear both; }" +
    "@container style(--_pt-sq: 1) { .pt-sq-c { --_pt-sq-ok: 1; } }";
  const parent = document.createElement("div");
  parent.className = "pt-sq-p";
  const child = parent.appendChild(document.createElement("div"));
  child.className = "pt-sq-c";
  document.head.append(style);
  document.documentElement.append(parent);
  const ok = getComputedStyle(child).getPropertyValue("--_pt-sq-ok").trim() === "1";
  parent.remove();
  style.remove();
  return ok;
}
