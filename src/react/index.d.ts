import type { CSSProperties, ElementType, HTMLAttributes, ReactElement, ReactNode } from "react";
import type { FilmstripOptions } from "../filmstrip.js";
import type {
  AnimOptions,
  FrameOptions,
  LayerOptions,
  Overlap,
  Responsive,
  RowOptions,
} from "../types.js";

export type { AnimOptions, FrameOptions, LayerOptions, Overlap, RowOptions };

type Base<Options> = Options &
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "style"> & {
    /** Element to render. */
    as?: ElementType;
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
  };

export type LayerProps = Base<LayerOptions & Omit<AnimOptions, "blend">> & {
  /** Pin to the viewport while the frame is in view. */
  pinned?: boolean;
  /** Fill the nearest frame instead of taking up space (adds `.pt-layer--overlap`). */
  overlap?: Overlap;
  /** Give the content the layer's full height (adds `.pt-layer--stretch`). */
  stretch?: boolean;
  /** Let content keep its own intrinsic width even past the layer's columns (`true` or fluid stops `0 | 1`). */
  hang?: boolean | Responsive<0 | 1>;
  /** Snap fluid column stops to integer grid lines via `round()` instead of sliding smoothly (adds `.pt-layer--snap`). */
  snap?: boolean;
  /** Follow the enclosing frame's in-view fade (adds `.pt-fade`). */
  fade?: boolean;
};

export type FrameProps = Base<FrameOptions> & {
  /** Turn this frame into a scene: owns `--pt-scene` and enables scroll-scrubbed `--pt-in-view` fade (adds `.pt-frame--scene`). */
  scene?: boolean;
  /** Triggered scene: owns `--pt-scene`, switches `--pt-in-view` at `enterAt`/`exitAt`, and transitions over `fadeDuration` (adds `.pt-frame--triggered`). */
  triggered?: boolean;
  /** Clip all descendants — including pinned layers — to the frame's border box (`clip-path: inset(0)`). */
  clip?: boolean;
  /** Expose `--pt-progress` inside (adds `.pt-progress`). */
  progress?: boolean;
};

export type RowProps = Base<RowOptions> & {
  /** Wrap children onto multiple rows like grid items instead of locking them to row 1 (adds `.pt-row--wrap`). */
  wrap?: boolean;
  /** Follow the enclosing frame's in-view fade (adds `.pt-fade`). */
  fade?: boolean;
};

export type AnimProps = Base<AnimOptions> & {
  /** Follow the enclosing frame's in-view fade (adds `.pt-fade`). */
  fade?: boolean;
};

export function Layer(props: LayerProps): ReactElement;
export function Frame(props: FrameProps): ReactElement;
export function Row(props: RowProps): ReactElement;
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
