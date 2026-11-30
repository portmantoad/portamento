import type { ElementType, HTMLAttributes, ReactElement, ReactNode } from "react";
import type { SurfaceOptions, TextOptions } from "../text.js";

export type { SurfaceOptions, TextOptions };
export { text, surface, inkFilter, setPackBase, BUILT_IN_PACKS } from "../text.js";

export type TextProps = TextOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof TextOptions> & {
    as?: ElementType;
    children?: ReactNode;
  };

export type SurfaceProps = SurfaceOptions &
  Omit<HTMLAttributes<HTMLElement>, keyof SurfaceOptions> & {
    as?: ElementType;
    children?: ReactNode;
  };

export function Text(props: TextProps): ReactElement;
export function Surface(props: SurfaceProps): ReactElement;
