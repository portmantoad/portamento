/**
 * Optional fallback for browsers that can't run the CSS-only path.
 *
 * Toggles `data-pt-in-view="true|false"` on sections, so `--pt-in-view`
 * (and the opacity of `.pt-layer--pinned` / `.pt-fade`) still works:
 *   - every section, in browsers without scroll-driven animations;
 *   - timed sections (`.pt-section--timed`, `<pt-section timed>`), in
 *     browsers that have scroll-driven animations but not container style
 *     queries.
 * And, in browsers without container style queries, toggles
 * `data-pt-stacked` on groups and sections that set `--pt-stack-below`.
 * Where the CSS path works, this does nothing.
 *
 * Each section's trigger line comes from its `--pt-trigger-inset`, so it
 * matches the CSS. Animations on `.pt-anim` are not polyfilled: those
 * elements just stay in their resting state.
 *
 * @param {object} [options]
 * @param {ParentNode} [options.root=document] Where to look for sections.
 * @param {string} [options.rootMargin] Force one IntersectionObserver
 *   rootMargin for every section instead of reading --pt-trigger-inset.
 * @returns {() => void} Cleanup function that stops observing.
 */
export function initScrollFallback({ root = document, rootMargin } = {}) {
  if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
    return () => {};
  }

  const hasTimelines = CSS.supports("animation-timeline: view()");
  const hasStyleQueries = supportsStyleQueries();
  const cleanups = [];

  if (!hasStyleQueries) cleanups.push(stackFallback(root));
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

/**
 * --pt-stack-below without style queries: one matchMedia per group, which
 * sets data-pt-stacked while the viewport is narrower than the group's width.
 */
function stackFallback(root) {
  const stops = [];
  const groups = root.querySelectorAll(".pt-group, .pt-section, pt-group, pt-section");
  for (const group of groups) {
    const width = lengthToPx(getComputedStyle(group).getPropertyValue("--pt-stack-below"));
    if (!(width > 0)) continue;
    const query = matchMedia(`(max-width: ${width - 0.02}px)`);
    const sync = () => group.toggleAttribute("data-pt-stacked", query.matches);
    sync();
    query.addEventListener("change", sync);
    stops.push(() => {
      query.removeEventListener("change", sync);
      group.removeAttribute("data-pt-stacked");
    });
  }
  return () => stops.forEach((stop) => stop());
}

/** Any CSS length (px, rem, em…) → px, by measuring it. Without @property
 *  the computed value is just the text you wrote, so it has to be resolved. */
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

/**
 * --pt-trigger-inset (how far into the viewport) → rootMargin (how far to
 * grow the viewport), so 25dvh → "-25% 0px". Viewport units become
 * percentages, px stays px; anything else falls back to the middle line.
 */
function insetToRootMargin(section) {
  const inset = getComputedStyle(section).getPropertyValue("--_pt-inset").trim();
  const match = /^(-?[\d.]+)(d?vh|svh|lvh|px)?$/.exec(inset);
  if (!match) return "-50% 0px";
  const [, number, unit] = match;
  return `${-parseFloat(number)}${unit === "px" ? "px" : "%"} 0px`;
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
