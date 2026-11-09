/**
 * Keeps the reader's place when the window width changes: whatever was in
 * the middle of the screen stays there, though the layout above it changes
 * height. Returns a function that stops it.
 */
export function keepPlaceOnResize(options?: { root?: ParentNode }): () => void;
