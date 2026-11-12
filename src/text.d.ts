/** A step of the type scale (portamento/typography.css). */
export type TypeSize = "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl";

export interface TextOptions {
  /** Font size and line-height from the type scale. */
  size?: TypeSize;
  /** Grid lines added to the line-height (a number, or "+2"); 2 with lines, else 0. */
  leading?: number | string;
  /**
   * Strokes behind each line: hand-drawn strokes ("marker", the default,
   * "watercolor", "pen"), masking tape ("tape") or torn paper ("paper"), a
   * pack of your own ("pack:" and its folder), or "images" (with `images`).
   */
  lines?: "marker" | "watercolor" | "pen" | "tape" | "paper" | "images" | `pack:${string}` | boolean;
  /**
   * A surface behind the whole passage: torn paper ("paper", the default) or
   * masking tape ("tape"), painted to fit once near the screen, or images
   * (picked by proportion). Not a pack (marker, watercolor, pen): those are
   * strokes for lines. Instead of lines, not as well: given both, the box is
   * used.
   */
  box?: "paper" | "tape" | "images" | boolean;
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
  /** Image strokes: URLs, as a list or space-separated. */
  images?: string | string[];
  /** Recolours the strokes (a pack's, as a shape filled with it), or the tape or paper keeping its texture. */
  color?: string;
  /** The same seed paints the same tape and paper (1). */
  seed?: number;
  /**
   * Printed ink: the text's edges nudged and spread unevenly, as type pressed
   * into paper, in its own colours, on any background. On (`true`, or the
   * bare attribute), or a strength (1; 1.5 heavier, 0.5 lighter). With lines
   * or a box it prints the text, not the strokes.
   */
  ink?: boolean | number | "" | "none";
  /**
   * WebGL effects on the text, for headlines: "aberration" (red and cyan
   * split off it), "fluid" (the letters carried on a curling flow), "mosh"
   * (torn into blocks as the page moves, as a datamosh; a keyframe puts it
   * back once the effect's gone). Several, space-separated. By default they're
   * strongest as the text comes onto the screen and goes off it, and gone in
   * between (`effectWhen`, `effectRest`). The text stays in the page to read
   * and select; without WebGL 2 or with reduced motion it's plain.
   */
  effect?: "aberration" | "fluid" | "mosh" | (string & {}) | "none";
  /** How strong the effects are (1). */
  intensity?: number;
  /**
   * What drives the effects, space-separated ("entering leaving"):
   * "entering" (strongest coming onto the screen, gone by `effectRest`),
   * "leaving" (building as it goes off), "scrolling" (the faster the page
   * moves, the stronger), "always".
   */
  effectWhen?: string;
  /** The band of the screen, from the top, where the text's middle rests with no effect ("30% 70%"). */
  effectRest?: string;
  /** How each line's stroke comes in as it scrolls into view ("wipe"). */
  reveal?: "wipe" | "fade" | "none" | false;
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

/**
 * The printed-ink filter for text set at `fontSize` px, as a CSS `filter`
 * value (`url(#…)`), made once per size and `strength` (1). For printing text
 * yourself, outside `<pt-text>`: put it on an element with nothing behind
 * its text.
 */
export function inkFilter(fontSize: number, strength?: number): string;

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
