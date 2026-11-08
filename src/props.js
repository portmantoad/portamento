/**
 * Shared prop → CSS mapping used by the custom elements and the Svelte and
 * React wrappers, so all three behave identically.
 *
 * A key like `colStart` becomes the custom property `--pt-col-start`. A few
 * convenience keys (STYLE_PROPS) map straight to ordinary CSS properties
 * instead, e.g. `blend` → `mix-blend-mode`.
 */

/** Convenience keys that set a regular CSS property, not a --pt-* one. */
export const STYLE_PROPS = {
  minHeight: "min-height",
  blend: "mix-blend-mode",
};
const STYLE_KEYS = Object.keys(STYLE_PROPS);

/** Options that `.pt-layer` reads. */
export const LAYER_KEYS = [
  "colStart", "colEnd", "colStartMobile", "colEndMobile",
  "alignX", "alignY", "alignXMobile", "alignYMobile",
  "fluid", "fluidFrom", "fluidTo",
  ...STYLE_KEYS,
];

/** Options that `.pt-section` reads. */
export const SECTION_KEYS = [
  "fadeDistance", "fadeDuration", "triggerInset", "stackBelow",
  ...STYLE_KEYS,
];

/** Options that `.pt-group` reads. */
export const GROUP_KEYS = ["stackBelow", ...STYLE_KEYS];

/** Options that `.pt-row` reads. */
export const ROW_KEYS = ["rowGap", ...STYLE_KEYS];

/** Options that `.pt-anim` reads. */
export const ANIM_KEYS = [
  "xStart", "xMid", "xEnd", "yStart", "yMid", "yEnd",
  "scaleStart", "scaleMid", "scaleEnd", "rotateStart", "rotateMid", "rotateEnd",
  "skewStart", "skewMid", "skewEnd",
  "filterStart", "filterMid", "filterEnd", "opacityStart", "opacityMid", "opacityEnd",
  "parallax", "pinDistance",
  "range", "ease", "timeline", "composition",
  "inRange", "outRange", "inEase", "outEase",
  "transformRange", "transformEase", "transformTimeline", "transformComposition",
  "filterRange", "filterEase", "filterTimeline", "filterComposition",
  "opacityRange", "opacityEase", "opacityTimeline",
  "parallaxRange", "parallaxTimeline", "parallaxComposition",
  "extra", "extraRange", "extraTimeline", "extraComposition",
  "blend",
];

/** `colStart` → `--pt-col-start` */
export function toVarName(key) {
  return "--pt-" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

/** The CSS property a key sets: `colStart` → `--pt-col-start`, `blend` → `mix-blend-mode`. */
export function toCssName(key) {
  return STYLE_PROPS[key] ?? toVarName(key);
}

/** `col-start` → `colStart` (attribute name → option key) */
export function attrToKey(attr) {
  return attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

/**
 * Turn options into a `{ "--pt-…": "value", "mix-blend-mode": … }` object.
 * Keys not in `keys` and values that are null, undefined or false are
 * skipped. A bare number for a regular CSS property gets `px`, like React.
 */
export function toVars(options, keys) {
  const vars = {};
  for (const key of keys) {
    const value = options[key];
    if (value == null || value === false) continue;
    vars[toCssName(key)] =
      typeof value === "number" && key in STYLE_PROPS ? `${value}px` : String(value);
  }
  return vars;
}

/** Same as toVars, but with camelCase names for regular properties (React). */
export function toReactStyle(options, keys) {
  const style = {};
  for (const [name, value] of Object.entries(toVars(options, keys))) {
    const reactName = name.startsWith("--")
      ? name
      : name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    style[reactName] = value;
  }
  return style;
}

/** Same as toVars, as an inline style string: `--pt-align-x: 0.2; …` */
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
