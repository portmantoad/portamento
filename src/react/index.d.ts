import type { CSSProperties, ElementType, HTMLAttributes, ReactElement, ReactNode } from "react";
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
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "style"> & {
    /** Element to render. */
    as?: ElementType;
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
    /** Follow the section's in-view state (adds `.pt-fade`). */
    fade?: boolean;
  };

export type LayerProps = Base<LayerOptions> & {
  /** Pin to the viewport while the section is in view. */
  pinned?: boolean;
  overlap?: Overlap;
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
};

export type GroupProps = Base<GroupOptions>;
/** Children side by side on desktop (at their columns), stacked in source order on mobile. */
export type RowProps = Base<RowOptions>;
export type AnimProps = Base<AnimOptions>;

export function Layer(props: LayerProps): ReactElement;
export function Section(props: SectionProps): ReactElement;
export function Group(props: GroupProps): ReactElement;
export function Row(props: RowProps): ReactElement;
export function Anim(props: AnimProps): ReactElement;

/** Props to spread onto any element: `<img {...anim({ parallax: 1.3 })} />`. */
export function anim(options: AnimOptions): {
  className: "pt-anim";
  style: CSSProperties;
};
