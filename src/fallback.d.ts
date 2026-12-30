/**
 * Fallbacks for browsers without scroll timelines, container style queries, or
 * `tan()`/`atan2()`, and re-attaches scroll animations to named view timelines
 * that Safari drops while a page loads. Does nothing where the CSS path works.
 * Returns a cleanup function.
 */
export function initFallback(options?: {
  /** Where to look for scenes, frames, rows, grids, and layers. Default `document`. */
  root?: ParentNode;
  /**
   * Scroll container passed as `IntersectionObserver`'s `root` when the
   * in-view fallback runs. When omitted, a scrollable `root` element
   * (`overflow: auto | scroll | overlay`) is used automatically, falling back
   * to the viewport (`null`). Pass `null` to force the viewport.
   */
  scrollRoot?: Element | Document | null;
  /** Force one rootMargin for every scene instead of reading `--pt-enter-at` / `--pt-exit-at`. */
  rootMargin?: string;
}): () => void;
