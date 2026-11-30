import { SvelteComponent } from "svelte";
import type { Action } from "svelte/action";
import type { HTMLAttributes } from "svelte/elements";
import type { SurfaceOptions, TextOptions } from "../text.js";

export type { SurfaceOptions, TextOptions };
export { inkFilter, setPackBase, BUILT_IN_PACKS } from "../text.js";

export type TextProps = TextOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof TextOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Text extends SvelteComponent<TextProps> {}
export const text: Action<HTMLElement, TextOptions | undefined>;

export type SurfaceProps = SurfaceOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof SurfaceOptions | "class" | "style"> & {
    as?: keyof HTMLElementTagNameMap;
    class?: string;
    style?: string;
  };
export class Surface extends SvelteComponent<SurfaceProps> {}
export const surface: Action<HTMLElement, SurfaceOptions | undefined>;
