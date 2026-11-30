/** A step of the type scale (portamento/typography.css). */
export type TypeSize = "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl";
export type SpaceStep = "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "8xl" | "9xl" | "10xl";
export type PaperStock = "white" | "cream" | "newsprint" | "kraft" | "washi" | "watercolor" | "recycled" | "black";
export type PaperSource = "paper" | `paper:${PaperStock}`;

export interface TextOptions {
  /** Font size and line-height from the type scale. */
  size?: TypeSize;
  /** Grid lines added to the line-height (a number, or `"+2"`); 2 with `strokes`, else 0. */
  leading?: number | string;
  /**
   * Strokes behind each line: hand-drawn packs (`"marker"`, `"watercolor"`, `"pen"`),
   * masking tape (`"tape"`), torn/cut paper (`"paper"`, `"paper:kraft"`, …),
   * custom pack (`"pack:…"`), or `"images"` (with `images`).
   */
  strokes?: "marker" | "watercolor" | "pen" | "tape" | PaperSource | "images" | `pack:${string}` | boolean;
  /** How paper edges are made when `strokes` is paper: `"torn"` (default) or `"cut"`. */
  edge?: "cut" | "torn";
  /** Image strokes: URLs, as a list or space-separated. */
  images?: string | string[];
  /** Recolours strokes, tape, or paper keeping its texture. */
  color?: string;
  /** Seed for deterministic tape/paper generation (default 1). */
  seed?: number;
  /** Printed ink filter: `true` (strength 1), a strength number, or `"none"`. */
  ink?: boolean | number | "" | "none";
  /** Scroll-driven reveal for line strokes (`"wipe"`, `"fade"`, `"none"`, or `false`). Default `"wipe"`. */
  reveal?: "wipe" | "fade" | "none" | false;
  /** Indent lines intermittently by this many em per step (default 0). */
  stagger?: number;
  /** Baseline grid to snap to (defaults to `--pt-grid`). */
  grid?: string | number;
  /** Horizontal overhang beside each line's text, in em (`"auto"` default). */
  overhangX?: number | "auto";
  /** Vertical overhang: `"touch"` (default) or room above/below in em. */
  overhangY?: number | "touch";
  /** Uncover text with the stroke reveal (default `true`). */
  clipText?: boolean;
  /** How many previous lines a stroke isn't reused (default 3). */
  avoid?: number;
}

export interface SurfaceOptions {
  /**
   * Block surface behind the passage: torn/cut paper (`"paper"`, `"paper:kraft"`, …; default `"paper"`),
   * masking tape (`"tape"`), or `"images"` (with `images`).
   */
  kind?: PaperSource | "tape" | "images" | boolean;
  /** How paper edges are made: `"torn"` (default) or `"cut"`. */
  edge?: "cut" | "torn";
  /** Padding from the spacing scale, an em number, or `"none"`. Default `"base"`. */
  pad?: SpaceStep | "none" | number;
  /** Optional font size and line-height from the type scale. */
  size?: TypeSize;
  /** Grid lines added to the line-height (default 0). */
  leading?: number | string;
  /** Image surfaces: URLs, as a list or space-separated. */
  images?: string | string[];
  /** Recolours tape or paper keeping its texture. */
  color?: string;
  /** Seed for deterministic tape/paper generation (default 1). */
  seed?: number;
  /** Printed ink filter on the text inside the surface. */
  ink?: boolean | number | "" | "none";
  /** Scroll-driven reveal (`"wipe"`, `"fade"`, `"none"`, or `false`). Default `"wipe"`. */
  reveal?: "wipe" | "fade" | "none" | false;
  /** Baseline grid to snap to. */
  grid?: string | number;
  /** Uncover text with the surface reveal (default `true`). */
  clipText?: boolean;
}

export const TEXT_KEYS: readonly (keyof TextOptions)[];
export const SURFACE_KEYS: readonly (keyof SurfaceOptions)[];

export function text(
  element: HTMLElement,
  options?: TextOptions,
): { update(options?: TextOptions): void; destroy(): void };

export function surface(
  element: HTMLElement,
  options?: SurfaceOptions,
): { update(options?: SurfaceOptions): void; destroy(): void };

/** Defines <pt-text> and <pt-surface>. Runs automatically on import. */
export function defineText(): void;

export function inkFilter(fontSize: number, strength?: number): string;

export const BUILT_IN_PACKS: readonly ["marker", "watercolor", "pen"];

export function setPackBase(url: string): void;

declare global {
  interface HTMLElementTagNameMap {
    "pt-text": HTMLElement;
    "pt-surface": HTMLElement;
  }
}
