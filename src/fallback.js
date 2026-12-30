// Fallbacks for browsers without scroll timelines, style queries, or tan(). Docs: README.md.
export function initFallback({ root = document, scrollRoot, rootMargin } = {}) {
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
      ? ".pt-frame--triggered, pt-frame[triggered]"
      : ".pt-frame--scene, pt-frame[scene], .pt-frame--triggered, pt-frame[triggered]";
    const observerRoot = resolveObserverRoot(root, scrollRoot);
    cleanups.push(inViewFallback(root, selector, rootMargin, observerRoot));
  }
  if (hasTimelines) cleanups.push(rebindTimelines(root));

  return () => cleanups.forEach((stop) => stop());
}

// Safari 26–27 sometimes loses a named view timeline (e.g. --pt-scene) while
// the page loads: the animations that ask for it get a null timeline and an
// auto (zero) duration, so they sit at their end state and the scene loads
// looking fully scrolled through. Restarting the animations doesn't help (they
// miss the name again); declaring the name afresh on the frame that owns it
// does, and they pick the timeline back up.
function rebindTimelines(root) {
  const check = () => {
    const anims = root === document ? document.getAnimations() : root.getAnimations?.({ subtree: true }) ?? [];
    const owners = new Set();
    const seen = new Set();
    for (const anim of anims) {
      const target = anim.effect?.target;
      if (anim.timeline !== null || !anim.animationName || !target) continue;
      if (!getComputedStyle(target, anim.effect.pseudoElement || null).animationTimeline?.includes("--")) continue;
      for (let el = target; el && !seen.has(el); el = el.parentElement) {
        seen.add(el);
        const name = getComputedStyle(el).viewTimelineName;
        if (name && name !== "none") owners.add(el);
      }
    }
    if (!owners.size) return;
    const saved = [...owners].map((el) => [el, el.style.getPropertyValue("view-timeline-name"), el.style.getPropertyPriority("view-timeline-name")]);
    for (const [el] of saved) el.style.setProperty("view-timeline-name", "none", "important");
    for (const [el] of saved) getComputedStyle(el).viewTimelineName;
    for (const [el, value, priority] of saved) {
      if (value) el.style.setProperty("view-timeline-name", value, priority);
      else el.style.removeProperty("view-timeline-name");
    }
    for (const [el] of saved) getComputedStyle(el).viewTimelineName;
  };
  check();
  const frame = requestAnimationFrame(check); // before the first paint
  addEventListener("load", check);
  addEventListener("pageshow", check);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("load", check);
    removeEventListener("pageshow", check);
  };
}

function resolveObserverRoot(root, scrollRoot) {
  if (scrollRoot !== undefined) return scrollRoot;
  if (typeof Element !== "undefined" && root instanceof Element && isScrollContainer(root)) {
    return root;
  }
  return null;
}

function isScrollContainer(el) {
  const { overflowX, overflowY } = getComputedStyle(el);
  return /(auto|scroll|overlay)/.test(overflowX) || /(auto|scroll|overlay)/.test(overflowY);
}

function inViewFallback(root, selector, rootMargin, observerRoot) {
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
          { root: observerRoot, rootMargin: margin },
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
    ".pt-frame, .pt-row, pt-frame, pt-row",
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
        if (el.matches(".pt-row, pt-row")) {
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
