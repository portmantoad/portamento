/**
 * Option types shared by the React and Svelte wrappers. Every option maps
 * to a CSS custom property: `colStart` → `--pt-col-start`, `xFrom` →
 * `--pt-x-from`, and so on. `minHeight`, `height`, and `blend` set
 * `min-height`, `height`, and `mix-blend-mode` directly.
 */

export type CssValue = string | number;

export type BlendMode =
  | "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten"
  | "color-dodge" | "color-burn" | "hard-light" | "soft-light"
  | "difference" | "exclusion" | "hue" | "saturation" | "color"
  | "luminosity" | "plus-lighter";

/** Named viewport widths: Tailwind's breakpoints plus `xs` (375px). */
export type WidthPreset = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

/** A breakpoint length: CSS length string (`"700px"`), bare px number (`700`), or named width (`"phone"`, `"md"`). */
export type Breakpoint = string | number;

/**
 * Fluid stops: smooth values per viewport width (`{ xs: "-10vw", xl: "-30vw" }`)
 * or hard steps (`{ phone: [1, 7] }` or `{ base: 1, "@phone": 7 }`), or the
 * same as a string (`"xs:-10vw xl:-30vw"`, `"1 @phone:7"`).
 */
export type FluidStops<T> =
  & { [width: number]: T | [T, T] }
  & { [P in WidthPreset]?: T | [T, T] }
  & { base?: T }
  & { [name: string]: T | [T, T] | undefined };

/** A plain value, or fluid/stepped stops across viewport widths. */
export type Responsive<T> = T | FluidStops<T> | `${string}:${string}`;

/** Column range shorthand: `"1..6"`, `"body"` (`1..12`), `"full"` (`0..13`), `"left..6"`, `"4..right"`, or responsive. */
export type ColsShorthand = Responsive<string | number>;

/** Shortcuts for plain CSS you'd otherwise write in `style`. */
export interface StyleShortcuts {
  /** Sets `min-height`. A number means px. Takes fluid stops. */
  minHeight?: Responsive<CssValue>;
  /** Sets `height`, e.g. a pinned layer shorter than the screen. A number means px. Takes fluid stops. */
  height?: Responsive<CssValue>;
  /** Sets `mix-blend-mode`. */
  blend?: BlendMode;
}

/** Your own width-driven keyframes, for what fluid stops don't cover (easing, filters). */
export interface WidthKeyframesOptions {
  /** Name of @keyframes run by viewport width: 0% at widthKeyframesFrom, 100% at widthKeyframesTo. */
  widthKeyframes?: string;
  /** Width at 0% of the width keyframes. Default `375px`. */
  widthKeyframesFrom?: string;
  /** Width at 100% of the width keyframes. Default `1536px`. */
  widthKeyframesTo?: string;
}

export type Overlap = boolean;

export interface LayerOptions extends StyleShortcuts, WidthKeyframesOptions {
  /** Column shorthand: `"1..6"`, `"body"` (1..12), `"full"` (0..13), `"left..8"`, `"4..right"`. Takes fluid stops. */
  cols?: ColsShorthand;
  /** First column track (inclusive). 0 = left gutter, 1–12 = body columns, 13 = right gutter. Default 0. Takes fluid stops. */
  colStart?: Responsive<number>;
  /** Last column track (inclusive). Default 13. Takes fluid stops. */
  colEnd?: Responsive<number>;
  /** Horizontal alignment of the content: 0 = left, 0.5 = centre, 1 = right. Default 0.5. Takes fluid stops. */
  alignX?: Responsive<number>;
  /** Vertical alignment of the content: 0 = top, 0.5 = middle, 1 = bottom. Default 0.5. Takes fluid stops. */
  alignY?: Responsive<number>;
  /** Static horizontal offset. Takes fluid stops. */
  translateX?: Responsive<string>;
  /** Static vertical offset. Takes fluid stops. */
  translateY?: Responsive<string>;
  /** Static rotation, e.g. `"-4deg"`. Takes fluid stops. */
  rotate?: Responsive<string>;
  /** Static scale, e.g. `0.9`. Takes fluid stops. */
  scale?: Responsive<CssValue>;
  /** Duration of the layer's triggered fade, when pinned or `sceneFade`. Default the scene's, `1s`. */
  fadeDuration?: string;
}

export interface SceneOptions extends StyleShortcuts {
  /** At or below this viewport width, layers inside span full bleed (0..13) unless their columns have fluid stops. Inherits. */
  fullWidthBelow?: Breakpoint;
  /** At or below this viewport width, direct overlap layers drop into normal flow in source order. */
  stackBelow?: Breakpoint;
  /** Scroll distance the scroll-scrubbed fade takes at each edge. Default `40dvh`. */
  fadeDistance?: string;
  /** Duration of a triggered fade. Default `1s`. */
  fadeDuration?: string;
  /** How far up from the bottom of the viewport the scene's top must reach to enter view. Default `50dvh`. */
  enterAt?: string;
  /** How far down from the top of the viewport the scene's bottom must pass to exit view. Default `50dvh`. */
  exitAt?: string;
}

export interface FrameOptions extends StyleShortcuts, WidthKeyframesOptions {
  /** At or below this viewport width, layers inside span full bleed (0..13) unless their columns have fluid stops. Inherits. */
  fullWidthBelow?: Breakpoint;
  /** At or below this viewport width, direct overlap layers drop into normal flow in source order. */
  stackBelow?: Breakpoint;
}

export interface RowOptions extends StyleShortcuts, WidthKeyframesOptions {
  /** At or below this viewport width, layers inside span full bleed (0..13) unless their columns have fluid stops. Inherits. */
  fullWidthBelow?: Breakpoint;
  /** At or below this viewport width children stack. Default `900px`. Accepts CSS length, px number, or named width. */
  stackBelow?: Breakpoint;
  /** Space between children when stacked (or between rows in Grid). Default `2rem`. Takes fluid stops. */
  rowGap?: Responsive<string>;
}

export type GridOptions = RowOptions;

export interface AnimOptions {
  /** Horizontal offset at start / hold / end of the range. Default `0px`. Takes fluid stops. */
  xFrom?: Responsive<CssValue>;
  xHold?: Responsive<CssValue>;
  xTo?: Responsive<CssValue>;
  /** Vertical offset. Default `0px`. Takes fluid stops. */
  yFrom?: Responsive<CssValue>;
  yHold?: Responsive<CssValue>;
  yTo?: Responsive<CssValue>;
  /** Scale. Default `1`. Takes fluid stops. */
  scaleFrom?: Responsive<CssValue>;
  scaleHold?: Responsive<CssValue>;
  scaleTo?: Responsive<CssValue>;
  /** Rotation, e.g. `"-40deg"`. Default `0deg`. Takes fluid stops. */
  rotateFrom?: Responsive<CssValue>;
  rotateHold?: Responsive<CssValue>;
  rotateTo?: Responsive<CssValue>;
  /** Skew, e.g. `"20deg"`. Default `0deg`. Takes fluid stops. */
  skewFrom?: Responsive<CssValue>;
  skewHold?: Responsive<CssValue>;
  skewTo?: Responsive<CssValue>;
  /** Filter list, e.g. `"blur(20px)"`. Default `none`. */
  filterFrom?: string;
  filterHold?: string;
  filterTo?: string;
  /** Opacity, multiplied with the element's own. Default `1`. Takes fluid stops. */
  opacityFrom?: Responsive<CssValue>;
  opacityHold?: Responsive<CssValue>;
  opacityTo?: Responsive<CssValue>;
  /** Apparent speed relative to the page. 1 = normal, 2 = twice as fast, 0.4 = 40% (pinned). Default 1 in flow, 0 pinned. */
  parallax?: Responsive<CssValue>;
  /** On a pinned element: bounded ±viewport drift across the scene's lifespan (e.g. `1.2` drifts ±20lvh). Takes fluid stops. */
  drift?: Responsive<CssValue>;
  /** Scroll horizon over which pinned parallax maintains constant velocity. Default `1000lvh`. */
  parallaxHorizon?: string;
  /** Animation range for every channel, e.g. `"entry"` or `"contain 0% cover 50%"`. Default `cover`. */
  range?: string;
  /** Easing for every channel. Default `linear`. */
  ease?: string;
  /** Custom range for the enter leg of hold channels. Default `entry`. */
  enterRange?: string;
  /** Custom range for the exit leg of hold channels. Default `exit`. */
  exitRange?: string;
  /** Custom easing for the enter leg of hold channels. */
  enterEase?: string;
  /** Custom easing for the exit leg of hold channels. */
  exitEase?: string;
  /** Timeline for every channel, e.g. `"--pt-scene"`, `"--pt-frame"`, or `"scroll()"`. Default `view()` (pinned: `--pt-scene`). */
  timeline?: string;
  /** `replace` (default, composited) or `add` (stacks on element's own transform/filter/translate). */
  composition?: "add" | "replace" | "accumulate";
  transformRange?: string;
  transformEase?: string;
  transformTimeline?: string;
  transformComposition?: "add" | "replace" | "accumulate";
  filterRange?: string;
  filterEase?: string;
  filterTimeline?: string;
  filterComposition?: "add" | "replace" | "accumulate";
  opacityRange?: string;
  opacityEase?: string;
  opacityTimeline?: string;
  parallaxRange?: string;
  parallaxTimeline?: string;
  parallaxComposition?: "add" | "replace" | "accumulate";
  /** Custom CSS animation shorthand with your own `@keyframes`, e.g. `"ease-out shrink both"`. */
  keyframes?: string;
  keyframesRange?: string;
  keyframesTimeline?: string;
  keyframesComposition?: "add" | "replace" | "accumulate";
  /** Sets `mix-blend-mode`. */
  blend?: BlendMode;
}
