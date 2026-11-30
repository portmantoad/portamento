/** One stroke a line can be given. */
export interface Stroke {
  id: number | string;
  /** width ÷ height */
  ratio: number;
  /** the image's height in px */
  height: number;
  /** how many px of each end are brushy and don't stretch */
  left: number;
  right: number;
  /** the image's URL */
  url(): Promise<string>;
  /** where the ink is in the image, in px */
  ink: { left: number; right: number; top: number; bottom: number };
  /** sharper copy for high-DPI / large type */
  sharp?(need: number): Promise<{ url: string; scale: number }>;
  /** revokes any cached blob URL for this stroke */
  revoke?(): void;
}

export type StrokeSet = Stroke[] & { revoke?(): void };

export interface LiveBox {
  margin: number;
  id?: string;
  ready: Promise<void>;
  resize(width: number, height: number, unit: number): void;
  destroy(): void;
}

export interface BoxMaker {
  box: true;
  mount?(line: HTMLElement, options: { unit: number; variant?: number }): LiveBox;
  fit(width: number, height: number, unit: number, variant?: number): Stroke;
}

export function packStrokes(url: string, options?: { color?: string }): Promise<StrokeSet>;

export function imageStrokes(
  images: Array<string | { src: string; cap?: number }>,
  options?: { cap?: number },
): Promise<Stroke[]>;

export function strokeText(
  element: HTMLElement,
  options: {
    strokes: Stroke[] | BoxMaker;
    box?: boolean;
    variant?: number;
    /** room beside each line's text, in em; `"auto"` (default) matches vertical room */
    overhangX?: number | "auto";
    /** `"touch"` (default: fills line-height so adjacent strokes touch), or room above/below in em */
    overhangY?: number | "touch";
    stagger?: number;
    grid?: string | number;
    before?: () => Stroke[] | Promise<Stroke[]>;
    avoid?: number;
    reveal?: "wipe" | "fade" | false;
    clipText?: boolean;
    ink?: () => string;
  },
): (() => void) & {
  strokes(): Stroke[];
  ready: Promise<void>;
};
