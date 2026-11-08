/**
 * Option types shared by the React and Svelte wrappers. Every option maps
 * to a CSS custom property: `colStart` → `--pt-col-start`, `xStart` →
 * `--pt-x-start`, and so on. The exceptions are `minHeight` and `blend`,
 * which set `min-height` and `mix-blend-mode` directly.
 */

/** A CSS value. Numbers are written as-is (`0.4`), except for `minHeight`, where a number means px. */
export type CssValue = string | number;

export type BlendMode =
  | "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten"
  | "color-dodge" | "color-burn" | "hard-light" | "soft-light"
  | "difference" | "exclusion" | "hue" | "saturation" | "color"
  | "luminosity" | "plus-lighter";

/** Shortcuts for plain CSS you'd otherwise write in `style`. */
export interface StyleShortcuts {
  /** Sets `min-height`. A number means px. */
  minHeight?: CssValue;
  /** Sets `mix-blend-mode`. */
  blend?: BlendMode;
}

/** `true` overlaps always; `"desktop"` / `"mobile"` only on that side of 900px. */
export type Overlap = boolean | "desktop" | "mobile";

export interface LayerOptions extends StyleShortcuts {
  /** First track the layer covers. 1 = left gutter, 2–13 = body columns, 14 = right gutter. Default 1. */
  colStart?: number;
  /** Last track the layer covers (inclusive). Default 14. */
  colEnd?: number;
  /** colStart at 900px and below. */
  colStartMobile?: number;
  /** colEnd at 900px and below. */
  colEndMobile?: number;
  /** Horizontal alignment of the content: 0 = left, 0.5 = centre, 1 = right. Default 0.5. */
  alignX?: number;
  /** Vertical alignment of the content: 0 = top, 0.5 = middle, 1 = bottom. Default 0.5. */
  alignY?: number;
  /** alignX at 900px and below. */
  alignXMobile?: number;
  /** alignY at 900px and below. */
  alignYMobile?: number;
  /**
   * Name of @keyframes that set the layer's options by viewport width: 0% is
   * fluidFrom, 100% is fluidTo, and values slide between the stops.
   */
  fluid?: string;
  /** Width at 0% of the fluid keyframes. Default `375px`. */
  fluidFrom?: string;
  /** Width at 100% of the fluid keyframes. Default `1600px`. */
  fluidTo?: string;
}

export interface SectionOptions extends GroupOptions {
  /** Scroll distance the scroll-linked fade takes at each edge. Default `15dvh`. */
  fadeDistance?: string;
  /** Duration of a timed fade. Default `1s`. */
  fadeDuration?: string;
  /** How far into the viewport the section must reach to count as in view. Default `50dvh` (the middle line). */
  triggerInset?: string;
}

export interface GroupOptions extends StyleShortcuts {
  /**
   * Below this viewport width, the group's overlap layers drop into normal
   * flow, in source order, e.g. `"700px"`. Default: never.
   */
  stackBelow?: string;
}

export interface RowOptions extends StyleShortcuts {
  /** Space between children when they stack on mobile. Default `2rem`. */
  rowGap?: string;
}

export interface AnimOptions {
  /*
   * Each channel animates start → end across its range. Give a channel a
   * mid (xMid, opacityMid, …) and it goes start → mid while the element
   * enters the viewport, holds mid while it's in view, and goes mid → end
   * while it leaves. Mids need a view timeline (the default), not scroll().
   * In the transform channel, parts without a mid hold halfway.
   */
  /** Horizontal offset at the start / end of the range, e.g. `"-30vw"`. Default `0px`. */
  xStart?: CssValue;
  xMid?: CssValue;
  xEnd?: CssValue;
  /** Vertical offset at the start / end. Default `0px`. */
  yStart?: CssValue;
  yMid?: CssValue;
  yEnd?: CssValue;
  /** Scale at the start / end. Default 1. */
  scaleStart?: CssValue;
  scaleMid?: CssValue;
  scaleEnd?: CssValue;
  /** Rotation, e.g. `"-40deg"`. Default `0deg`. */
  rotateStart?: CssValue;
  rotateMid?: CssValue;
  rotateEnd?: CssValue;
  /** Skew, e.g. `"20deg"`. Default `0deg`. */
  skewStart?: CssValue;
  skewMid?: CssValue;
  skewEnd?: CssValue;
  /** Filter list, e.g. `"blur(20px) hue-rotate(0deg)"`. Default `none`. */
  filterStart?: string;
  filterMid?: string;
  filterEnd?: string;
  /** Opacity, multiplied with the element's own. Default 1. */
  opacityStart?: CssValue;
  opacityMid?: CssValue;
  opacityEnd?: CssValue;
  /**
   * Apparent speed relative to the page. 1 = normal, 2 = twice as fast,
   * 0.4 = 40%. Use values below 1 only inside a pinned layer. Default 1 in
   * normal flow, 0 when pinned.
   */
  parallax?: CssValue;
  /** How long pinned parallax keeps moving. Default `1000lvh`. */
  pinDistance?: string;
  /** Animation range for every channel, e.g. `"entry"` or `"contain 0% cover 50%"`. Default `cover`. */
  range?: string;
  /** Easing for every channel. Default `linear`. */
  ease?: string;
  /**
   * Where the in of the mid channels happens, e.g. `"cover 0% cover 15%"`.
   * Default `entry`. Setting this, outRange, inEase or outEase runs the in and
   * the out as separate animations, which takes a transform mid off the
   * compositor and needs opacityMid > 0 and opacityEnd <= opacityMid.
   */
  inRange?: string;
  /** Where the out of the mid channels happens. Default `exit`. */
  outRange?: string;
  /** Easing of the in. Default the channel's easing. */
  inEase?: string;
  /** Easing of the out. Default the channel's easing. */
  outEase?: string;
  /** Timeline for every channel, e.g. `"--pt-group"` or `"scroll()"`. Default `view()`, or the section's timeline when pinned. */
  timeline?: string;
  /** `replace` (default) lets the browser run transform and parallax on the compositor; `add` stacks on the element's own transform/filter/translate instead, on the main thread. */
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
  /** Any extra animation shorthand with your own @keyframes, e.g. `"ease-out shrink both"`. */
  extra?: string;
  extraRange?: string;
  extraTimeline?: string;
  /** Default `replace`. */
  extraComposition?: "add" | "replace" | "accumulate";
  /** Sets `mix-blend-mode`. */
  blend?: BlendMode;
}
