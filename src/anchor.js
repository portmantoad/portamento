// Keeps the reader's place when the window width changes. Docs: README.md.
const CANDIDATES = [
  ".pt-layer:not(.pt-layer--pinned, .pt-layer--overlap, .pt-anim)",
  "pt-layer:not([pinned], [overlap], .pt-anim)",
  ".pt-row", "pt-row",
  ".pt-frame", "pt-frame",
].join(", ");

export function keepPlaceOnResize({ root = document } = {}) {
  if (typeof window === "undefined") return () => {};
  const html = document.documentElement;
  const ownAnchoring = html.style.overflowAnchor;
  html.style.overflowAnchor = "none";

  let place = null;
  let width = window.innerWidth;
  let timer = 0;
  let ignoreScrollUntil = 0;
  let resizingUntil = 0;

  const remember = () => {
    const target = window.innerHeight * 0.35;
    let best = null;
    let bestDist = Infinity;
    for (const el of root.querySelectorAll(CANDIDATES)) {
      const r = el.getBoundingClientRect();
      if (r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) continue;
      // Prefer the element whose top edge is closest to the upper-middle of the screen
      const dist = Math.abs(r.top - target);
      if (dist < bestDist) {
        bestDist = dist;
        best = { el, offset: r.top };
      }
    }
    place = best;
  };

  const restore = () => {
    if (!place?.el.isConnected || window.scrollY < 2) return;
    const by = place.el.getBoundingClientRect().top - place.offset;
    if (Math.abs(by) >= 0.5) {
      ignoreScrollUntil = performance.now() + 300;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollBy({ top: by, behavior: "instant" });
      html.style.scrollBehavior = prev;
    }
  };

  const onScroll = () => {
    if (performance.now() < ignoreScrollUntil) return;
    clearTimeout(timer);
    timer = setTimeout(remember, 150);
  };
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    const now = performance.now();
    ignoreScrollUntil = now + 300;
    resizingUntil = now + 300;
    clearTimeout(timer);
    restore();
  };

  // ResizeObserver runs right before paint (after CSS layout and sibling
  // ResizeObservers like <pt-text>/<pt-surface>), catching same-frame reflows.
  let ro = null;
  if (typeof ResizeObserver !== "undefined" && document.body) {
    ro = new ResizeObserver(() => {
      if (window.innerWidth !== width) {
        onResize();
      } else if (performance.now() < resizingUntil) {
        restore();
      }
    });
    ro.observe(document.body);
  }

  remember();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  return () => {
    ro?.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    clearTimeout(timer);
    html.style.overflowAnchor = ownAnchoring;
  };
}
