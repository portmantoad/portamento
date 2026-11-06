/**
 * Optional fallback for browsers that can't run the CSS-only path.
 *
 * Toggles `data-pt-in-view="true|false"` on sections, so `--pt-in-view`
 * (and the opacity of `.pt-layer--pinned` / `.pt-fade`) still works:
 *   - every section, in browsers without scroll-driven animations;
 *   - timed sections (`.pt-section--timed`, `<pt-section timed>`), in
 *     browsers that have scroll-driven animations but not container style
 *     queries.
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
  const hasStyleQueries = hasTimelines && supportsStyleQueries();
  if (hasTimelines && hasStyleQueries) return () => {};

  const selector = hasTimelines
    ? ".pt-section--timed, pt-section[timed]"
    : ".pt-section, pt-section";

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
