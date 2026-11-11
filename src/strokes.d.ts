/**
 * How a brush thinner than the line fills it in: two or three separate
 * strokes along it, stacked; rows back and forth along it; leaning passes up
 * and down; cursive loops; separate marks across it; or separate marks along
 * it.
 */
export type Scribble = "stacked" | "along" | "zigzag" | "loops" | "hatch" | "dashes";

/** A brush, ready to paint strokes with. Made by `brush()` or `loadBrushes()`. */
export interface Brush {
  name: string;
  settings: Readonly<Record<string, unknown>>;
  /** what share of its square the tip fills (its larger side) */
  extent: number;
  /** what share of its square the tip fills along the stroke */
  wide: number;
  /** what share of its square the tip fills across the stroke: the line's thickness */
  tall: number;
}

/** One stroke a line can be given. */
export interface Stroke {
  id: number;
  /** width ÷ height */
  ratio: number;
  /** the image's height in px */
  height: number;
  /** how many px of each end are brushy and don't stretch */
  left: number;
  right: number;
  /** the image's URL (painted strokes are painted the first time it's asked for) */
  url(): Promise<string>;
  /**
   * where the ink is in the image, in px: the first and last columns and rows
   * at least a fifth inked (for a painted stroke, a guess until it's painted)
   */
  ink: { left: number; right: number; top: number; bottom: number };
  /**
   * painted strokes only: the stroke cut into about `n` pieces (24) as the pen
   * made it, in order: each piece's image and box in the stroke's image, where
   * the pen started and ended in it, and when it's drawn (0 to 1), paced by
   * the ink it adds
   */
  film?(n?: number): Promise<Array<{
    url: string;
    box: [number, number, number, number];
    from: [number, number];
    to: [number, number];
    start: number;
    end: number;
  }>>;
}

export interface BrushOptions {
  name?: string;
  /** greyscale, white where the brush paints; none is a soft round tip */
  tip?: CanvasImageSource | null;
  /** greyscale paper or bristle texture, white where paint takes */
  grain?: CanvasImageSource | null;
  invertTip?: boolean;
  invertGrain?: boolean;
  /**
   * the brush's own thickness, as a share of the line's height (1). From 0.6
   * up it covers a line in one pass; below, it scribbles the line in
   */
  size?: number;
  /**
   * how it fills the line in: "auto" (stacked from size 0.25 up, along below),
   * a style, a list to pick from per stroke, or "mixed"
   */
  scribble?: Scribble | "auto" | "mixed" | Array<Scribble | "auto" | "mixed">;
  /**
   * how much of the line behind the text to ink, 0–1 (0.92): the brush goes
   * over the line again until it's covered, up to a few times
   */
  coverage?: number;
  /** gap between stamps, as a share of the tip's size (0.08) */
  spacing?: number;
  /** sideways wobble of each stamp, 0–1 */
  jitter?: number;
  /** random turn of each stamp, 0–1 (1 is any angle) */
  scatter?: number;
  /** how much stamps turn with the stroke's direction, 0–1 */
  follow?: number;
  /** start each stroke with the tip at a random angle */
  randomTurn?: boolean;
  /** squash of the tip across the stroke, 0.1–1 */
  roundness?: number;
  sizeJitter?: number;
  opacityJitter?: number;
  /** how thin the ends get, 0–1 (0.4) */
  taper?: number;
  /** how faint the ends get, 0–1 */
  endOpacity?: number;
  /** how much the grain shows, 0–1 (0.5) */
  grainDepth?: number;
  /** the grain's size; 1 is about twice the stroke's height */
  grainScale?: number;
  /**
   * the grain stays put on the paper, so every mark shows the same texture
   * (false: it falls anew with each mark, so marks fill each other's gaps)
   */
  grainFixed?: boolean;
}

/** The built-in brushes: drawn in code, no files. */
export const BUILT_IN_BRUSHES: readonly ["dry-marker", "crayon", "felt-pen"];

/**
 * A built-in brush: "dry-marker" (a dry chisel marker, one pass), "crayon"
 * (two or three strokes stacked) or "felt-pen" (a felt pen that scribbles).
 */
export function builtInBrush(name: "dry-marker" | "crayon" | "felt-pen"): Brush;

/** A brush from a tip and grain image and how it's stamped, whatever program it came from. */
export function brush(options?: BrushOptions): Brush;

/** The brushes in a Procreate .brush or .brushset (a URL, Blob or ArrayBuffer). */
export function loadBrushes(source: string | URL | Blob | ArrayBuffer): Promise<Brush[]>;

/**
 * The strokes a brush paints: `steps` lengths from `shortest` to `longest`
 * (width ÷ height), `variants` different strokes at each.
 */
export function brushStrokes(
  brush: Brush,
  options?: {
    /** px; the strokes scale to the lines, so this is their resolution (96) */
    height?: number;
    color?: string;
    shortest?: number;
    longest?: number;
    steps?: number;
    variants?: number;
    /** the same seed paints the same strokes */
    seed?: number;
    /** overrides the brush's size */
    size?: number;
    /** overrides the brush's scribble */
    scribble?: Scribble | "auto" | "mixed" | Array<Scribble | "auto" | "mixed">;
    /** overrides the brush's coverage */
    coverage?: number;
  },
): Stroke[];

/** A box maker: a stroke painted to fit a box. */
export interface BoxMaker {
  box: true;
  /** a stroke for a box this size (CSS px; `unit` is the line height); `variant` paints a different one */
  fit(width: number, height: number, unit: number, variant?: number): Stroke;
}

/**
 * Boxes a brush paints to fit, each kept for boxes within a few px of it: a
 * broad brush fills a box with marker strokes stacked down it, a pen
 * scribbles it in.
 */
export function brushBoxes(
  brush: Brush,
  options?: { color?: string; size?: number; scribble?: Scribble | "auto" | "mixed"; coverage?: number; seed?: number; scale?: number },
): BoxMaker;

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
    /** a set of strokes; with `box`, a box maker (brushBoxes) too */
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
     * default) uncovers it left to right, "fade" fades it in, "draw" draws it
     * as the pen made it (painted strokes; image strokes wipe)
     */
    reveal?: "wipe" | "fade" | "draw" | false;
    /** how many pieces "draw" cuts a stroke into, about (24) */
    pieces?: number;
    /** show the text only where the ink has arrived (true; only while a reveal runs) */
    clipText?: boolean;
  },
): (() => void) & {
  /** the strokes each line has now */
  strokes(): Stroke[];
  /** resolves once the lines first have their strokes */
  ready: Promise<void>;
};
