// Ink: text that looks printed. An SVG filter on the text's own shapes, so
// any colour on any background: the glyphs nudged about by noise (type
// pressed into soft paper), then their edges softened, roughened with a
// finer noise and cut back hard, so the ink spreads unevenly past them (ink
// gain). Their colour is kept: each ink spreads in its own colour. Docs:
// README.md (Printed ink).
//
// Made so every browser draws it, and quickly: the noise is the filter's own
// (feTurbulence), since Safari draws nothing for a filter with an image in
// it; and the ink's colour comes from blurring the text once, not from
// thickening it (feMorphology), which is slow where filters run on the CPU.

const NS = "http://www.w3.org/2000/svg";
let defs = null;
const made = new Map(); // key → filter id

// How strong at this size: in step with the type, so the roughness is the
// same share of a letter at any size (a headline's as rough as it looks
// printed; body text barely, and stays easy to read).
const scaled = (px, strength) => Math.max(0.2, px / 36) * strength;

/**
 * A CSS filter value that prints text set at `fontSize` px, made once per
 * size (to a quarter px) and strength (1 is the default; 0 is none).
 */
export function inkFilter(fontSize, strength = 1) {
  if (!(strength > 0) || !(fontSize > 0)) return "none";
  const size = Math.round(fontSize * 4) / 4;
  const key = `${size}/${strength}`;
  if (!made.has(key)) {
    if (!defs) {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", "0");
      svg.setAttribute("height", "0");
      svg.style.cssText = "position: absolute; width: 0; height: 0; overflow: hidden";
      defs = document.createElementNS(NS, "defs");
      svg.append(defs);
      document.body.append(svg);
    }
    const id = `pt-ink-${made.size + 1}`;
    const k = scaled(size, strength);
    const blur = (0.5 * k).toFixed(3); // the ink's spread
    const push = (1.3 * k).toFixed(3); // how far the type is nudged
    const wave = (0.45 / Math.max(1, k)).toFixed(3); // the nudging's grain: coarser on bigger type
    const filter = document.createElementNS(NS, "filter");
    filter.id = id;
    for (const [name, value] of Object.entries({
      x: "-3%", y: "-10%", width: "106%", height: "120%", "color-interpolation-filters": "sRGB",
    })) filter.setAttribute(name, value);
    filter.innerHTML = `
      <feTurbulence type="fractalNoise" baseFrequency="${wave}" numOctaves="2" seed="3" result="wave" />
      <feDisplacementMap in="SourceGraphic" in2="wave" scale="${push}" xChannelSelector="R" yChannelSelector="G" result="moved" />
      <feGaussianBlur in="moved" stdDeviation="${blur}" result="soft" />
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.33 0.33 0.33 0 0" result="noise" />
      <feComposite in="soft" in2="noise" operator="arithmetic" k1="0" k2="1" k3="${(0.4 * Math.min(1.5, strength)).toFixed(3)}" k4="-0.2" result="mixed" />
      <feComponentTransfer in="mixed" result="edge"><feFuncA type="linear" slope="5" intercept="-1.5" /></feComponentTransfer>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="colour" />
      <feComposite in="colour" in2="edge" operator="in" />`;
    defs.append(filter);
    made.set(key, id);
  }
  return `url(#${made.get(key)})`;
}
