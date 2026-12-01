import { SvelteComponent } from "svelte";
import type { Action } from "svelte/action";
import type { HTMLAttributes } from "svelte/elements";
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
  Omit<HTMLAttributes<HTMLElement>, keyof Options | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };

export type LayerProps = Base<LayerOptions & Omit<AnimOptions, "blend">> & {
  pinned?: boolean;
  overlap?: Overlap;
  stretch?: boolean;
  hang?: boolean | Responsive<0 | 1>;
  snap?: boolean;
  fade?: boolean;
};

export type FrameProps = Base<FrameOptions> & {
  scene?: boolean;
  triggered?: boolean;
  clip?: boolean;
  progress?: boolean;
};

export type RowProps = Base<RowOptions> & {
  wrap?: boolean;
  fade?: boolean;
};

export type AnimProps = Base<AnimOptions> & {
  fade?: boolean;
};

export class Layer extends SvelteComponent<LayerProps> {}
export class Frame extends SvelteComponent<FrameProps> {}
export class Row extends SvelteComponent<RowProps> {}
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
