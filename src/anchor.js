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

  const remember = () => {
    const middle = window.innerHeight / 2;
    let best = null;
    for (const el of root.querySelectorAll(CANDIDATES)) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top <= middle && r.bottom >= middle && (!best || r.height < best.height)) {
        best = { el, height: r.height, at: (middle - r.top) / r.height };
      }
    }
    place = best;
  };

  const restore = () => {
    if (!place?.el.isConnected || window.scrollY < 2) return;
    const r = place.el.getBoundingClientRect();
    const by = r.top + place.at * r.height - window.innerHeight / 2;
    if (Math.abs(by) >= 2) {
      ignoreScrollUntil = performance.now() + 250;
      window.scrollBy({ top: by, behavior: "instant" });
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
    ignoreScrollUntil = performance.now() + 250;
    clearTimeout(timer);
    // Run synchronously in the resize handler (before paint) so column snaps
    // and reflows don't flash 1 frame off before being pulled back.
    restore();
  };

  remember();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    clearTimeout(timer);
    html.style.overflowAnchor = ownAnchoring;
  };
}
