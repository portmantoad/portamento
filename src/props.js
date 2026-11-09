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
 * slides between them (see "Fluid" in layout.css):
 *
 *   colStart: { 375: 2, 900: 3, 1600: 5 }     or "375:2 900:3 1600:5"
 *   alignX: { xs: 0.5, xl: 0 }                or "xs:.5 xl:0"
 *
 * Widths are numbers (px) or presets. The options become one @keyframes
 * per element, from its narrowest width to its widest; widthMapStyles()
 * returns that CSS and the --pt-fluid properties that run it.
 */

/**
 * Named widths for width maps: Tailwind's breakpoints, plus xs for phones
 * (Tailwind's unprefixed base covers those; a fluid layout needs a width to
 * slide from). Unlike Tailwind's, they're points the layout slides between,
 * not "from here up".
 */
export const WIDTH_PRESETS = { xs: 375, sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 };

/**
 * Options that take width maps, and the property their keyframes set.
 * Columns snap to grid lines; the rest slide. (Sections run their own
 * animations, so they can't take width maps.)
 */
export const RESPONSIVE_PROPS = {
  colStart: "--pt-col-start",
  colEnd: "--pt-col-end",
  alignX: "--pt-align-x",
  alignY: "--pt-align-y",
  minHeight: "min-height",
  rowGap: "row-gap",
};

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

const isResponsive = (key, value) => key in RESPONSIVE_PROPS && parseWidthMap(value) !== null;

// A short stable name for a set of keyframes, so identical maps share one.
function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i);
  return (h >>> 0).toString(36);
}

/**
 * The width maps among `options` as `{ css, vars }`: `css` is an @keyframes
 * rule, `vars` the --pt-fluid / -from / -to properties that run it. Both
 * null when there are no width maps.
 */
export function widthMapStyles(options, keys) {
  const maps = [];
  for (const key of keys) {
    if (!isResponsive(key, options[key])) continue;
    const css = (v) => (typeof v === "string" && /^-?[\d.]+$/.test(v) && STYLE_PROPS[key] ? `${v}px` : v);
    maps.push([RESPONSIVE_PROPS[key], parseWidthMap(options[key]).map(([w, v]) => [w, css(v)])]);
  }
  if (maps.length === 0) return { css: null, vars: null };
  const widths = maps.flatMap(([, stops]) => stops.map(([w]) => w));
  const from = Math.min(...widths);
  const to = Math.max(from + 1, ...widths);
  // Each property gets a 0% and a 100% stop of its own, so it holds below
  // its narrowest width and above its widest.
  const frames = new Map();
  const add = (pct, prop, v) => {
    const at = +pct.toFixed(4);
    if (!frames.has(at)) frames.set(at, new Map());
    frames.get(at).set(prop, v);
  };
  for (const [prop, stops] of maps) {
    add(0, prop, stops[0][1]);
    for (const [w, v] of stops) add(((w - from) / (to - from)) * 100, prop, v);
    add(100, prop, stops.at(-1)[1]);
  }
  const body = [...frames.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([pct, decls]) => `${pct}% { ${[...decls].map(([p, v]) => `${p}: ${v}`).join("; ")} }`)
    .join(" ");
  const name = `pt-fluid-${hash(body)}`;
  return {
    css: `@keyframes ${name} { ${body} }`,
    vars: { "--pt-fluid": name, "--pt-fluid-from": `${from}px`, "--pt-fluid-to": `${to}px` },
  };
}

/**
 * Add generated @keyframes to the page once (browser only), in a shared
 * <style id="pt-fluid-keyframes">. The custom elements use this; the Svelte
 * and React components render their <style> instead, so it also works
 * when rendered on the server.
 */
const injected = new Set();
export function ensureKeyframes(css) {
  if (!css || typeof document === "undefined" || injected.has(css)) return;
  injected.add(css);
  let sheet = document.getElementById("pt-fluid-keyframes");
  if (!sheet) {
    sheet = document.createElement("style");
    sheet.id = "pt-fluid-keyframes";
    document.head.append(sheet);
  }
  sheet.append(`${css}\n`);
}

/**
 * Turn options into a `{ "--pt-…": "value", "mix-blend-mode": … }` object.
 * Keys not in `keys` and values that are null, undefined or false are
 * skipped. A bare number for a regular CSS property gets `px`, like React.
 * Width maps become the --pt-fluid properties; widthMapStyles() has their
 * keyframes.
 */
export function toVars(options, keys) {
  const vars = {};
  const fluid = widthMapStyles(options, keys).vars;
  for (const key of keys) {
    const value = options[key];
    if (value == null || value === false) continue;
    if (isResponsive(key, value)) continue;
    vars[toCssName(key)] =
      typeof value === "number" && key in STYLE_PROPS ? `${value}px` : String(value);
  }
  return fluid ? { ...vars, ...fluid } : vars;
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
