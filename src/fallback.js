/**
 * Optional fallback for browsers without CSS scroll-driven animations.
 *
 * Toggles `data-pt-in-view="true|false"` on every `.pt-section` or `<pt-section>`, so
 * `--pt-in-view` (and the opacity of `.pt-layer--fixed`) still works.
 * Animations on `.pt-anim` are not polyfilled: those elements just stay in
 * their resting state.
 *
 * Does nothing in browsers that support scroll-driven animations.
 *
 * @param {object} [options]
 * @param {ParentNode} [options.root=document] Where to look for sections.
 * @param {string} [options.rootMargin="-50% 0px"] IntersectionObserver
 *   rootMargin. The default treats a section as "in view" while it crosses
 *   the middle of the viewport, matching the CSS path.
 * @returns {() => void} Cleanup function that stops observing.
 */
export function initScrollFallback({
  root = document,
  rootMargin = "-50% 0px",
} = {}) {
  if (
    typeof window === "undefined" ||
    !("IntersectionObserver" in window) ||
    CSS.supports("animation-timeline: view()")
  ) {
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.dataset.ptInView = String(entry.isIntersecting);
      }
    },
    { rootMargin },
  );

  for (const section of root.querySelectorAll(".pt-section, pt-section")) {
    observer.observe(section);
  }

  return () => observer.disconnect();
}
