import type { BoxMaker, Stroke } from "./strokes.js";

interface SurfaceOptions {
  /** the tape's or paper's colour (cream tape, warm white paper) */
  color?: string;
  /** the same seed draws the same surfaces (1) */
  seed?: number;
}

/** Masking tape for lines: a strip per line, torn at both ends, picked by length. */
export function tapeStrokes(options?: SurfaceOptions & { height?: number; shortest?: number; longest?: number; steps?: number; variants?: number }): Stroke[];
/** Masking tape for boxes: strips laid side by side down the passage, overlapping a little. */
export function tapeBoxes(options?: SurfaceOptions & { scale?: number }): BoxMaker;
/** Torn paper for lines: a strip per line, torn from a sheet. */
export function paperStrokes(options?: SurfaceOptions & { height?: number; shortest?: number; longest?: number; steps?: number; variants?: number }): Stroke[];
/** Torn paper for boxes: a sheet torn on every side. */
export function paperBoxes(options?: SurfaceOptions & { scale?: number }): BoxMaker;
