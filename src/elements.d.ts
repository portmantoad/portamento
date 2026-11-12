export { filmstrip, FILMSTRIP_KEYS } from "./filmstrip.js";
export type { FilmstripOptions } from "./filmstrip.js";

/** Defines <pt-section>, <pt-group>, <pt-row>, <pt-layer>, <pt-anim> and <pt-filmstrip>. Runs automatically on import. */
export function defineElements(): void;

declare global {
  interface HTMLElementTagNameMap {
    "pt-section": HTMLElement;
    "pt-group": HTMLElement;
    "pt-row": HTMLElement;
    "pt-layer": HTMLElement;
    "pt-anim": HTMLElement;
    "pt-filmstrip": HTMLElement;
  }
}

/**
 * Names your own widths for width maps, e.g. `defineWidths({ phone: 700 })`
 * and then `colStart="phone:2 phone:8"`. Call it before rendering.
 */
export function defineWidths(widths: Record<string, number>): void;
