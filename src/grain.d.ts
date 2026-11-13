/** What grain takes: on <pt-grain> as attributes (kebab-case), or as options. */
export interface GrainOptions {
  /** The noise: a tile, light on transparent (the bundled plate dust). */
  src?: string;
  /** The first layer's tile: a length, or px (40rem; the second's is ¾ of it). */
  size?: number | string;
  /** How often the first layer changes, a second (8; the second 1.5×). */
  fps?: number | string;
  /** Its opacity, 0 to 1 (1: the layers at 0.4 and 0.3). */
  strength?: number | string;
  /** How it mixes with what's under it (plus-lighter: it only adds light). */
  blend?: string;
  /** Over its positioned parent, not the screen. */
  local?: boolean | "";
}

/** Every option grain takes. */
export const GRAIN_KEYS: readonly (keyof GrainOptions)[];

/** The custom properties for these options (all but `local`, a class). */
export function grainVars(options?: GrainOptions): Record<string, string>;

/** Makes `node` grain. Returns `update(options)` and `destroy()`. */
export function grain(node: HTMLElement, options?: GrainOptions): {
  update(options?: GrainOptions): void;
  destroy(): void;
};
