/** What a filmstrip takes: on <pt-filmstrip> as attributes (kebab-case), or as options. */
export interface FilmstripOptions {
  /** The image: the frames stacked top to bottom, each as tall as the image ÷ `frames`. */
  src?: string;
  /** How many frames the image holds (1). */
  frames?: number | string;
  /** Frames a second (10). */
  fps?: number | string;
  /** One frame's width ÷ height; worked out from the image if not given. */
  ratio?: number | string;
  /** "cover" fills the element (sized by you, or its positioned parent), cropped around the focus. */
  fit?: "contain" | "cover";
  /** With cover, the point that stays in view, 0 to 1 across (0.5). */
  focusX?: number | string;
  /** With cover, the point that stays in view, 0 to 1 down (0.5). */
  focusY?: number | string;
  /** The frames follow the scroll instead of the clock. */
  scrub?: boolean | "";
  /** With scrub, how many times it plays across the range (1). */
  loops?: number | string;
  /** With scrub, the part of the timeline it plays over (cover). */
  scrubRange?: string;
  /** With scrub, the timeline (its own pass through the screen; `--pt-group` in a pinned layer). */
  scrubTimeline?: string;
  /**
   * The frames in a new order each time round, each once a round and never
   * twice in a row (1 2 3 4 5, 2 4 1 3 5, 4 2 …): on, or a seed for a
   * different order.
   */
  shuffle?: boolean | number | string;
  /** The frame shown with reduced motion (0, the first). */
  still?: number | string;
}

/** Every option a filmstrip takes. */
export const FILMSTRIP_KEYS: readonly (keyof FilmstripOptions)[];

/**
 * Makes `node` a filmstrip: sets its image and frame shape, and pauses it
 * while it's off the screen. Returns `update(options)` and `destroy()`.
 */
export function filmstrip(node: HTMLElement, options?: FilmstripOptions): {
  update(options?: FilmstripOptions): void;
  destroy(): void;
};
