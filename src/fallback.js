// For browsers without scroll timelines or style queries. Docs: README.md.
export function initScrollFallback({ root = document, rootMargin } = {}) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    return () => {};
  }

  const hasTimelines = CSS.supports("animation-timeline: view()");
  const hasStyleQueries = supportsStyleQueries();
  const cleanups = [];

  if (!hasStyleQueries) cleanups.push(stackFallback(root));
  if (!CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))")) cleanups.push(fullWidthFallback(root));
  if (!(hasTimelines && hasStyleQueries)) {
    const selector = hasTimelines
      ? ".pt-section--timed, pt-section[timed]"
      : ".pt-section, pt-section";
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

  for (const section of root.querySelectorAll(selector)) {
    observerFor(rootMargin ?? insetToRootMargin(section)).observe(section);
  }

  return () => {
    for (const observer of observers.values()) observer.disconnect();
  };
}

function stackFallback(root) {
  const queries = new Map(); // width -> [query, groups]
  const px = new Map(); // the value as written -> px, so each is measured once
  const groups = root.querySelectorAll(
    ".pt-group, .pt-section, .pt-row, pt-group, pt-section, pt-row",
  );
  for (const group of groups) {
    const value = getComputedStyle(group).getPropertyValue("--pt-stack-below").trim();
    if (!value) continue;
    if (!px.has(value)) px.set(value, lengthToPx(value));
    const width = px.get(value);
    if (!(width > 0)) continue;
    if (!queries.has(width)) queries.set(width, [matchMedia(`(max-width: ${width - 0.02}px)`), []]);
    queries.get(width)[1].push(group);
  }
  const stops = [];
  for (const [query, members] of queries.values()) {
    const sync = () => {
      for (const group of members) {
        group.toggleAttribute("data-pt-stacked", query.matches);
        // rows stack at 900px by default; this lets one stay side by side below that
        if (group.matches(".pt-row, pt-row")) group.toggleAttribute("data-pt-unstacked", !query.matches);
      }
    };
    sync();
    query.addEventListener("change", sync);
    stops.push(() => {
      query.removeEventListener("change", sync);
      for (const group of members) {
        group.removeAttribute("data-pt-stacked");
        group.removeAttribute("data-pt-unstacked");
      }
    });
  }
  return () => stops.forEach((stop) => stop());
}

// Without tan() the CSS can't compare --pt-full-width-below with the window;
// mark each layer below it instead.
function fullWidthFallback(root) {
  const queries = new Map(); // width -> [query, layers]
  const px = new Map(); // the value as written -> px, so each is measured once
  for (const layer of root.querySelectorAll(".pt-layer, pt-layer")) {
    const value = getComputedStyle(layer).getPropertyValue("--pt-full-width-below").trim();
    if (!value) continue;
    if (!px.has(value)) px.set(value, lengthToPx(value));
    const width = px.get(value);
    if (!(width > 0)) continue;
    if (!queries.has(width)) queries.set(width, [matchMedia(`(max-width: ${width - 0.02}px)`), []]);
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

function insetToRootMargin(section) {
  const style = getComputedStyle(section);
  const margin = (name) => {
    const match = /^(-?[\d.]+)(d?vh|svh|lvh|px)?$/.exec(style.getPropertyValue(name).trim());
    if (!match) return "-50%";
    const [, number, unit] = match;
    return `${-parseFloat(number)}${unit === "px" ? "px" : "%"}`;
  };
  return `${margin("--_pt-inset-top")} 0px ${margin("--_pt-inset-bottom")} 0px`;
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
