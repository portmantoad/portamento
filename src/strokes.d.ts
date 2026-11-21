/** One stroke a line can be given. */
export interface Stroke {
  id: number | string;
  /** width ÷ height */
  ratio: number;
  /** the image's height in px */
  height: number;
  /** how many px of each end are brushy and don't stretch */
  left: number;
  right: number;
  /** the image's URL (a surface painted to fit is painted the first time it's asked for) */
  url(): Promise<string>;
  /** where the ink is in the image, in px: the first and last columns and rows at least a fifth inked */
  ink: { left: number; right: number; top: number; bottom: number };
  /**
   * a pack's stroke with sharper copies ("scales" in its pack.json): the
   * image for a line shown `need` device px tall, and its scale against
   * `height` (1 for the stroke's own)
   */
  sharp?(need: number): Promise<{ url: string; scale: number }>;
}

/** A live box, mounted by a box maker: it follows its element as it's resized. */
export interface LiveBox {
  /** how far past the element (CSS px) its surface reaches, all round: the line it's in is that much bigger */
  margin: number;
  /** names it (`data-stroke`) */
  id?: string;
  /** resolves once it's first painted */
  ready: Promise<void>;
  /** the element's padding box is now this size (CSS px), its line height `unit`: called as it resizes, in the same frame */
  resize(width: number, height: number, unit: number): void;
  destroy(): void;
}

/** A box maker: a stroke painted to fit a box, or (with `mount`) a live box that follows its element. */
export interface BoxMaker {
  box: true;
  /**
   * a live box in `line` (the element's padding box, `margin` bigger all round once it says): one that
   * follows the element as it's resized, in the same frame, without stretching or being painted again.
   * Used instead of `fit` when a maker has both
   */
  mount?(line: HTMLElement, options: { unit: number; variant?: number }): LiveBox;
  /** a stroke for a box this size (CSS px; `unit` is the line height); `variant` paints a different one */
  fit(width: number, height: number, unit: number, variant?: number): Stroke;
}

/**
 * A pack of strokes made ahead of time: `url` is its folder (with a
 * pack.json) or the manifest. The manifest gives a sprite, each stroke a
 * `height`-px row as wide as its entry in `widths` (or `files`, one image
 * each), and `cap`, the share of the height at each end that shouldn't
 * stretch. With `color`, each stroke is used as a shape and filled with it.
 */
export function packStrokes(url: string, options?: { color?: string }): Promise<Stroke[]>;

/**
 * Strokes from images you have: URLs, or { src, cap } where cap is how much
 * of each end, as a share of the image's height, shouldn't stretch (0.12).
 */
export function imageStrokes(
  images: Array<string | { src: string; cap?: number }>,
  options?: { cap?: number },
): Promise<Stroke[]>;

/**
 * Puts a stroke behind each line of the element's text, and again whenever
 * it changes size. Returns a function that takes them away.
 */
export function strokeText(
  element: HTMLElement,
  options: {
    /** a set of strokes; with `box`, a box maker (tapeBoxes, paperBoxes) too */
    strokes: Stroke[] | BoxMaker;
    /** one surface over the whole element (its padding box), not one per line */
    box?: boolean;
    /** with a box maker, a different box at the same size */
    variant?: number;
    /** room beside each line's text, in em; "auto" (the default) matches the room above it */
    padX?: number | "auto";
    /**
     * "touch" (the default): each line's ink fills its line-height, so lines'
     * strokes touch; or room above and below the text, in em
     */
    padY?: number | "touch";
    /**
     * indent lines now and then by this many em a step (up to three steps,
     * never past the edge nor more than a fifth of the width), text and
     * stroke together; 0 (the default) for none. Needs clipText.
     */
    stagger?: number;
    /**
     * a baseline grid (a CSS length, or px; by default the element's
     * --pt-grid, which portamento/typography.css sets to 0.25rem): the room
     * beside the text and the indents are whole grid steps, the ink starts
     * and ends on gridlines (from the content edge), and touching strokes
     * meet exactly at the line boxes. "none" or 0 for none.
     */
    grid?: string | number;
    /**
     * the strokes the lines just before this element used (or a promise of
     * them), so elements sharing one set don't repeat from one to the next
     */
    before?: () => Stroke[] | Promise<Stroke[]>;
    /** how many lines back a stroke isn't reused (3) */
    avoid?: number;
    /**
     * bring each line's stroke in as it scrolls into view: "wipe" (the
     * default) uncovers it left to right, "fade" fades it in
     */
    reveal?: "wipe" | "fade" | false;
    /** show the text only where the ink has arrived (true; only while a reveal runs) */
    clipText?: boolean;
    /**
     * a CSS filter for the text (such as portamento/text's `inkFilter`), asked
     * for at each layout: it goes on each line's copy of the text, not on the
     * strokes, and the lines then always carry copies
     */
    ink?: () => string;
  },
): (() => void) & {
  /** the strokes each line has now */
  strokes(): Stroke[];
  /** resolves once the lines first have their strokes */
  ready: Promise<void>;
};
