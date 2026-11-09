/**
 * Draws each section's trigger lines (where its top brings it into view and
 * its bottom takes it out), the band its scroll-linked fade runs over, and a
 * badge with its live `--pt-in-view`. For building pages; it runs a frame
 * loop while on. `<html data-pt-markers>` or `?pt-markers` in the URL turns
 * it on without calling this. Returns a function that removes the markers.
 */
export function showMarkers(options?: { root?: ParentNode }): () => void;
