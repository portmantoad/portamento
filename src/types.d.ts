/**
 * Option types shared by the React and Svelte wrappers. Every option maps
 * to a CSS custom property: `colStart` → `--pt-col-start`, `xStart` →
 * `--pt-x-start`, and so on. The exceptions are `minHeight`, `height` and
 * `blend`, which set `min-height`, `height` and `mix-blend-mode` directly.
 */

/** A CSS value. Numbers are written as-is (`0.4`), except for `minHeight` and `height`, where a number means px. */
export type CssValue = string | number;

export type BlendMode =
  | "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten"
  | "color-dodge" | "color-burn" | "hard-light" | "soft-light"
  | "difference" | "exclusion" | "hue" | "saturation" | "color"
  | "luminosity" | "plus-lighter";

/**
 * Named widths, Tailwind's breakpoints plus `xs`: `xs` 375px, `sm` 640px,
 * `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. Points the layout
 * slides between, not "from here up".
 */
export type WidthPreset = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

/**
 * A value per viewport width, sliding between them (columns snap to grid
 * lines). Widths are px numbers, presets, or names from `defineWidths()`:
 * `{ 375: 2, 900: 3, xl: 5 }`, or the same as a string, `"375:2 900:3 xl:5"`.
 * Below the narrowest and above the widest width, the value holds. Two
 * values at one width switch there, e.g. `"700:2 700:8"`.
 */
export type WidthMap<T> = { [width: number]: T } & { [P in WidthPreset]?: T } & { [name: string]: T | undefined };

/** A plain value, or one per viewport width (see WidthMap). */
export type Responsive<T> = T | WidthMap<T> | `${string}:${string}`;

/** Shortcuts for plain CSS you'd otherwise write in `style`. */
export interface StyleShortcuts {
  /** Sets `min-height`. A number means px. Takes a width map. */
  minHeight?: Responsive<CssValue>;
  /** Sets `height`, e.g. a pinned layer shorter than the screen. A number means px. Takes a width map. */
  height?: Responsive<CssValue>;
  /** Sets `mix-blend-mode`. */
  blend?: BlendMode;
}

/**
 * Your own width-driven keyframes, for what width maps don't cover (easing,
 * filters). They run as an animation, so not on a section or a .pt-anim.
 */
export interface WidthKeyframesOptions {
  /** Name of @keyframes run by viewport width: 0% at widthKeyframesFrom, 100% at widthKeyframesTo. Width maps set this for you. */
  widthKeyframes?: string;
  /** Width at 0% of the width keyframes. Default `375px`. */
  widthKeyframesFrom?: string;
  /** Width at 100% of the width keyframes. Default `1536px`. */
  widthKeyframesTo?: string;
}

/**
 * `true` fills the nearest group or section instead of taking up space. To
 * drop it back into the flow on narrow screens, give that group or section
 * a `stackBelow`.
 */
export type Overlap = boolean;

export interface LayerOptions extends StyleShortcuts, WidthKeyframesOptions {
  /** First track the layer covers. 1 = left gutter, 2–13 = body columns, 14 = right gutter. Default 1. Takes a width map. */
  colStart?: Responsive<number>;
  /** Last track the layer covers (inclusive). Default 14. Takes a width map. */
  colEnd?: Responsive<number>;
  /** Horizontal alignment of the content: 0 = left, 0.5 = centre, 1 = right. Default 0.5. Takes a width map. */
  alignX?: Responsive<number>;
  /** Vertical alignment of the content: 0 = top, 0.5 = middle, 1 = bottom. Default 0.5. Takes a width map. */
  alignY?: Responsive<number>;
  /**
   * Moves the layer, e.g. `"70%"` (of the layer's own width) or `"-3rem"`.
   * Hangs things off the screen edge; sections, groups and rows clip what
   * sticks out. Takes a width map.
   */
  translateX?: Responsive<string>;
  /** Moves the layer vertically. Takes a width map. */
  translateY?: Responsive<string>;
  /** Rotates the layer, e.g. `"-4deg"`. Takes a width map. */
  rotate?: Responsive<string>;
  /** Scales the layer, e.g. `0.9`. Takes a width map. */
  scale?: Responsive<CssValue>;
  /** Duration of the layer's timed fade, when pinned or `fade`. Default the section's, `1s`. */
  fadeDuration?: string;
}

export interface SectionOptions extends StyleShortcuts {
  /**
   * Below this viewport width, the layers inside span the full width
   * (tracks 1 to 14), unless their columns have a width map, e.g.
   * `"900.02px"`. Inherits, so it can be set once on a page wrapper.
   */
  fullWidthBelow?: string;

  /**
   * Below this viewport width, the section's overlap layers drop into normal
   * flow, in source order, e.g. `"700px"`. Default: never.
   */
  stackBelow?: string;
  /** Scroll distance the scroll-linked fade takes at each edge. Default `40dvh`. */
  fadeDistance?: string;
  /** Duration of a timed fade. Default `1s`. */
  fadeDuration?: string;
  /**
   * How far into the viewport the section must reach to count as in view.
   * Default `50dvh` (the middle line). Two values set the top and the
   * bottom of the band separately, like margin: `"50dvh 10dvh"`.
   */
  triggerInset?: string;
}

export interface GroupOptions extends StyleShortcuts, WidthKeyframesOptions {
  /**
   * Below this viewport width, the layers inside span the full width
   * (tracks 1 to 14), unless their columns have a width map, e.g.
   * `"900.02px"`. Inherits, so it can be set once on a page wrapper.
   */
  fullWidthBelow?: string;

  /**
   * Below this viewport width, the group's overlap layers drop into normal
   * flow, in source order, e.g. `"700px"`. Default: never.
   */
  stackBelow?: string;
}

export interface RowOptions extends StyleShortcuts, WidthKeyframesOptions {
  /**
   * Below this viewport width, the layers inside span the full width
   * (tracks 1 to 14), unless their columns have a width map, e.g.
   * `"900.02px"`. Inherits, so it can be set once on a page wrapper.
   */
  fullWidthBelow?: string;

  /** Below this viewport width the children stack, e.g. `"700px"`. Default 900px. */
  stackBelow?: string;
  /** Space between children when they stack on mobile. Default `2rem`. Takes a width map. */
  rowGap?: Responsive<string>;
}

export interface AnimOptions {
  /*
   * The numeric options (offsets, scale, rotate, skew, opacity, parallax)
   * take width maps, e.g. `xStart={{ xs: "-10vw", xl: "-30vw" }}`.
   *
   * Each channel animates start → end across its range. Give a channel a
   * hold value (xHold, opacityHold, …) and it goes start → hold while the
   * element enters the viewport, stays there while it's in view, and goes
   * hold → end while it leaves. Holds need a view timeline (the default), not
   * scroll(). In the transform channel, parts without a hold stop halfway.
   */
  /** Horizontal offset at the start / end of the range, e.g. `"-30vw"`. Default `0px`. */
  xStart?: Responsive<CssValue>;
  xHold?: Responsive<CssValue>;
  xEnd?: Responsive<CssValue>;
  /** Vertical offset at the start / end. Default `0px`. */
  yStart?: Responsive<CssValue>;
  yHold?: Responsive<CssValue>;
  yEnd?: Responsive<CssValue>;
  /** Scale at the start / end. Default 1. */
  scaleStart?: Responsive<CssValue>;
  scaleHold?: Responsive<CssValue>;
  scaleEnd?: Responsive<CssValue>;
  /** Rotation, e.g. `"-40deg"`. Default `0deg`. */
  rotateStart?: Responsive<CssValue>;
  rotateHold?: Responsive<CssValue>;
  rotateEnd?: Responsive<CssValue>;
  /** Skew, e.g. `"20deg"`. Default `0deg`. */
  skewStart?: Responsive<CssValue>;
  skewHold?: Responsive<CssValue>;
  skewEnd?: Responsive<CssValue>;
  /** Filter list, e.g. `"blur(20px) hue-rotate(0deg)"`. Default `none`. */
  filterStart?: string;
  filterHold?: string;
  filterEnd?: string;
  /** Opacity, multiplied with the element's own. Default 1. */
  opacityStart?: Responsive<CssValue>;
  opacityHold?: Responsive<CssValue>;
  opacityEnd?: Responsive<CssValue>;
  /**
   * Apparent speed relative to the page. 1 = normal, 2 = twice as fast,
   * 0.4 = 40%. Use values below 1 only inside a pinned layer. Default 1 in
   * normal flow, 0 when pinned.
   */
  parallax?: Responsive<CssValue>;
  /**
   * On a pinned element: move as if in normal flow at this speed, across
   * the section's time on screen (`1.2` drifts up a little faster than the
   * page, from 20lvh below to 20lvh above), rather than at an exact speed.
   * Takes a width map.
   */
  sectionParallax?: Responsive<CssValue>;
  /** How long pinned parallax keeps moving. Default `1000lvh`. */
  pinDistance?: string;
  /** Animation range for every channel, e.g. `"entry"` or `"contain 0% cover 50%"`. Default `cover`. */
  range?: string;
  /** Easing for every channel. Default `linear`. */
  ease?: string;
  /**
   * Where the in of the channels with a hold happens, e.g. `"cover 0% cover 15%"`.
   * Default `entry`. Setting this, outRange, inEase or outEase runs the in and
   * the out as separate animations, which takes a transform hold off the
   * compositor and needs opacityHold > 0 and opacityEnd <= opacityHold.
   */
  inRange?: string;
  /** Where the out of the channels with a hold happens. Default `exit`. */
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
