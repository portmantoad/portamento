// Text effects in WebGL, for headlines: chromatic aberration, a fluid
// distortion and a datamosh, driven by scrolling. Loaded only by elements
// that use one (`<pt-text effect="…">`). Docs: README.md (Text effects).
//
// How: one WebGL context for the page (browsers cap how many there may be),
// drawing each element's effect in turn and copying it into a canvas inside
// the element. The element's text is drawn into a texture with its own
// fonts and colours, word by word where the browser laid it out; the text
// itself stays in the page, transparent, for reading, selecting and finding.
// Without WebGL 2, or with reduced motion, it's left as plain text.
//
// The datamosh is the P-frame model from the Tempest of Mild Love video
// (textmosh.py): each frame, the picture so far is moved by a motion vector
// per 16px block (a few of them wrong, as a real encoder's bad matches are),
// and only a little of the difference to the clean text is added back, so
// the letters smear; when scrolling stops, a keyframe puts them back clean.

/** The effects there are. */
export const EFFECTS = ["aberration", "fluid", "mosh"];

const STYLE = `
:where(.pt-fx) { position: relative; }
.pt-fx-canvas { position: absolute; pointer-events: none; z-index: 1; }
/* the text stays, for reading and selecting, but the canvas shows it */
:where(.pt-fx--on) { -webkit-text-fill-color: transparent; text-decoration-color: transparent; }
/* with strokes behind the lines, their copies of the text step aside too */
.pt-fx--on .pt-stroke-copy { visibility: hidden; }`;

// ----------------------------------------------------------------- shaders --

const VERTEX = `#version 300 es
in vec2 pos;
uniform float flip;
out vec2 uv;
void main() {
  uv = vec2(pos.x * 0.5 + 0.5, mix(pos.y * 0.5 + 0.5, 0.5 - pos.y * 0.5, flip));
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 19.19)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.03 + 7.1) * 0.3 + noise(p * 4.01 + 3.7) * 0.1; }`;

// The picture: the text (or the mosh's state), pushed about by a curling
// flow, with red and cyan copies split off it either side.
const SHOW = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 colour;
uniform sampler2D source;
uniform vec2 size;     // px
uniform float time;
uniform float flow;    // px the fluid moves the letters
uniform float scale;   // px across a swirl
uniform float split;   // px between the colours
uniform float stretch; // scroll's pull, px
${NOISE}
vec2 curl(vec2 p) {
  float e = 0.05;
  float n1 = fbm(p + vec2(0, e)), n2 = fbm(p - vec2(0, e)), n3 = fbm(p + vec2(e, 0)), n4 = fbm(p - vec2(e, 0));
  return vec2(n1 - n2, n4 - n3) / (2.0 * e);
}
void main() {
  vec2 px = uv * size;
  vec2 q = px / scale;
  // the flow: a curling field drifting through, the letters carried by it
  vec2 d = flow * 0.35 * curl(q + vec2(time * 0.13, time * 0.07));
  d.y += stretch * (fbm(vec2(q.x * 0.7, time * 0.3)) - 0.5) * 2.0;
  vec2 at = (px - d) / size;
  vec4 base = texture(source, at);
  if (split > 0.0) {
    vec2 o = vec2(split, split * 0.25) / size;
    float r = texture(source, at + o).a;
    float c = texture(source, at - o).a;
    vec4 red = vec4(1.0, 0.12, 0.2, 1.0) * r * 0.85;
    vec4 cyan = vec4(0.1, 0.85, 1.0, 1.0) * c * 0.85;
    vec4 fringe = red + cyan * (1.0 - red.a);
    base = base + fringe * (1.0 - base.a);
  }
  colour = base;
}`;

// The mosh, one frame: the state moved by the blocks' vectors, plus some of
// what changed in the clean text along them. A keyframe is the clean text.
const MOSH = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 colour;
uniform sampler2D state;
uniform sampler2D clean;
uniform vec2 size;     // px
uniform float block;   // px (the mosh's own size uniform)
uniform float phase;   // which set of vectors (they change every few frames)
uniform float amp;     // px a block moves
uniform vec2 drift;    // px every block moves
uniform float wrong;   // share of blocks matched badly
uniform float keep;    // share of blocks whose difference is sent (the rest are skipped)
uniform float refresh; // share of blocks sent whole (intra-coded) each frame
uniform float frame;
uniform float key;     // 1: a keyframe
${NOISE}
void main() {
  vec4 now = texelFetch(clean, ivec2(uv * size), 0);
  if (key > 0.5) { colour = now; return; }
  vec2 px = uv * size;
  vec2 b = floor(px / block);
  // a few blocks a frame are sent whole, as an encoder refreshes some to stop
  // errors piling up: the word comes back, block by block
  if (hash(b * 0.91 + frame * 1.37) < refresh) { colour = now; return; }
  vec2 mv = drift + amp * (vec2(noise(b * 0.35 + phase * 0.61), noise(b * 0.35 + 17.0 + phase * 0.61)) - 0.5) * 2.0;
  if (hash(b + phase * 3.1) < wrong) mv += (hash2(b * 1.7 + phase) - 0.5) * block * 2.5;
  // whole pixels, read exactly: filtered half-pixel reads, frame after
  // frame, blur the state to grey
  ivec2 here = ivec2(px);
  ivec2 from = clamp(here - ivec2(floor(mv + 0.5)), ivec2(0), ivec2(size) - 1);
  // each block's difference sent whole or skipped, as a codec does: sent,
  // the block lands crisp; skipped, it carries whatever it moved
  float sent = step(hash(b * 1.31 + phase * 5.7), keep);
  vec4 s = texelFetch(state, from, 0) + (texelFetch(clean, here, 0) - texelFetch(clean, from, 0)) * sent;
  s.a = clamp(s.a, 0.0, 1.0);
  s.rgb = clamp(s.rgb, 0.0, s.a);
  colour = s;
}`;

// ---------------------------------------------------------------- context --

let shared = null; // { gl, canvas, show, mosh, quad }

function context() {
  if (shared !== null) return shared;
  shared = false;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return shared;
  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`portamento: ${gl.getShaderInfoLog(s)}`);
    return s;
  };
  const program = (fragment) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(p, 0, "pos");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`portamento: ${gl.getProgramInfoLog(p)}`);
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, u: uniforms };
  };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  shared = { gl, canvas, show: program(SHOW), mosh: program(MOSH), lost: false };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    shared.lost = true;
    for (const fx of active) fx.off();
  });
  return shared;
}

function texture(gl, w, h, source = null) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}

// ------------------------------------------------------------ the text --

const transform = (text, how) =>
  how === "uppercase" ? text.toUpperCase()
  : how === "lowercase" ? text.toLowerCase()
  : how === "capitalize" ? text.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  : text;

// The element's text, drawn as the browser laid it out: each word where it
// is, in its own font and colour, onto a canvas `margin` px bigger all round.
function drawText(element, margin, dpr) {
  const box = element.getBoundingClientRect();
  const w = Math.ceil((box.width + margin * 2) * dpr);
  const h = Math.ceil((box.height + margin * 2) * dpr);
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  g.textBaseline = "alphabetic";
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest(".pt-stroke-layer, .pt-fx-canvas") || !n.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const cs = getComputedStyle(node.parentElement);
    g.font = `${cs.fontStyle} ${cs.fontVariant === "small-caps" ? "small-caps" : "normal"} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    g.fillStyle = cs.color;
    const spacing = parseFloat(cs.letterSpacing) || 0;
    const spaced = spacing && "letterSpacing" in g;
    if (spaced) g.letterSpacing = `${spacing}px`;
    const ascent = g.measureText("Hg").fontBoundingBoxAscent;
    // words, or letters when the spacing can't be given to the canvas
    const pattern = spacing && !spaced ? /\S/gu : /\S+/gu;
    for (const m of node.data.matchAll(pattern)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const r = rects[0];
      // (a word broken across lines by a hyphen: drawn where it starts)
      g.fillText(transform(m[0], cs.textTransform), r.left - box.left + margin, r.top - box.top + margin + ascent);
    }
    if (spaced) g.letterSpacing = "0px";
  }
  return { canvas: c, w: c.width, h: c.height };
}

// ------------------------------------------------------------- scrolling --

// How fast the page is scrolling, px a frame, smoothed.
let velocity = 0;
let lastY = 0;
const active = new Set();
let running = false;

function loop() {
  const y = scrollY;
  velocity = velocity * 0.75 + (y - lastY) * 0.25;
  lastY = y;
  const now = performance.now();
  let more = false;
  for (const fx of active) if (fx.frame(now)) more = true;
  if (more || Math.abs(velocity) > 0.05) requestAnimationFrame(loop);
  else running = false;
}
function wake() {
  if (running || !active.size) return;
  running = true;
  lastY = scrollY;
  requestAnimationFrame(loop);
}
addEventListener("scroll", wake, { passive: true });

// --------------------------------------------------------------- effects --

/** What can drive an effect (`when`). */
export const WHEN = ["entering", "leaving", "scrolling", "always"];

// `when` and `rest` as given (lists, or strings such as "entering leaving"
// and "30% 70%"), as lists
const listOf = (v, fallback) => (v == null || v === "" ? fallback : Array.isArray(v) ? v : String(v).split(/[\s,]+/).filter(Boolean));
const restOf = (v) => {
  const [a, b = a] = listOf(v, ["30%", "70%"]).map((x) => Math.min(1, Math.max(0, parseFloat(x) / (/%$/.test(x) || +x > 1 ? 100 : 1))));
  return [Math.min(a, b), Math.max(a, b)];
};

/**
 * Puts `kinds` (from EFFECTS) on an element's text, at `intensity` (1).
 * `when` says what drives them (from WHEN; "entering leaving" unless said):
 * entering and leaving, the effect is strongest as the element comes onto
 * the screen and off it, and gone while it's within `rest` (the band of the
 * screen, from the top, its middle rests in: "30% 70%"); scrolling, the
 * faster the page moves, the stronger; always, at full strength. Returns
 * `update({ kinds, intensity, when, rest, filter })` and `destroy()`.
 * `filter` (a CSS filter, as printed ink's) goes on the drawn text. Leaves
 * the text plain without WebGL 2 or with reduced motion.
 */
export function textEffect(element, { kinds = [], intensity = 1, when, rest, filter = "" } = {}) {
  if (!document.getElementById("pt-fx-style")) {
    const style = document.createElement("style");
    style.id = "pt-fx-style";
    style.textContent = STYLE;
    document.head.append(style);
  }
  let o = {};
  const take = (next) => {
    o = { ...o, ...next };
    o.when = listOf(o.when, ["entering", "leaving"]).filter((w) => WHEN.includes(w));
    o.rest = restOf(o.rest);
  };
  take({ kinds, intensity, when, rest, filter });
  let state = null; // GL resources: { clean, a, b, fbo, w, h, margin }
  let visible = false;
  let shown = -1; // the amount last drawn
  let rolled = false; // the mosh has been run on ahead as it comes in
  let keyed = true;
  let step = 0;
  let frameCount = 0;
  let drawn = false;
  const out = document.createElement("canvas");
  out.className = "pt-fx-canvas";
  out.setAttribute("aria-hidden", "true");
  const motionless = matchMedia("(prefers-reduced-motion: reduce)");

  const fx = {
    off() {
      element.classList.remove("pt-fx--on");
      out.remove();
    },
    // one frame, if it's on screen and has something to do; true while it
    // still has (a fluid in motion, or the page still moving)
    frame(now) {
      if (!visible || !state || shared.lost) return false;
      const a = amount();
      const moving = Math.abs(velocity) > 0.3;
      const flowing = o.kinds.includes("fluid") && a > 0.005;
      const mosh = o.kinds.includes("mosh");
      // the mosh moves on as the page does; once the effect's gone, a keyframe
      const moshing = mosh && moving && a > 0.005;
      const keying = mosh && !keyed && a <= 0.005;
      // coming on screen torn: run on ahead a few frames, as a video's
      // pre-roll, so it doesn't start clean
      if (mosh && !rolled && a > 0.3) {
        rolled = true;
        for (let i = 0; i < 12; i++) render(now, a, true, false, true);
      }
      if (keying) rolled = false;
      if (drawn && Math.abs(a - shown) < 0.002 && !flowing && !moshing && !keying) return false;
      render(now, a, moshing, keying);
      return flowing || moving;
    },
  };

  const release = () => {
    if (!state) return;
    const { gl } = shared;
    for (const t of [state.clean, state.a, state.b]) if (t) gl.deleteTexture(t);
    if (state.fbo) gl.deleteFramebuffer(state.fbo);
    state = null;
  };

  // the text, drawn again (after layout, fonts or the text changed)
  const prepare = () => {
    const ctx = context();
    if (!ctx || ctx.lost || motionless.matches || !o.kinds.length) {
      fx.off();
      release();
      return;
    }
    const { gl } = ctx;
    release();
    const cs = getComputedStyle(element);
    const em = parseFloat(cs.fontSize);
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const margin = Math.ceil(em * 0.35 * Math.max(1, o.intensity));
    const text = drawText(element, margin, dpr);
    state = { w: text.w, h: text.h, margin, dpr, em, clean: texture(gl, text.w, text.h, text.canvas) };
    if (o.kinds.includes("mosh")) {
      state.a = texture(gl, text.w, text.h, text.canvas);
      state.b = texture(gl, text.w, text.h);
      state.fbo = gl.createFramebuffer();
    }
    out.width = text.w;
    out.height = text.h;
    Object.assign(out.style, {
      left: `${-margin - element.clientLeft}px`,
      top: `${-margin - element.clientTop}px`,
      width: `${text.w / dpr}px`,
      height: `${text.h / dpr}px`,
      filter: o.filter || "",
    });
    if (!out.isConnected) element.append(out);
    element.classList.add("pt-fx", "pt-fx--on");
    keyed = true;
    drawn = false;
    shown = -1;
    rolled = false;
    fx.frame(performance.now());
    wake();
  };

  // how much of the effect now, 0 to 1: by where the element is on the
  // screen, how fast the page moves, or always
  const amount = () => {
    const when = o.when;
    let a = when.includes("always") ? 1 : 0;
    if (when.includes("entering") || when.includes("leaving")) {
      const r = element.getBoundingClientRect();
      const middle = (r.top + r.height / 2) / innerHeight; // 0 at the top of the screen, 1 at the bottom
      const [top, bottom] = o.rest;
      const ease = (t) => t * t * (3 - 2 * t);
      if (when.includes("entering") && middle > bottom) a = Math.max(a, ease(Math.min(1, (middle - bottom) / Math.max(0.05, 1 - bottom))));
      if (when.includes("leaving") && middle < top) a = Math.max(a, ease(Math.min(1, (top - middle) / Math.max(0.05, top))));
    }
    if (when.includes("scrolling")) a = Math.max(a, Math.min(1, Math.abs(velocity) / 30));
    return a;
  };

  // one frame of the effect at `a`: the mosh moved on a frame (moshing) or
  // to a keyframe (keying), then the picture; `ahead`: the mosh only, not shown
  const render = (now, a, moshing, keying, ahead = false) => {
    const { gl, canvas, show, mosh: m } = shared;
    const { w, h, dpr, em } = state;
    const k = o.intensity;
    if (canvas.width < w || canvas.height < h) {
      canvas.width = Math.max(canvas.width, w);
      canvas.height = Math.max(canvas.height, h);
    }
    let source = state.clean;
    if (o.kinds.includes("mosh")) {
      const key = keying;
      if (moshing || key) {
        frameCount++;
        if (frameCount % 4 === 0) step++;
        gl.useProgram(m.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, state.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, state.b, 0);
        gl.viewport(0, 0, w, h);
        gl.uniform1f(m.u.flip, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, state.a);
        gl.uniform1i(m.u.state, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, state.clean);
        gl.uniform1i(m.u.clean, 1);
        gl.uniform2f(m.u.size, w, h);
        gl.uniform1f(m.u.block, 16 * dpr);
        gl.uniform1f(m.u.phase, step);
        gl.uniform1f(m.u.amp, (0.4 + 1.8 * a) * dpr * k);
        // (a slight lean the way the page moves; most of the motion is the
        // blocks' own, so the word stays where it is, torn up in blocks)
        gl.uniform2f(m.u.drift, 0, Math.max(-0.6, Math.min(0.6, (ahead ? 10 : velocity) * 0.02)) * dpr * k);
        gl.uniform1f(m.u.wrong, 0.02 + 0.04 * a * k);
        // how many blocks get their difference sent: the stronger the
        // effect, the fewer, and the more it smears
        gl.uniform1f(m.u.keep, 0.75 - 0.45 * a * Math.min(1.5, k));
        gl.uniform1f(m.u.refresh, 0.05);
        gl.uniform1f(m.u.frame, frameCount % 1000);
        gl.uniform1f(m.u.key, key ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        [state.a, state.b] = [state.b, state.a];
        keyed = key;
      }
      source = state.a;
    }
    if (ahead) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(show.p);
    gl.viewport(0, canvas.height - h, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(show.u.flip, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform1i(show.u.source, 0);
    gl.uniform2f(show.u.size, w, h);
    gl.uniform1f(show.u.time, now / 1000);
    const fluid = o.kinds.includes("fluid");
    gl.uniform1f(show.u.flow, fluid ? em * dpr * 0.18 * a * k : 0);
    gl.uniform1f(show.u.scale, em * dpr * 0.9);
    gl.uniform1f(show.u.stretch, fluid ? Math.max(-1, Math.min(1, velocity / 25)) * em * dpr * 0.12 * a * k : 0);
    gl.uniform1f(show.u.split, o.kinds.includes("aberration") ? em * dpr * 0.12 * a * k : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const g = out.getContext("2d");
    g.clearRect(0, 0, w, h);
    g.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
    drawn = true;
    shown = a;
  };

  // on screen or not; laid out again when it changes size; drawn again
  // once its fonts are in
  const seen = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) {
      active.add(fx);
      wake();
    } else active.delete(fx);
  }, { rootMargin: "20% 0px" });
  seen.observe(element);
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(prepare);
  };
  let lastSize = "";
  const resized = new ResizeObserver(() => {
    const size = `${element.clientWidth}x${element.clientHeight}`;
    if (size !== lastSize) {
      lastSize = size;
      later();
    }
  });
  resized.observe(element);
  const edited = new MutationObserver((records) => {
    if (records.some((r) => !(r.target.closest?.(".pt-stroke-layer") || r.target === out || [...r.addedNodes, ...r.removedNodes].every((n) => n === out || n.classList?.contains("pt-stroke-layer") || n.classList?.contains("pt-stroke-probe"))))) later();
  });
  edited.observe(element, { childList: true, subtree: true, characterData: true });
  document.fonts?.ready.then(later);
  motionless.addEventListener?.("change", later);
  later();

  return {
    update(next = {}) {
      take(next);
      later();
    },
    destroy() {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      edited.disconnect();
      motionless.removeEventListener?.("change", later);
      active.delete(fx);
      release();
      fx.off();
      element.classList.remove("pt-fx");
    },
  };
}
