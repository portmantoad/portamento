import { SvelteComponent } from "svelte";
import type { Action } from "svelte/action";
import type { HTMLAttributes } from "svelte/elements";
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
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
    /** Follow the scene's in-view state (adds `.pt-scene-fade`). */
    sceneFade?: boolean;
  };

export type LayerProps = Base<LayerOptions & Omit<AnimOptions, "blend">> & {
  pinned?: boolean;
  overlap?: Overlap;
  stretch?: boolean;
  hang?: boolean | Responsive<0 | 1>;
};

export type SceneProps = Base<SceneOptions> & {
  triggered?: boolean;
  clip?: boolean;
  progress?: boolean;
};

export type FrameProps = Base<FrameOptions> & {
  clip?: boolean;
  progress?: boolean;
};

export type RowProps = Base<RowOptions>;
export type GridProps = Base<GridOptions>;
export type AnimProps = Base<AnimOptions>;

export class Layer extends SvelteComponent<LayerProps> {}
export class Scene extends SvelteComponent<SceneProps> {}
export class Frame extends SvelteComponent<FrameProps> {}
export class Row extends SvelteComponent<RowProps> {}
export class Grid extends SvelteComponent<GridProps> {}
export class Anim extends SvelteComponent<AnimProps> {}

export const anim: Action<HTMLElement, AnimOptions | undefined>;
export function defineWidths(widths: Record<string, number>): void;

export type FilmstripProps = FilmstripOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof FilmstripOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Filmstrip extends SvelteComponent<FilmstripProps> {}
export const filmstrip: Action<HTMLElement, FilmstripOptions | undefined>;
export type { FilmstripOptions };
