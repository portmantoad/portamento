// Options → custom properties & data attributes, shared by custom elements, Svelte, and React.
export const STYLE_PROPS = {
  minHeight: "min-height",
  height: "height",
  blend: "mix-blend-mode",
};
const STYLE_KEYS = Object.keys(STYLE_PROPS);

export const LAYER_KEYS = [
  "cols", "colStart", "colEnd", "alignX", "alignY",
  "translateX", "translateY", "rotate", "scale", "hang", "fadeDuration",
  "widthKeyframes", "widthKeyframesFrom", "widthKeyframesTo",
  ...STYLE_KEYS,
];

export const SCENE_KEYS = [
  "fadeDistance", "fadeDuration", "enterAt", "exitAt", "stackBelow", "fullWidthBelow",
  ...STYLE_KEYS,
];

export const FRAME_KEYS = [
  "stackBelow", "fullWidthBelow", "widthKeyframes", "widthKeyframesFrom", "widthKeyframesTo",
  ...STYLE_KEYS,
];

export const ROW_KEYS = [
  "rowGap", "stackBelow", "fullWidthBelow", "widthKeyframes", "widthKeyframesFrom", "widthKeyframesTo",
  ...STYLE_KEYS,
];

export const GRID_KEYS = ROW_KEYS;

export const ANIM_KEYS = [
  "xFrom", "xHold", "xTo", "yFrom", "yHold", "yTo",
  "scaleFrom", "scaleHold", "scaleTo", "rotateFrom", "rotateHold", "rotateTo",
  "skewFrom", "skewHold", "skewTo",
  "filterFrom", "filterHold", "filterTo", "opacityFrom", "opacityHold", "opacityTo",
  "parallax", "drift", "parallaxHorizon",
  "range", "ease", "timeline", "composition",
  "enterRange", "exitRange", "enterEase", "exitEase",
  "transformRange", "transformEase", "transformTimeline", "transformComposition",
  "filterRange", "filterEase", "filterTimeline", "filterComposition",
  "opacityRange", "opacityEase", "opacityTimeline",
  "parallaxRange", "parallaxTimeline", "parallaxComposition",
  "keyframes", "keyframesRange", "keyframesTimeline", "keyframesComposition",
  "blend",
];

// The animation options a layer takes too (it animates itself): all but blend, which it has already.
export const LAYER_ANIM_KEYS = ANIM_KEYS.filter((key) => key !== "blend");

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

// Your own named widths, from defineWidths() or <html data-pt-widths="phone:700">.
const customWidths = {};
let htmlWidths = { source: null, map: {} };

export function defineWidths(widths) {
  for (const [name, px] of Object.entries(widths)) customWidths[name] = parseFloat(px);
}

export function resolveWidth(name) {
  if (typeof name === "number") return Number.isFinite(name) ? name : undefined;
  if (/^\d+(\.\d+)?(px)?$/.test(name)) return parseFloat(name);
  if (name in customWidths) return customWidths[name];
  if (typeof document !== "undefined") {
    const source = document.documentElement?.dataset.ptWidths ?? "";
    if (source !== htmlWidths.source) {
      htmlWidths = { source, map: {} };
      for (const part of source.trim().split(/\s+/).filter(Boolean)) {
        const at = part.indexOf(":");
        if (at > 0) htmlWidths.map[part.slice(0, at)] = parseFloat(part.slice(at + 1));
      }
    }
    if (name in htmlWidths.map) return htmlWidths.map[name];
  }
  return WIDTH_PRESETS[name];
}

// Splits on spaces outside brackets, so "@700:max(75lvh, 38rem)" stays whole.
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let part = "";
  for (const c of text.trim()) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (/\s/.test(c) && depth === 0) {
      if (part) parts.push(part);
      part = "";
    } else {
      part += c;
    }
  }
  if (part) parts.push(part);
  return parts;
}

export const RESPONSIVE_KEYS = new Set([
  "colStart", "colEnd", "alignX", "alignY", "translateX", "translateY", "rotate", "scale",
  "hang", "minHeight", "height", "rowGap",
  "xFrom", "xHold", "xTo", "yFrom", "yHold", "yTo",
  "scaleFrom", "scaleHold", "scaleTo", "rotateFrom", "rotateHold", "rotateTo",
  "skewFrom", "skewHold", "skewTo", "opacityFrom", "opacityHold", "opacityTo",
  "parallax", "drift",
]);

const BREAKPOINT_KEYS = new Set(["stackBelow", "fullWidthBelow"]);

function parseWidthPx(token) {
  const px = resolveWidth(token);
  if (!Number.isFinite(px)) {
    throw new Error(
      `portamento: unknown width "${token}" in fluid stops (use px, ${Object.keys(WIDTH_PRESETS).join(", ")}, or a name from defineWidths())`,
    );
  }
  return px;
}

/**
 * Parses fluid stops (smooth ramps and/or hard `@width` steps):
 *   - Smooth string: `"xs:-10vw xl:-30vw"`
 *   - Step string:   `"2 @phone:8"` or `"1 @phone:4 @lg:6"`
 *   - Object smooth: `{ xs: "-10vw", xl: "-30vw" }`
 *   - Object step:   `{ phone: [2, 8] }` or `{ base: 2, "@phone": 8 }`
 * Returns sorted `[px, valueString][]`, or `null` for a plain single value.
 */
export function parseFluidStops(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const raw = Object.entries(value);
    let baseVal = null;
    const items = [];
    for (const [k, v] of raw) {
      if (v == null) continue;
      if (k === "base") {
        baseVal = String(v);
      } else if (k.startsWith("@")) {
        items.push({ px: parseWidthPx(k.slice(1)), step: true, to: String(v) });
      } else if (Array.isArray(v) && v.length === 2) {
        items.push({ px: parseWidthPx(k), tuple: [String(v[0]), String(v[1])] });
      } else {
        items.push({ px: parseWidthPx(k), value: String(v) });
      }
    }
    items.sort((a, b) => a.px - b.px);
    const stops = [];
    let current = baseVal;
    for (const item of items) {
      if (item.tuple) {
        stops.push([item.px, item.tuple[0]], [item.px, item.tuple[1]]);
        current = item.tuple[1];
      } else if (item.step) {
        if (current != null) stops.push([item.px, current]);
        stops.push([item.px, item.to]);
        current = item.to;
      } else {
        stops.push([item.px, item.value]);
        current = item.value;
      }
    }
    return stops.length ? stops : baseVal != null ? [[0, baseVal]] : null;
  }

  if (typeof value === "string" && value.includes(":")) {
    const parts = splitTopLevel(value);
    const parsed = [];
    let baseVal = null;
    for (const part of parts) {
      const at = part.indexOf(":");
      if (at === -1) {
        baseVal = part;
        continue;
      }
      const key = part.slice(0, at);
      const val = part.slice(at + 1);
      if (key.startsWith("@")) {
        parsed.push({ px: parseWidthPx(key.slice(1)), step: true, to: val });
      } else {
        parsed.push({ px: parseWidthPx(key), value: val });
      }
    }
    parsed.sort((a, b) => a.px - b.px);
    const stops = [];
    let current = baseVal;
    for (const item of parsed) {
      if (item.step) {
        if (current != null) stops.push([item.px, current]);
        stops.push([item.px, item.to]);
        current = item.to;
      } else {
        stops.push([item.px, item.value]);
        current = item.value;
      }
    }
    return stops.length ? stops : null;
  }

  return null;
}

// Column shorthand: "1..6", "body" (1..12), "full" (0..13), "left..6" (0..6), "4..right" (4..13), "5" (5..5).
function parseColEndpoint(token) {
  if (token === "left") return "0";
  if (token === "right") return "13";
  return token;
}

function parseColsToken(token) {
  const s = String(token).trim();
  if (s === "body") return ["1", "12"];
  if (s === "full") return ["0", "13"];
  const dots = s.indexOf("..");
  if (dots !== -1) {
    return [parseColEndpoint(s.slice(0, dots).trim()), parseColEndpoint(s.slice(dots + 2).trim())];
  }
  const col = parseColEndpoint(s);
  return [col, col];
}

// Expands `cols` shorthand (plain or fluid stops) into `{ colStart, colEnd }` without clobbering explicit ones.
function expandCols(options) {
  if (options.cols == null || options.cols === false) return options;
  const stops = parseFluidStops(options.cols);
  if (stops) {
    const startStops = stops.map(([px, v]) => [px, parseColsToken(v)[0]]);
    const endStops = stops.map(([px, v]) => [px, parseColsToken(v)[1]]);
    return {
      ...options,
      colStart: options.colStart ?? startStops,
      colEnd: options.colEnd ?? endStops,
    };
  }
  const [cs, ce] = parseColsToken(options.cols);
  return {
    ...options,
    colStart: options.colStart ?? cs,
    colEnd: options.colEnd ?? ce,
  };
}

// Each key list as a set, made once per list.
const keySets = new WeakMap();
const keySet = (keys) => {
  let set = keySets.get(keys);
  if (!set) keySets.set(keys, (set = new Set(keys)));
  return set;
};

// First value, plus (next - this) × progress per segment; tan(atan2(a, b)) is a / b as a number.
export function fluidStopsValue(stops) {
  if (stops.length === 1) return stops[0][1];
  let expr = stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [w0, v0] = stops[i - 1];
    const [w1, v1] = stops[i];
    if (v1 === v0) continue;
    if (w1 === w0) {
      expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(var(--_pt-vw, 100vw) - ${w0}px + 0.02px, 1px)) * 1e5, 1)`;
      continue;
    }
    expr += ` + (${v1} - ${v0}) * clamp(0, tan(atan2(var(--_pt-vw, 100vw) - ${w0}px, ${w1 - w0}px)), 1)`;
  }
  return `calc(${expr})`;
}

// Without tan() (before Chrome 111) fluid stops step instead: each value holds from its width up.
export function fluidStopsStep(stops, width) {
  let value = stops[0][1];
  for (const [w, v] of stops) if (width >= w) value = v;
  return value;
}

function resolveBreakpointLength(value) {
  if (typeof value === "number") return `${value}px`;
  const s = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return `${s}px`;
  const preset = resolveWidth(s);
  if (Number.isFinite(preset) && !/px$/.test(s)) return `${preset}px`;
  return s;
}

const TRANSFORM_KEYS = [
  "xFrom", "xHold", "xTo", "yFrom", "yHold", "yTo",
  "scaleFrom", "scaleHold", "scaleTo", "rotateFrom", "rotateHold", "rotateTo",
  "skewFrom", "skewHold", "skewTo",
  "transformRange", "transformEase", "transformTimeline", "transformComposition",
];
const TRANSFORM_HOLD_KEYS = ["xHold", "yHold", "scaleHold", "rotateHold", "skewHold"];
const ENTER_EXIT_KEYS = ["enterRange", "exitRange", "enterEase", "exitEase"];

const isSet = (v) => v != null && v !== false;

/** Returns space-separated channel tokens for `data-pt-channels`, or undefined if none. */
export function animChannels(options) {
  const ch = [];
  if (TRANSFORM_KEYS.some((k) => isSet(options[k]))) ch.push("transform");
  if (TRANSFORM_HOLD_KEYS.some((k) => isSet(options[k]))) ch.push("transform-hold");
  if (isSet(options.parallax) || isSet(options.drift)) ch.push("parallax");
  if (isSet(options.filterFrom) || isSet(options.filterHold) || isSet(options.filterTo)) ch.push("filter");
  if (isSet(options.filterHold)) ch.push("filter-hold");
  if (isSet(options.opacityFrom) || isSet(options.opacityHold) || isSet(options.opacityTo)) ch.push("opacity");
  if (isSet(options.opacityHold)) ch.push("opacity-hold");
  if (ENTER_EXIT_KEYS.some((k) => isSet(options[k]))) ch.push("enter-exit");
  return ch.length ? ch.join(" ") : undefined;
}

/** Returns space-separated static transform tokens for `data-pt-static`, or undefined if none. */
export function staticTransforms(options) {
  const st = [];
  if (isSet(options.translateX) || isSet(options.translateY)) st.push("translate");
  if (isSet(options.rotate)) st.push("rotate");
  if (isSet(options.scale)) st.push("scale");
  return st.length ? st.join(" ") : undefined;
}

let warnedParallaxTranslate = false;
export function checkLayerConflicts(options) {
  if (
    !warnedParallaxTranslate &&
    (isSet(options.translateX) || isSet(options.translateY)) &&
    (isSet(options.parallax) || isSet(options.drift))
  ) {
    warnedParallaxTranslate = true;
    console.warn(
      "portamento: combining static translateX/translateY with parallax/drift on the same Layer replaces translate unless parallaxComposition=\"add\" is set; wrap the animated element in <Anim> instead.",
    );
  }
}

export function hasMappedCols(options) {
  const expanded = expandCols(options);
  for (const k of ["colStart", "colEnd"]) {
    const v = expanded[k];
    if (Array.isArray(v) || (v != null && parseFluidStops(v))) return true;
  }
  return false;
}

export function toVars(rawOptions, keys, { width } = {}) {
  const options = keys === LAYER_KEYS || keys.includes("cols") ? expandCols(rawOptions) : rawOptions;
  const vars = {};
  const wanted = keySet(keys);
  for (const key in options) {
    if (key === "cols" || !wanted.has(key)) continue;
    const value = options[key];
    if (value == null || value === false) continue;
    if (key === "hang" && (value === true || value === "")) continue; // a class/attr, not a value
    if (BREAKPOINT_KEYS.has(key)) {
      vars[toCssName(key)] = resolveBreakpointLength(value);
      continue;
    }
    const stops = Array.isArray(value)
      ? value
      : RESPONSIVE_KEYS.has(key)
        ? parseFluidStops(value)
        : null;
    if (stops) {
      const px = (v) => (key in STYLE_PROPS && /^-?[\d.]+$/.test(v) ? `${v}px` : v);
      const normalized = stops.map(([w, v]) => [w, px(v)]);
      vars[toCssName(key)] = width == null ? fluidStopsValue(normalized) : fluidStopsStep(normalized, width);
      if (key === "colStart" || key === "colEnd") vars["--_pt-mapped-cols"] = "1";
      continue;
    }
    const bare = typeof value === "number" || /^-?[\d.]+$/.test(value);
    vars[toCssName(key)] = bare && key in STYLE_PROPS && key !== "blend" ? `${value}px` : String(value);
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
  const wanted = keySet(keys);
  const picked = {};
  const rest = {};
  for (const key in props) (wanted.has(key) ? picked : rest)[key] = props[key];
  return [picked, rest];
}

// Returns "" for slow positive (0 < s <= 0.5), "reverse" for negative (s < 0), or null.
export function slowParallaxMode(parallax, pinned = false) {
  if (pinned || parallax == null || parallax === false) return null;
  const n =
    typeof parallax === "number"
      ? parallax
      : /^\s*(-?[\d.]+)\s*$/.test(String(parallax))
        ? parseFloat(parallax)
        : NaN;
  if (!Number.isFinite(n)) return null;
  if (n < 0) return "reverse";
  if (n > 0 && n <= 0.5) return "";
  return null;
}

export function isSlowParallax(parallax, pinned = false) {
  return slowParallaxMode(parallax, pinned) != null;
}

export function observeSlowLayer(layer) {
  if (typeof ResizeObserver === "undefined") return () => {};
  const inner = layer.querySelector(":scope > .pt-layer__inner");
  if (!inner) return () => {};
  let lastX = "";
  let lastW = "";
  let lastH = "";
  const sync = () => {
    const rect = layer.getBoundingClientRect();
    const x = `${rect.left}px`;
    const w = `${rect.width}px`;
    const h = `${inner.offsetHeight}px`;
    if (x !== lastX) layer.style.setProperty("--_pt-slot-x", (lastX = x));
    if (w !== lastW) layer.style.setProperty("--_pt-slot-w", (lastW = w));
    if (h !== lastH) layer.style.setProperty("--_pt-slot-h", (lastH = h));
  };
  sync();
  const ro = new ResizeObserver(sync);
  ro.observe(layer);
  ro.observe(inner);
  addEventListener("resize", sync, { passive: true });
  return () => {
    ro.disconnect();
    removeEventListener("resize", sync);
    layer.style.removeProperty("--_pt-slot-x");
    layer.style.removeProperty("--_pt-slot-w");
    layer.style.removeProperty("--_pt-slot-h");
  };
}

export function overlapClass(overlap) {
  return overlap ? "pt-layer--overlap" : "";
}
