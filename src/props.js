/**
 * Shared prop → custom property mapping used by the custom elements and the
 * Svelte and React wrappers, so all three behave identically.
 *
 * A key like `colStart` becomes `--pt-col-start`.
 */

/** Options that `.pt-layer` reads. */
export const LAYER_KEYS = [
  "colStart", "colEnd", "mColStart", "mColEnd", "x", "y", "mX", "mY",
];

/** Options that `.pt-section` reads. */
export const SECTION_KEYS = ["fadeDistance", "fadeDuration", "triggerInset"];

/** Options that `.pt-anim` reads. */
export const ANIM_KEYS = [
  "xStart", "xEnd", "yStart", "yEnd",
  "scaleStart", "scaleEnd", "rotateStart", "rotateEnd", "skewStart", "skewEnd",
  "filterStart", "filterEnd", "opacityStart", "opacityEnd",
  "parallax", "pinDistance",
  "range", "ease", "timeline", "composition",
  "transformRange", "transformEase", "transformTimeline", "transformComposition",
  "filterRange", "filterEase", "filterTimeline", "filterComposition",
  "opacityRange", "opacityEase", "opacityTimeline",
  "parallaxRange", "parallaxTimeline", "parallaxComposition",
  "extra", "extraRange", "extraTimeline", "extraComposition",
];

/** `colStart` → `--pt-col-start` */
export function toVarName(key) {
  return "--pt-" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

/** `col-start` → `colStart` (attribute name → option key) */
export function attrToKey(attr) {
  return attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

/**
 * Turn options into a `{ "--pt-…": "value" }` object. Keys not in `keys`
 * and values that are null, undefined or false are skipped.
 */
export function toVars(options, keys) {
  const vars = {};
  for (const key of keys) {
    const value = options[key];
    if (value == null || value === false) continue;
    vars[toVarName(key)] = String(value);
  }
  return vars;
}

/** Same as toVars, as an inline style string: `--pt-x: 0.2; …` */
export function toStyle(options, keys) {
  return Object.entries(toVars(options, keys))
    .map(([name, value]) => `${name}: ${value};`)
    .join(" ");
}

/** Split props into the ones in `keys` and everything else. */
export function pick(props, keys) {
  const picked = {};
  const rest = {};
  for (const [key, value] of Object.entries(props)) {
    (keys.includes(key) ? picked : rest)[key] = value;
  }
  return [picked, rest];
}

/**
 * The modifier class for a layer's `overlap` option:
 * true → always, "desktop" / "mobile" → only on that side of 900px.
 */
export function overlapClass(overlap) {
  if (overlap === "desktop" || overlap === "mobile") {
    return `pt-layer--overlap-${overlap}`;
  }
  return overlap ? "pt-layer--overlap" : "";
}
