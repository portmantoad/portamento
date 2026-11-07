/**
 * Fallback for browsers that can't run the CSS-only path: section fades via
 * IntersectionObserver, and `--pt-stack-below` via matchMedia where there are
 * no container style queries. Does nothing where the CSS works. Returns a
 * cleanup function.
 */
export function initScrollFallback(options?: {
  /** Where to look for sections. Default `document`. */
  root?: ParentNode;
  /** Force one rootMargin for every section instead of reading `--pt-trigger-inset`. */
  rootMargin?: string;
}): () => void;
