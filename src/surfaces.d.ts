import type { BoxMaker, Stroke } from "./strokes.js";

/** The papers built in: blank sheets rendered with patina (packs/paper/). */
export const PAPERS: readonly ["white", "cream", "newsprint", "kraft", "washi", "watercolor", "recycled", "black"];
export type Paper = (typeof PAPERS)[number];

interface SurfaceOptions {
  /** the tape's or paper's colour (cream tape, warm white paper) */
  color?: string;
  /** the same seed draws the same surfaces (1) */
  seed?: number;
}

/** Masking tape for lines: a strip per line, torn at both ends, picked by length. */
export function tapeStrokes(options?: SurfaceOptions & { height?: number; shortest?: number; longest?: number; steps?: number; variants?: number }): Stroke[];
/**
 * Masking tape for boxes: strips laid side by side down the passage, overlapping a little. Live (`mount`):
 * each strip its own row, the last pinned to the bottom; resized, the strips show more or less of their
 * middles, and rows come out from under the last as it grows.
 */
export function tapeBoxes(options?: SurfaceOptions & { scale?: number }): BoxMaker;
/**
 * Torn paper for lines: a strip per line, torn from a sheet of `paper` (white). Its tear's fibres are as long
 * as the paper's (washi's long and wispy); `color` recolours the paper, keeping its texture. `edge` "cut":
 * cut with scissors instead.
 */
export function paperStrokes(options?: SurfaceOptions & { paper?: Paper; edge?: "torn" | "cut"; height?: number; shortest?: number; longest?: number; steps?: number; variants?: number }): Stroke[];
/**
 * Paper for boxes: a sheet of `paper` (white), torn as a strip is, or with `edge` "cut", cut with scissors.
 * Live (`mount`): painted bigger than its element and cropped to it, each corner pinned to its own; painted
 * bigger, without anything that shows moving, when the element outgrows it.
 */
export function paperBoxes(options?: SurfaceOptions & { paper?: Paper; edge?: "torn" | "cut"; scale?: number }): BoxMaker;
