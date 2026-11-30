import type { CSSProperties, ElementType, HTMLAttributes, ReactElement, ReactNode } from "react";
import type { FilmstripOptions } from "../filmstrip.js";
import type {
  AnimOptions,
  FrameOptions,
  GridOptions,
  LayerOptions,
  Overlap,
  Responsive,
  RowOptions,
  SceneOptions,
} from "../types.js";

export type { AnimOptions, FrameOptions, GridOptions, LayerOptions, Overlap, RowOptions, SceneOptions };

type Base<Options> = Options &
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "style"> & {
    /** Element to render. */
    as?: ElementType;
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
    /** Follow the scene's in-view state (adds `.pt-scene-fade`). */
    sceneFade?: boolean;
  };

export type LayerProps = Base<LayerOptions & Omit<AnimOptions, "blend">> & {
  /** Pin to the viewport while the scene is in view. */
  pinned?: boolean;
  /** Fill the nearest frame or scene instead of taking up space (adds `.pt-layer--overlap`). */
  overlap?: Overlap;
  /** Give the content the layer's full height (adds `.pt-layer--stretch`). */
  stretch?: boolean;
  /** Let content keep its own intrinsic width even past the layer's columns (`true` or fluid stops `0 | 1`). */
  hang?: boolean | Responsive<0 | 1>;
};

export type SceneProps = Base<SceneOptions> & {
  /** Switch at enterAt/exitAt and transition over `fadeDuration` instead of scrubbing with scroll. */
  triggered?: boolean;
  /** Clip all descendants — including pinned layers — to the scene's border box (`clip-path: inset(0)`). */
  clip?: boolean;
  /** Expose `--pt-progress` inside (adds `.pt-progress`). */
  progress?: boolean;
};

export type FrameProps = Base<FrameOptions> & {
  /** Clip all descendants — including pinned layers — to the frame's border box (`clip-path: inset(0)`). */
  clip?: boolean;
  /** Expose `--pt-progress` inside (adds `.pt-progress`). */
  progress?: boolean;
};

export type RowProps = Base<RowOptions>;
export type GridProps = Base<GridOptions>;
export type AnimProps = Base<AnimOptions>;

export function Layer(props: LayerProps): ReactElement;
export function Scene(props: SceneProps): ReactElement;
export function Frame(props: FrameProps): ReactElement;
export function Row(props: RowProps): ReactElement;
export function Grid(props: GridProps): ReactElement;
export function Anim(props: AnimProps): ReactElement;

/** Props to spread onto any element: `<img {...anim({ parallax: 1.3 })} />`. */
export function anim(options: AnimOptions): {
  className: "pt-anim";
  "data-pt-channels"?: string;
  style: CSSProperties;
};

export function defineWidths(widths: Record<string, number>): void;

export type FilmstripProps = FilmstripOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof FilmstripOptions | "children"> & {
    as?: ElementType;
  };
export function Filmstrip(props: FilmstripProps): ReactElement;
export type { FilmstripOptions };
