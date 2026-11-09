/** Defines <pt-section>, <pt-group>, <pt-row>, <pt-layer> and <pt-anim>. Runs automatically on import. */
export function defineElements(): void;

declare global {
  interface HTMLElementTagNameMap {
    "pt-section": HTMLElement;
    "pt-group": HTMLElement;
    "pt-row": HTMLElement;
    "pt-layer": HTMLElement;
    "pt-anim": HTMLElement;
  }
}
