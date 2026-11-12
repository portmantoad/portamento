import type { Scribble } from "./strokes.js";

/** A step of the type scale (portamento/typography.css). */
export type TypeSize = "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl";

export interface TextOptions {
  /** Font size and line-height from the type scale. */
  size?: TypeSize;
  /** Grid lines added to the line-height (a number, or "+2"); 2 with lines, else 0. */
  leading?: number | string;
  /**
   * Strokes behind each line: hand-drawn strokes ("marker", "watercolor",
   * "pen"), a brush drawn in code ("dry-marker", "crayon", "felt-pen"),
   * masking tape ("tape") or torn paper ("paper"),
   * a pack of your own ("pack:" and its folder), a Procreate .brush or
   * .brushset URL, or "images" (with `images`).
   */
  lines?: "marker" | "watercolor" | "pen" | "dry-marker" | "crayon" | "felt-pen" | "tape" | "paper" | "images" | (string & {}) | boolean;
  /**
   * A surface behind the whole passage: a brush drawn in code (a dry-marker
   * box, the default, is marker strokes stacked down it; a felt-pen box is
   * scribbled in), tape or paper, a brush file, or hand-drawn strokes or
   * images (picked by proportion). Painted to fit, once near the screen.
   */
  box?: "marker" | "watercolor" | "pen" | "dry-marker" | "crayon" | "felt-pen" | "tape" | "paper" | "images" | (string & {}) | boolean;
  /** A box's padding: a step of the spacing scale, a number of em, or "none" ("base"). */
  pad?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl" | "9xl" | "10xl" | "none" | number;
  /**
   * Which paper for lines="paper" and box="paper": a blank sheet rendered with
   * patina ("white", "cream", "newsprint", "kraft", "washi", "watercolor",
   * "recycled", "black"); white unless said.
   */
  paper?: "white" | "cream" | "newsprint" | "kraft" | "washi" | "watercolor" | "recycled" | "black";
  /** How the paper's edges were made: torn (the default) or cut with scissors. */
  edge?: "cut" | "torn";
  /** The lines' own colour, paper and edge, over `color`, `paper` and `edge` (which go to both). */
  linesColor?: string;
  linesPaper?: TextOptions["paper"];
  linesEdge?: TextOptions["edge"];
  /** The box's own colour, paper and edge, likewise. */
  boxColor?: string;
  boxPaper?: TextOptions["paper"];
  boxEdge?: TextOptions["edge"];
  /** Image strokes: URLs, as a list or space-separated. */
  images?: string | string[];
  /** Which brush in a .brushset (by name); the first if not given. */
  pick?: string;
  /** The strokes' colour (white). */
  color?: string;
  /** The brush's own thickness, as a share of the line's height; overrides the brush's. */
  brushSize?: number;
  /** How a brush thinner than the line fills it in ("auto"). */
  scribble?: Scribble | "auto" | "mixed";
  /** How much of each line behind the text to ink, 0–1 (0.92). */
  coverage?: number;
  /** The same seed paints the same strokes (1). */
  seed?: number;
  /** How each line's stroke comes in as it scrolls into view ("wipe"). */
  reveal?: "wipe" | "fade" | "draw" | "none" | false;
  /** How many pieces "draw" cuts a stroke into, about (24). */
  pieces?: number;
  /** Indent lines now and then by this many em a step (0). */
  stagger?: number;
  /** A baseline grid to snap to (the element's --pt-grid). */
  grid?: string | number;
  /** Room beside the text, in em ("auto": as much as above). */
  padX?: number | "auto";
  /** "touch" (lines' strokes meet), or room above and below the text, in em. */
  padY?: number | "touch";
  /** Show the text only where the ink has arrived (true). */
  clipText?: boolean;
  /** How many lines back a stroke isn't reused (3). */
  avoid?: number;
}

/** Every option `text()` takes (as `<pt-text>` attributes, kebab-case). */
export const TEXT_KEYS: readonly (keyof TextOptions)[];

/**
 * Puts an element on the type scale with strokes behind its lines, as
 * `<pt-text>` does. Strokes with the same source and look are one set for
 * the page: painted once, and not repeated from one element to the next.
 */
export function text(
  element: HTMLElement,
  options?: TextOptions,
): { update(options?: TextOptions): void; destroy(): void };

/** Defines <pt-text>. Runs automatically on import. */
export function defineText(): void;

/** The packs built in, by name. */
export const BUILT_IN_PACKS: readonly ["marker", "watercolor", "pen"];

/**
 * Where the built-in packs are served from, if not beside portamento's own
 * files (a URL ending in "/" holding the folders in node_modules/portamento/packs).
 */
export function setPackBase(url: string): void;

declare global {
  interface HTMLElementTagNameMap {
    "pt-text": HTMLElement;
  }
}
