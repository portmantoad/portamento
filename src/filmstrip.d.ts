/** What a filmstrip takes: on <pt-filmstrip> as attributes (kebab-case), or as options. */
export interface FilmstripOptions {
  /** The image: frames stacked top to bottom, or in a 2D sprite grid when `columns` > 1. */
  src?: string;
  /** How many frames the image holds (1). */
  frames?: number | string;
  /** Columns in a 2D sprite grid (1 = vertical strip). Rows = ceil(frames / columns). */
  columns?: number | string;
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
  /** With scrub, the timeline (defaults to `--pt-scene` inside a pinned layer, else its own pass). */
  scrubTimeline?: string;
  /**
   * The frames in a random order with nothing repeating: every transition
   * between two frames happens once a loop (5 frames: a loop of 20). On, or a
   * seed for a different order.
   */
  shuffle?: boolean | number | string;
  /**
   * Flipbook-style per-step frame misalignment (subtle x/y nudge + rotation)
   * on a prime-length cycle so it doesn't repeat in lockstep with frames.
   * `true` = default strength (`1`), or pass a number to scale (e.g. `0.5`, `2`).
   */
  jitter?: boolean | number | string;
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
