import { SvelteComponent } from "svelte";
import type { Action } from "svelte/action";
import type { HTMLAttributes } from "svelte/elements";
import type { TextOptions } from "../text.js";
import type { FilmstripOptions } from "../filmstrip.js";
import type { GrainOptions } from "../grain.js";
import type {
  AnimOptions,
  GroupOptions,
  LayerOptions,
  Overlap,
  Responsive,
  RowOptions,
  SectionOptions,
} from "../types.js";

export type { AnimOptions, GroupOptions, LayerOptions, Overlap, RowOptions, SectionOptions };

type Base<Options> = Options &
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "class" | "style"> & {
    /** Element to render. */
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
    /** Follow the section's in-view state (adds `.pt-fade`). */
    fade?: boolean;
  };

/**
 * Layers take the animation options too (xStart, parallax, …), and then
 * animate themselves (they get `.pt-anim`).
 */
export type LayerProps = Base<LayerOptions & Omit<AnimOptions, "blend">> & {
  /** Pin to the viewport while the section is in view. */
  pinned?: boolean;
  /** Fill the nearest group or section instead of taking up space (adds `.pt-layer--overlap`). */
  overlap?: Overlap;
  /**
   * The content gets the layer's full height: children stretch, and
   * `height: 100%` inside works. For a layer with a height of its own, such as
   * an overlap layer. Adds `.pt-layer--stretch`.
   */
  stretch?: boolean;
  /**
   * The content keeps its own width, even wider than the layer, and alignX
   * places it: 1 pins its right edge to the layer's and the rest hangs out
   * to the left. `true` always (adds `.pt-layer--bleed`), or by width:
   * `"700:1 700:0"` bleeds below 700px only.
   */
  bleed?: boolean | Responsive<0 | 1>;
};

export type SectionProps = Base<SectionOptions> & {
  /** Switch at the trigger line and fade over `fadeDuration`, instead of fading with scroll. */
  timed?: boolean;
  /**
   * Expose `--pt-progress` inside: 0 as it enters the screen, 1 as it
   * leaves (its cover range). Opt-in, since a value changing every frame
   * restyles everything inside. Adds `.pt-progress`.
   */
  progress?: boolean;
};

export type GroupProps = Base<GroupOptions> & {
  /**
   * Expose `--pt-progress` inside: 0 as it enters the screen, 1 as it
   * leaves (its cover range). Opt-in, since a value changing every frame
   * restyles everything inside. Adds `.pt-progress`.
   */
  progress?: boolean;
};
/** Children side by side on desktop (at their columns), stacked in source order on mobile. */
export type RowProps = Base<RowOptions> & {
  /**
   * Children wrap onto new rows like plain grid items, each on the first row
   * at or after the one before where its columns are free, instead of all
   * sharing one row. Adds `.pt-row--flow`.
   */
  flow?: boolean;
};
export type AnimProps = Base<AnimOptions>;

export class Layer extends SvelteComponent<LayerProps> {}
export class Section extends SvelteComponent<SectionProps> {}
export class Group extends SvelteComponent<GroupProps> {}
export class Row extends SvelteComponent<RowProps> {}
export class Anim extends SvelteComponent<AnimProps> {}

/** `<h1 use:anim={{ parallax: 0.4 }}>`: adds `.pt-anim` and its options to any element. */
export const anim: Action<HTMLElement, AnimOptions | undefined>;

/**
 * Names your own widths for width maps, e.g. `defineWidths({ phone: 700 })`
 * and then `colStart="phone:2 phone:8"`. Call it before rendering.
 */
export function defineWidths(widths: Record<string, number>): void;

/** Text on the type scale, with strokes behind its lines (see <pt-text>). */
export type TextProps = TextOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof TextOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Text extends SvelteComponent<TextProps> {}

/** use:text={{ size: "lg", lines: "pen" }}: what <Text> does, on any element. */
export const text: Action<HTMLElement, TextOptions | undefined>;
export type { TextOptions };

/** A short animation from one image of stacked frames (see <pt-filmstrip>). */
export type FilmstripProps = FilmstripOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof FilmstripOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Filmstrip extends SvelteComponent<FilmstripProps> {}
/** use:filmstrip={{ src, frames: 7 }}: what <Filmstrip> does, on any element. */
export const filmstrip: Action<HTMLElement, FilmstripOptions | undefined>;
export type { FilmstripOptions };

/** Film grain over the page, or with `local` its positioned parent (see <pt-grain>). */
export type GrainProps = GrainOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof GrainOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Grain extends SvelteComponent<GrainProps> {}
/** use:grain={{ strength: 0.6 }}: what <Grain> does, on any element. */
export const grain: Action<HTMLElement, GrainOptions | undefined>;
export type { GrainOptions };
