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
  "colStart", "colEnd", "alignX", "alignY",
  "fluid", "fluidFrom", "fluidTo",
  ...STYLE_KEYS,
];

/** Options that `.pt-section` reads. */
export const SECTION_KEYS = [
  "fadeDistance", "fadeDuration", "triggerInset", "stackBelow",
  ...STYLE_KEYS,
];

/** Options that `.pt-group` reads. */
export const GROUP_KEYS = ["stackBelow", "fluid", "fluidFrom", "fluidTo", ...STYLE_KEYS];

/** Options that `.pt-row` reads. */
export const ROW_KEYS = ["rowGap", "fluid", "fluidFrom", "fluidTo", ...STYLE_KEYS];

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

/*
 * Width maps: a responsive option takes values per viewport width, and
 * slides between them:
 *
 *   colStart: { 375: 2, 900: 3, 1600: 5 }     or "375:2 900:3 1600:5"
 *   xStart: { xs: "-10vw", xl: "-30vw" }      or "xs:-10vw xl:-30vw"
 *
 * Widths are numbers (px) or presets. A map becomes one calc() that
 * interpolates by viewport width (widthMapValue), written to the option's
 * usual property, so it's a plain computed value: no animation, nothing to
 * inject, and scroll animations read it like any other.
 */

/**
 * Named widths for width maps: Tailwind's breakpoints, plus xs for phones
 * (Tailwind's unprefixed base covers those; a fluid layout needs a width to
 * slide from). Unlike Tailwind's, they're points the layout slides between,
 * not "from here up".
 */
export const WIDTH_PRESETS = { xs: 375, sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 };

/**
 * Options that take width maps: the ones whose values are numbers or
 * lengths. Columns still snap to grid lines; the rest slide.
 */
export const RESPONSIVE_KEYS = new Set([
  "colStart", "colEnd", "alignX", "alignY", "minHeight", "rowGap",
  "xStart", "xMid", "xEnd", "yStart", "yMid", "yEnd",
  "scaleStart", "scaleMid", "scaleEnd", "rotateStart", "rotateMid", "rotateEnd",
  "skewStart", "skewMid", "skewEnd", "opacityStart", "opacityMid", "opacityEnd",
  "parallax",
]);

/** `{ 375: 2, xl: 5 }` or `"375:2 xl:5"` → `[[375, "2"], [1280, "5"]]`, sorted; anything else → null. */
export function parseWidthMap(value) {
  let entries;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    entries = Object.entries(value);
  } else if (typeof value === "string" && value.includes(":")) {
    entries = value.trim().split(/\s+/).map((part) => {
      const at = part.indexOf(":");
      return [part.slice(0, at), part.slice(at + 1)];
    });
  } else {
    return null;
  }
  const stops = [];
  for (const [width, v] of entries) {
    const px = WIDTH_PRESETS[width] ?? (/^\d+(\.\d+)?(px)?$/.test(width) ? parseFloat(width) : NaN);
    if (!Number.isFinite(px)) {
      throw new Error(`portamento: unknown width "${width}" in a width map (use px or ${Object.keys(WIDTH_PRESETS).join(", ")})`);
    }
    stops.push([px, String(v)]);
  }
  return stops.sort((a, b) => a[0] - b[0]);
}

const isResponsive = (key, value) => RESPONSIVE_KEYS.has(key) && parseWidthMap(value) !== null;

/**
 * Sorted stops → one calc() that is the first value up to the first width,
 * slides linearly to each next value by its width, and holds after the
 * last. Each segment adds (next - this) × its progress, where progress is
 * clamp(0, (100vw - from) / (to - from), 1); tan(atan2(a, b)) is a / b as a
 * plain number, which plain division of two lengths isn't yet everywhere.
 */
export function widthMapValue(stops) {
  if (stops.length === 1) return stops[0][1];
  let expr = stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [w0, v0] = stops[i - 1];
    const [w1, v1] = stops[i];
    if (w1 === w0) {
      // two values at one width: a hard switch there
      expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(100vw - ${w0}px, 1px)) * 1e5, 1)`;
      continue;
    }
    expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(100vw - ${w0}px, ${w1 - w0}px)), 1)`;
  }
  return `calc(${expr})`;
}

/**
 * Turn options into a `{ "--pt-…": "value", "mix-blend-mode": … }` object.
 * Keys not in `keys` and values that are null, undefined or false are
 * skipped. A bare number for a regular CSS property gets `px`, like React.
 * Width maps become a calc() that slides between their values.
 */
export function toVars(options, keys) {
  const vars = {};
  for (const key of keys) {
    const value = options[key];
    if (value == null || value === false) continue;
    if (isResponsive(key, value)) {
      const px = (v) => (key in STYLE_PROPS && /^-?[\d.]+$/.test(v) ? `${v}px` : v);
      vars[toCssName(key)] = widthMapValue(parseWidthMap(value).map(([w, v]) => [w, px(v)]));
      // Marks width-mapped columns, so a row keeps them on mobile.
      if (key === "colStart" || key === "colEnd") vars["--_pt-fluid-cols"] = "1";
      continue;
    }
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
