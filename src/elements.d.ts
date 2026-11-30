export { filmstrip, FILMSTRIP_KEYS } from "./filmstrip.js";
export type { FilmstripOptions } from "./filmstrip.js";

/** Defines <pt-scene>, <pt-frame>, <pt-row>, <pt-grid>, <pt-layer>, <pt-anim> and <pt-filmstrip>. Runs on import. */
export function defineElements(): void;

declare global {
  interface HTMLElementTagNameMap {
    "pt-scene": HTMLElement;
    "pt-frame": HTMLElement;
    "pt-row": HTMLElement;
    "pt-grid": HTMLElement;
    "pt-layer": HTMLElement;
    "pt-anim": HTMLElement;
    "pt-filmstrip": HTMLElement;
  }
}

/**
 * Names your own widths for fluid stops and breakpoints, e.g. `defineWidths({ phone: 700 })`
 * and then `cols="body @phone:1..6"` or `stackBelow="phone"`. Call before rendering.
 */
export function defineWidths(widths: Record<string, number>): void;
