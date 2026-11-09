// Options → custom properties, shared by the custom elements and the Svelte and React components.
export const STYLE_PROPS = {
  minHeight: "min-height",
  blend: "mix-blend-mode",
};
const STYLE_KEYS = Object.keys(STYLE_PROPS);

export const LAYER_KEYS = [
  "colStart", "colEnd", "alignX", "alignY",
  "translateX", "translateY", "rotate", "scale", "bleed",
  "fluid", "fluidFrom", "fluidTo",
  ...STYLE_KEYS,
];

export const SECTION_KEYS = [
  "fadeDistance", "fadeDuration", "triggerInset", "stackBelow",
  ...STYLE_KEYS,
];

export const GROUP_KEYS = ["stackBelow", "fluid", "fluidFrom", "fluidTo", ...STYLE_KEYS];

export const ROW_KEYS = ["rowGap", "stackBelow", "fluid", "fluidFrom", "fluidTo", ...STYLE_KEYS];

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

export function toVarName(key) {
  return "--pt-" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

export function toCssName(key) {
  return STYLE_PROPS[key] ?? toVarName(key);
}

export function attrToKey(attr) {
  return attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

export const WIDTH_PRESETS = { xs: 375, sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 };

export const RESPONSIVE_KEYS = new Set([
  "colStart", "colEnd", "alignX", "alignY", "translateX", "translateY", "rotate", "scale",
  "bleed", "minHeight", "rowGap",
  "xStart", "xMid", "xEnd", "yStart", "yMid", "yEnd",
  "scaleStart", "scaleMid", "scaleEnd", "rotateStart", "rotateMid", "rotateEnd",
  "skewStart", "skewMid", "skewEnd", "opacityStart", "opacityMid", "opacityEnd",
  "parallax",
]);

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

// First value, plus (next - this) × progress per segment; tan(atan2(a, b)) is a / b as a number.
export function widthMapValue(stops) {
  if (stops.length === 1) return stops[0][1];
  let expr = stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [w0, v0] = stops[i - 1];
    const [w1, v1] = stops[i];
    if (w1 === w0) {
      expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(100vw - ${w0}px + 1px, 1px)) * 1e5, 1)`;
      continue;
    }
    expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(100vw - ${w0}px, ${w1 - w0}px)), 1)`;
  }
  return `calc(${expr})`;
}

export function toVars(options, keys) {
  const vars = {};
  for (const key of keys) {
    const value = options[key];
    if (value == null || value === false) continue;
    if (key === "bleed" && (value === true || value === "")) continue; // a class, not a value
    if (isResponsive(key, value)) {
      const px = (v) => (key in STYLE_PROPS && /^-?[\d.]+$/.test(v) ? `${v}px` : v);
      vars[toCssName(key)] = widthMapValue(parseWidthMap(value).map(([w, v]) => [w, px(v)]));
      if (key === "colStart" || key === "colEnd") vars["--_pt-fluid-cols"] = "1"; // rows keep these on mobile
      continue;
    }
    vars[toCssName(key)] =
      typeof value === "number" && key in STYLE_PROPS ? `${value}px` : String(value);
  }
  return vars;
}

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

export function toStyle(options, keys) {
  return Object.entries(toVars(options, keys))
    .map(([name, value]) => `${name}: ${value};`)
    .join(" ");
}

export function pick(props, keys) {
  const picked = {};
  const rest = {};
  for (const [key, value] of Object.entries(props)) {
    (keys.includes(key) ? picked : rest)[key] = value;
  }
  return [picked, rest];
}

export function overlapClass(overlap) {
  if (overlap === "desktop" || overlap === "mobile") {
    return `pt-layer--overlap-${overlap}`;
  }
  return overlap ? "pt-layer--overlap" : "";
}
