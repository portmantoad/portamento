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

// How rough at this size. Two parts: roughness at the edges, which is the
// paper's (about the same in px at any size, so body text shows it too),
// and the ink spreading and the type moving, which grow with the type (on
// body text they'd thicken it and blur its shapes). `k` is the type's size
// against a 36px headline.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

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
    const k = size / 36;
    const blur = (Math.max(0.45, 0.5 * k) * strength).toFixed(3); // how soft the edge is before it's cut: its roughness
    const push = (Math.max(0.9, 1.3 * k) * strength).toFixed(3); // how far the type is nudged
    const wave = (0.5 / Math.max(1, k)).toFixed(3); // the nudging's grain: coarser on bigger type
    const grain = k < 1 ? 1.1 : 0.9; // the paper's grain at the edge
    const rough = (clamp(0.6 * strength, 0.2, 0.9)).toFixed(3); // how much it roughens the edge
    // where the edge is cut: at the type's own edge on body text (no thicker),
    // further out on a headline (the ink spreads)
    const cut = (-2 + 0.5 * clamp(k - 0.5, 0, 1)).toFixed(3);
    const filter = document.createElementNS(NS, "filter");
    filter.id = id;
    for (const [name, value] of Object.entries({
      x: "-3%", y: "-10%", width: "106%", height: "120%", "color-interpolation-filters": "sRGB",
    })) filter.setAttribute(name, value);
    filter.innerHTML = `
      <feTurbulence type="fractalNoise" baseFrequency="${wave}" numOctaves="2" seed="3" result="wave" />
      <feDisplacementMap in="SourceGraphic" in2="wave" scale="${push}" xChannelSelector="R" yChannelSelector="G" result="moved" />
      <feGaussianBlur in="moved" stdDeviation="${blur}" result="soft" />
      <feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="1" seed="7" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.33 0.33 0.33 0 0" result="noise" />
      <feComposite in="soft" in2="noise" operator="arithmetic" k1="0" k2="1" k3="${rough}" k4="${(-rough / 2).toFixed(3)}" result="mixed" />
      <feComponentTransfer in="mixed" result="edge"><feFuncA type="linear" slope="5" intercept="${cut}" /></feComponentTransfer>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="colour" />
      <feComposite in="colour" in2="edge" operator="in" />`;
    defs.append(filter);
    made.set(key, id);
  }
  return `url(#${made.get(key)})`;
}
