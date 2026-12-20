// Strokes behind lines of text, the way Rooster King's poems have them: each
// line on its own stroke, the stroke picked by the line's length, and no
// stroke repeated on neighbouring lines. A stroke is an image drawn as a
// nine-slice (its brushy ends keep their shape and the middle stretches), so
// it fits the line at any size. The strokes are made ahead of time, by hand
// or rendered elsewhere: a pack, or images. Docs: README.md.

// ---------------------------------------------------------------- strokes --

/**
 * A pack: a set of strokes made ahead of time (scanned, painted by hand,
 * rendered elsewhere), as one sprite with a manifest. `url` is the pack's
 * folder (with a pack.json in it) or the manifest itself:
 *
 *   { "name": "…", "sprite": "strokes.png", "height": 100,
 *     "widths": [143, 177, …], "cap": 0.4 }
 *
 * The strokes are the sprite's rows, `height` px each, each as wide as its
 * entry in `widths`; `cap` is how much of each end, as a share of the
 * height, is brushy and shouldn't stretch. (Or "files": [{ "src", "width"
 * }] for one image each.) With `color`, each stroke is used as a shape and
 * filled with it, so one pack can be any colour.
 *
 * "scales" gives sharper copies for big type: for a sprite, a sprite laid
 * out the same at each scale ({ "2": "strokes@2x.webp" }); for files, where
 * each file's copy is ({ "2": "@2x/{name}.webp" }, {name} its name without
 * the extension). scripts/upscale-packs.py makes them. A line shown bigger
 * than the pack's height on its screen gets the smallest that covers it,
 * fetched when it's first needed.
 */
export async function packStrokes(url, { color } = {}) {
  const at = new URL(url.endsWith(".json") ? url : url.replace(/\/?$/, "/pack.json"), location.href);
  const pack = await (await fetch(at)).json();
  const load = async (src) => {
    const img = new Image();
    img.src = new URL(src, at).href;
    await img.decode();
    return img;
  };
  const h = pack.height;
  const pieces = pack.files
    ? await Promise.all(pack.files.map(async (f) => ({ img: await load(f.src), x: 0, y: 0, w: f.width })))
    : await load(pack.sprite).then((sprite) => pack.widths.map((w, i) => ({ img: sprite, x: 0, y: i * h, w })));
  const ends = Math.round((pack.cap ?? 0.12) * h);
  const scales = pack.scales
    ? Object.entries(pack.scales).map(([f, pattern]) => [+f, pattern]).sort((a, b) => a[0] - b[0])
    : [];
  const sheets = new Map(); // a sprite's sharper copies, each fetched once
  const blobUrls = new Set();
  const track = (u) => {
    if (typeof u === "string" && u.startsWith("blob:")) blobUrls.add(u);
    return u;
  };
  const result = await Promise.all(
    pieces.map(async ({ img, x, y, w }, id) => {
      const c = canvas(w, h);
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, x, y, w, h, 0, 0, w, h);
      if (color) {
        g.globalCompositeOperation = "source-in";
        g.fillStyle = color;
        g.fillRect(0, 0, w, h);
      }
      const url = track(await toURL(c));
      const stroke = { id, height: h, ratio: w / h, left: ends, right: ends, ink: inkOf(c), url: () => Promise.resolve(url) };
      if (scales.length) {
        // a sharper copy for a line shown `need` device px tall: the smallest
        // scale that covers it (none, under the pack's own height)
        const name = pack.files ? pack.files[id].src.replace(/^.*\//, "").replace(/\.[^.]*$/, "") : null;
        const sharper = new Map();
        stroke.sharp = (need) => {
          if (!(need > h * 1.1)) return Promise.resolve({ url, scale: 1 });
          const [f, pattern] = scales.find(([f]) => h * f >= need * 0.9) ?? scales.at(-1);
          if (!sharper.has(f)) {
            // a file of its own, or its row cut from the sprite's copy
            if (!name && !sheets.has(f)) sheets.set(f, load(pattern));
            const source = name ? load(pattern.replace("{name}", name)) : sheets.get(f);
            sharper.set(f, source.then(async (big) => {
              if (!color && name) return { url: big.src, scale: f };
              const cb = canvas(name ? big.naturalWidth : Math.round(w * f), name ? big.naturalHeight : h * f);
              const gb = cb.getContext("2d");
              if (name) gb.drawImage(big, 0, 0);
              else gb.drawImage(big, x * f, y * f, cb.width, cb.height, 0, 0, cb.width, cb.height);
              if (color) {
                gb.globalCompositeOperation = "source-in";
                gb.fillStyle = color;
                gb.fillRect(0, 0, cb.width, cb.height);
              }
              return { url: track(await toURL(cb)), scale: f };
            }).catch(() => ({ url, scale: 1 }))); // (missing: the pack's own)
          }
          return sharper.get(f);
        };
      }
      return stroke;
    }),
  );
  result.revoke = () => {
    for (const u of blobUrls) URL.revokeObjectURL(u);
    blobUrls.clear();
  };
  return result;
}

/**
 * Strokes from images you have, such as Rooster King's: an image URL, or
 * { src, cap } where cap is how much of each end (as a share of the image's
 * height) is brushy and shouldn't stretch.
 */
export async function imageStrokes(images, { cap = 0.12 } = {}) {
  return Promise.all(
    images.map(async (entry, id) => {
      const { src, cap: own } = typeof entry === "string" ? { src: entry } : entry;
      const img = new Image();
      img.src = src;
      await img.decode();
      const h = img.naturalHeight;
      const ends = Math.round((own ?? cap) * h);
      const c = canvas(img.naturalWidth, h);
      c.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0);
      return { id, height: h, ratio: img.naturalWidth / h, left: ends, right: ends, ink: inkOf(c), url: () => Promise.resolve(src) };
    }),
  );
}

// ------------------------------------------------------------------- text --

const STYLE = `
:where(.pt-stroked) { position: relative; isolation: isolate; }
/* a container, so each line's copy of the text is as wide as the element
   (100cqw is its padding box) and aligns as it does */
.pt-stroke-layer { position: absolute; inset: 0; z-index: -1; pointer-events: none; container-type: inline-size; }
.pt-stroke {
  position: absolute; box-sizing: border-box;
}
.pt-stroke-bg {
  position: absolute; inset: 0; box-sizing: border-box;
  border: 1px solid transparent; border-image-repeat: stretch;
}
.pt-stroke-text { position: absolute; left: 0; right: 0; overflow: clip; }
/* the copy breaks only where the element's text broke (breakCopy puts a
   <br> there), never by itself: re-wrapped, a hair wider or narrower than the
   element, a word near a line's end could move and be cut off */
.pt-stroke-copy { position: absolute; margin: 0; padding: 0; -webkit-text-fill-color: currentcolor; white-space: nowrap; }
@supports (text-wrap-mode: nowrap) { .pt-stroke-copy { white-space: revert; text-wrap-mode: nowrap; } }
/* both ends given: clip-path can't blend into none, it would flip halfway */
/* the element's own text hidden while each line shows a copy of it, cut to
   the line: to uncover it with the ink, or to indent it (stagger) */
:where(.pt-stroked--clip) { -webkit-text-fill-color: transparent; text-decoration-color: transparent; }
:where(.pt-stroked--clip) > :not(.pt-stroke-layer),
:where(.pt-stroked--clip) > :not(.pt-stroke-layer) * {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
/* a live box (a box maker's mount): painted bigger than it's shown and cropped
   to its element, in quarters (a strip of tape: halves), each pinned to its
   own corner, cross-fading into each other across the middle; added, their
   weights come to exactly 1 (plus-lighter), so the seam can't show as a
   lighter or darker band */
.pt-surface { position: absolute; inset: 0; isolation: isolate; }
.pt-surface-row { position: absolute; left: 0; right: 0; isolation: isolate; }
.pt-surface-row--off { display: none; }
.pt-crop {
  position: absolute; inset: 0; background-repeat: no-repeat; mix-blend-mode: plus-lighter;
  --_s: 16px;
  --_l: linear-gradient(to right, #000 calc(50% - var(--_s)), #0000 calc(50% + var(--_s)));
  --_r: linear-gradient(to right, #0000 calc(50% - var(--_s)), #000 calc(50% + var(--_s)));
  --_t: linear-gradient(to bottom, #000 calc(50% - var(--_s)), #0000 calc(50% + var(--_s)));
  --_b: linear-gradient(to bottom, #0000 calc(50% - var(--_s)), #000 calc(50% + var(--_s)));
  -webkit-mask-composite: source-in; mask-composite: intersect;
}
.pt-crop--tl { background-position: left top; -webkit-mask-image: var(--_l), var(--_t); mask-image: var(--_l), var(--_t); }
.pt-crop--tr { background-position: right top; -webkit-mask-image: var(--_r), var(--_t); mask-image: var(--_r), var(--_t); }
.pt-crop--bl { background-position: left bottom; -webkit-mask-image: var(--_l), var(--_b); mask-image: var(--_l), var(--_b); }
.pt-crop--br { background-position: right bottom; -webkit-mask-image: var(--_r), var(--_b); mask-image: var(--_r), var(--_b); }
.pt-crop--l { background-position: left top; -webkit-mask-image: var(--_l); mask-image: var(--_l); }
.pt-crop--r { background-position: right top; -webkit-mask-image: var(--_r); mask-image: var(--_r); }
@keyframes pt-stroke-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes pt-stroke-fade { from { opacity: 0; translate: -0.6em 0; } to { opacity: 1; translate: 0 0; } }
@keyframes pt-stroke-show { from { opacity: 0; } to { opacity: 1; } }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    :where([data-pt-stroke-reveal]) > .pt-stroke-layer > .pt-stroke {
      view-timeline: --pt-stroke-line;
      animation: ease-out both;
      animation-timeline: --pt-stroke-line;
      animation-range: var(--pt-stroke-range);
    }
    :where([data-pt-stroke-reveal="wipe"]) > .pt-stroke-layer > .pt-stroke { animation-name: pt-stroke-wipe; }
    :where([data-pt-stroke-reveal="fade"]) > .pt-stroke-layer > .pt-stroke { animation-name: pt-stroke-fade; }
    /* each line's copy of the text, uncovered as the ink arrives, keeping
       pace with the stroke's own wipe or fade (only when reveal is active) */
    :where([data-pt-stroke-reveal]) > .pt-stroke-layer > .pt-stroke > .pt-stroke-text {
      animation: ease-out both;
      animation-timeline: --pt-stroke-line;
      animation-range: var(--pt-stroke-range);
    }
  }
}`;

/**
 * Puts a stroke behind each line of an element's text, and does it again
 * when the element changes size. Lines keep their stroke while it still
 * fits, and no line gets a stroke used in the `avoid` lines before it
 * unless nothing else comes close. Strokes are placed by their ink: with
 * `padY: "touch"` each line's ink fills its line-height, so lines' strokes
 * touch (or a number of em above and below the text), and `padX: "auto"`
 * leaves as much room beside the text as above it (or a number of em).
 * `stagger` (em) indents lines by a step or two, now and then, text and
 * stroke together, as Rooster King's poems were set (with clipText only).
 * `grid` (a CSS length, or px; by default the element's --pt-grid, which
 * portamento/typography.css sets to 0.25rem) snaps all of it to a baseline
 * grid: the room beside the text and the indents are whole grid steps, each
 * stroke's ink starts and ends on a gridline (counted from the element's
 * content edge), and touching strokes meet exactly at their line boxes.
 *
 * `reveal` brings each line's stroke in as it scrolls into view: "wipe"
 * uncovers it left to right, "fade" fades it in; false shows it as it is.
 * With `clipText` (the default) the text is only seen where the ink has
 * arrived. `before` (a function) gives the strokes the lines just before
 * this element used (or a promise of them), so a page sharing one set
 * doesn't repeat across elements either. Returns a function that takes the
 * strokes away; its `strokes()` gives the strokes each line has now, and
 * its `ready` resolves once they first have them.
 *
 * With `box`, one surface covers the whole element (its padding box) instead
 * of one per line: `strokes` is then either a set of images, picked by
 * proportion, or a box maker (tapeBoxes(), paperBoxes()) that mounts a live
 * box, which follows the element as it's resized without stretching or
 * being painted again (or, a maker without mount, paints one to fit).
 * `variant` makes a different one at the same size.
 *
 * `ink` (a function giving a CSS filter, such as portamento/text's printed
 * ink) filters each line's copy of the text, and not the strokes: the lines
 * then always carry copies.
 */
export function strokeText(
  element,
  { strokes, overhangX = "auto", overhangY = "touch", stagger = 0, grid, avoid = 3, reveal = "wipe", clipText = true, before, box: asBox = false, variant = 0, ink } = {},
) {
  if (!document.getElementById("pt-strokes-style")) {
    const style = document.createElement("style");
    style.id = "pt-strokes-style";
    style.textContent = STYLE;
    document.head.prepend(style);
  }
  element.classList.add("pt-stroked");
  if (reveal) element.dataset.ptStrokeReveal = reveal;
  const layer = document.createElement("span");
  layer.className = "pt-stroke-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  element.prepend(layer);

  // the reveal runs only with scroll timelines and motion; only then is the
  // text clipped
  const running = !!reveal && CSS.supports("animation-timeline: view()") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const display = getComputedStyle(element).display;
  // the lines carry copies of the text when the ink uncovers it, or when
  // they're indented (stagger), which needs no motion, or when the text is
  // printed (ink: the filter goes on the copies, not on the strokes)
  const clipping = (running || stagger > 0 || !!ink) && (clipText || !!ink) && !(display.startsWith("inline") && display !== "inline-block");

  let chosen = [];
  let version = 0;
  let frame = 0;
  let laidOut;
  const ready = new Promise((done) => (laidOut = done));
  const state = new WeakMap(); // line → { stroke, box, range, indent, band }

  // where a line's copy of the text sits in it
  const place = (line) => {
    const { box } = state.get(line);
    const copy = line.querySelector(".pt-stroke-copy");
    if (copy) {
      // the copy shows through a window just its own line tall, so the lines
      // above and below (shifted, if indented) don't show
      // (a box, sized in %, may have moved with its element since it was
      // laid: measured from where it is now, its window the whole element)
      const [x, y] = asBox ? [line.offsetLeft, line.offsetTop] : [box.x, box.y];
      const band = asBox ? [-1, element.clientHeight + 1] : state.get(line).band;
      Object.assign(copy.parentNode.style, { top: `${band[0] - y}px`, height: `${band[1] - band[0]}px` });
      const cs = getComputedStyle(element);
      const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      Object.assign(copy.style, {
        filter: ink ? ink() : "",
        left: `${parseFloat(cs.paddingLeft) - (x - state.get(line).indent)}px`,
        top: `${parseFloat(cs.paddingTop) - band[0]}px`,
        // the element's own content width (the layer is a container the size
        // of its padding box), so centred or right-aligned lines sit where
        // the element's do; the copy doesn't wrap, so a hair off is harmless
        width: `calc(100cqw - ${padX}px)`,
      });
    }
  };

  // a window in a line for its copy of the text (filled by fillCopy)
  const copyText = () => {
    const wrap = document.createElement("span");
    wrap.className = "pt-stroke-text";
    const copy = document.createElement("div");
    copy.className = "pt-stroke-copy";
    wrap.append(copy);
    return wrap;
  };

  // the text, copied afresh, broken into lines exactly where the element's
  // own text is (breaks: from textBreaks, measured with the lines); `last`
  // says whether this copy shows the element's last line, which justified
  // text leaves ragged
  const fillCopy = (line, breaks, last) => {
    const copy = line.querySelector(".pt-stroke-copy");
    if (!copy) return;
    const nodes = [];
    for (const node of element.childNodes) {
      if (node !== layer && !node.classList?.contains("pt-stroke-probe")) nodes.push(node.cloneNode(true));
    }
    copy.replaceChildren(...nodes);
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    breakCopy(copy, breaks);
    // a line ended by a <br> isn't justified, as the element's own lines are
    const cs = getComputedStyle(element);
    copy.style.textAlignLast = cs.textAlign === "justify" && !last ? "justify" : "";
  };

  // a box is painted only once it comes within a screen of view: boxes are
  // big, and each is painted for its own element
  let nearView = Promise.resolve();
  let watching = null;
  if (asBox) {
    nearView = new Promise((done) => {
      watching = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          watching.disconnect();
          done();
        }
      }, { rootMargin: "100% 0px 100% 0px" });
      watching.observe(element);
    });
  }

  // a box maker that can mount a live box: one that follows its element as
  // it's resized, without stretching or being painted again (surfaces.js)
  const live = asBox && typeof strokes?.mount === "function";
  let surface = null;
  const lineHeightOf = (cs) => (cs.lineHeight === "normal" ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight));
  const mountLive = () => {
    const unit = lineHeightOf(getComputedStyle(element));
    if (!surface) {
      const line = document.createElement("span");
      line.className = "pt-stroke";
      if (clipping) line.append(copyText());
      layer.append(line);
      surface = strokes.mount(line, { unit, variant });
      // the element's box, and the margin all round its surface reaches into
      const M = surface.margin;
      Object.assign(line.style, { left: `${-M}px`, top: `${-M}px`, width: `calc(100% + ${2 * M}px)`, height: `calc(100% + ${2 * M}px)` });
      line.style.setProperty("--pt-stroke-range", "cover 2% cover 22%");
      line.dataset.stroke = surface.id ?? "live";
      state.set(line, { stroke: null, box: { x: -M, y: -M }, range: [2, 22], indent: 0, band: [0, 0] });
      const text = line.querySelector(".pt-stroke-text");
      if (text && running && reveal !== "fade") text.style.animationName = "pt-stroke-wipe";
      surface.ready.then(() => {
        if (!layer.isConnected) return;
        chosen = [];
        if (clipping) element.classList.add("pt-stroked--clip");
        laidOut();
      });
    }
    surface.resize(element.clientWidth, element.clientHeight, unit);
    if (clipping) fillCopy(layer.firstChild, textBreaks(element, layer), true);
    place(layer.firstChild);
  };

  const draw = async () => {
    const current = ++version;
    await nearView;
    if (current !== version) return;
    if (live) return mountLive();
    const cs = getComputedStyle(element);
    const em = parseFloat(cs.fontSize);
    const lineHeight = cs.lineHeight === "normal" ? em * 1.2 : parseFloat(cs.lineHeight);
    const contentLeft = parseFloat(cs.paddingLeft);
    const contentRight = element.clientWidth - parseFloat(cs.paddingRight);
    // the baseline grid, if there is one: lengths round to it, and edges land
    // on its lines, counted from the content edge
    const g = gridSize(element, grid);
    const snap = (v) => (g ? Math.round(v / g) * g : v);
    const lineBefore = (x) => (g ? contentLeft + Math.floor((x - contentLeft) / g + 1e-6) * g : x);
    const lineAfter = (x) => (g ? contentLeft + Math.ceil((x - contentLeft) / g - 1e-6) * g : x);
    // where each line's ink should be: as tall as the line-height (touching
    // the next; on a grid, exactly the line box) or padY above and below; as
    // much room beside as above
    const targets = asBox
      ? [{ row: { left: 0, right: element.clientWidth, top: 0, bottom: element.clientHeight }, band: [0, element.clientHeight],
          x: 0, y: 0, w: element.clientWidth, h: element.clientHeight }]
      : lines(element, layer).map((row) => {
      const middle = (row.top + row.bottom) / 2;
      const reach = g ? 0.5 : 0.53;
      const [top, bottom] = overhangY === "touch"
        ? [middle - lineHeight * reach, middle + lineHeight * reach]
        : [row.top - snap(overhangY * em), row.bottom + snap(overhangY * em)];
      // the room above the capitals, roughly: the text's own height is about 0.7em
      const room = overhangX === "auto" ? Math.max(em * 0.2, (bottom - top - em * 0.7) / 2) : overhangX * em;
      const side = g ? Math.max(g, snap(room)) : room;
      const [x0, x1] = [lineBefore(row.left - side), lineAfter(row.right + side)];
      const band = [middle - lineHeight / 2, middle + lineHeight / 2];
      return { row, band, x: x0, y: top, w: x1 - x0, h: bottom - top };
    });
    // where the text breaks onto its next line, for the copies to break there too
    const breaks = clipping ? textBreaks(element, layer) : [];
    // a box maker without mount paints one to fit (between repaints the last one stretches)
    if (asBox && strokes.fit) {
      const [t] = targets;
      const s = t.w > 0 && t.h > 0 ? strokes.fit(t.w, t.h, lineHeight, variant) : null;
      chosen = [];
      await layOut(current, targets, s ? [s] : [], breaks);
      return;
    }
    const next = [];
    // what the element before ended on (it may still be laying out: wait)
    const prior = before ? await before() : [];
    if (current !== version) return;
    targets.forEach((t, i) => {
      const recent = [...prior, ...next].slice(-avoid);
      const kept = chosen[i];
      next.push(kept && !recent.includes(kept) && miss(kept, t) < Math.log(1.25) ? kept : choose(strokes, t, recent));
    });
    await layOut(current, targets, next, breaks);
  };

  // the strokes, once painted, on their lines (or box)
  const layOut = async (current, targets, next, breaks) => {
    const cs = getComputedStyle(element);
    const em = parseFloat(cs.fontSize);
    const contentRight = element.clientWidth - parseFloat(cs.paddingRight);
    const g = gridSize(element, grid);
    const snap = (v) => (g ? Math.round(v / g) * g : v);
    // each stroke's image: a sharper copy, if it has them, when it's shown
    // bigger than it was drawn on this screen
    const dpr = globalThis.devicePixelRatio || 1;
    const images = await Promise.all(next.map((s, i) => {
      const shown = (targets[i].h / (s.ink.bottom - s.ink.top)) * s.height * dpr;
      return s.sharp ? s.sharp(shown) : s.url().then((url) => ({ url, scale: 1 }));
    }));
    if (current !== version) return;
    chosen = next;
    while (layer.children.length > targets.length) layer.lastChild.remove();
    while (layer.children.length < targets.length) {
      const line = document.createElement("span");
      line.className = "pt-stroke";
      const bg = document.createElement("span");
      bg.className = "pt-stroke-bg";
      line.append(bg);
      if (clipping) line.append(copyText());
      layer.append(line);
    }
    targets.forEach((t, i) => {
      const s = next[i];
      const { ink } = s;
      const W = s.ratio * s.height;
      // scaled so the ink is as tall as the target, and placed so it lands on it
      const k = t.h / (ink.bottom - ink.top);
      // an indent now and then, never past the element's edge nor more than a
      // fifth of its width, so narrow columns aren't eaten up
      const r = random(1009 + i)();
      const steps = !clipping || !stagger || !i ? 0 : r < 0.45 ? 0 : r < 0.8 ? 1 : r < 0.95 ? 2 : 3;
      const step = g ? Math.max(g, snap(stagger * em)) : stagger * em;
      const most = Math.min(contentRight - t.row.right, element.clientWidth * 0.2);
      const indent = Math.max(0, g ? Math.floor(Math.min(steps * step, most) / g + 1e-6) * g : Math.min(steps * step, most));
      const box = {
        x: t.x - ink.left * k + indent,
        y: t.y - ink.top * k,
        w: t.w + (ink.left + W - ink.right) * k,
        h: s.height * k,
      };
      const line = layer.children[i];
      const delay = (i * 37) % 7;
      const range = asBox ? [2, 22] : [6 + delay, 28 + delay];
      line.style.setProperty("--pt-stroke-range", `cover ${range[0]}% cover ${range[1]}%`);
      line.dataset.stroke = s.id;
      // where its ink is in the line: top, bottom, left, right
      line.dataset.ink = [t.y - box.y, t.y + t.h - box.y, ink.left * k, box.w - (W - ink.right) * k].map((v) => +v.toFixed(2)).join(" ");
      const before = state.get(line);
      if (!before || before.stroke !== s) {
        state.set(line, { stroke: s, box, range, indent, band: t.band });
        const text = line.querySelector(".pt-stroke-text");
        if (text && running && reveal !== "fade") text.style.animationName = "pt-stroke-wipe";
      } else Object.assign(before, { box, range, indent, band: t.band });
      if (clipping) fillCopy(line, breaks, i === targets.length - 1);
      // a box in percentages of the element, so it stretches with it at
      // once (and is painted again to fit when the resize settles)
      const [W0, H0] = [element.clientWidth || 1, element.clientHeight || 1];
      const at = (v, of) => (asBox ? `${(v / of) * 100}%` : `${v}px`);
      Object.assign(line.style, {
        left: at(box.x, W0),
        top: at(box.y, H0),
        width: at(box.w, W0),
        height: at(box.h, H0),
      });
      const bg = line.querySelector(".pt-stroke-bg");
      if (bg) {
        Object.assign(bg.style, {
          borderImageSource: `url("${images[i].url}")`,
          // (in the image's own px: a sharper copy's are bigger)
          borderImageSlice: [s.top ?? 0, s.right, s.bottom ?? 0, s.left].map((v) => v * images[i].scale).join(" ") + " fill",
          borderImageWidth: `${(s.top ?? 0) * k}px ${s.right * k}px ${(s.bottom ?? 0) * k}px ${s.left * k}px`,
        });
      }
      place(line);
    });
    // the copies are in place: now the element's own text can step aside
    if (clipping) element.classList.add("pt-stroked--clip");
    laidOut();
  };

  // laid again as the element changes size, in the same frame (a resize
  // observer runs after layout and before paint, and what it changes is
  // laid out again before the paint), so nothing trails the text by a frame.
  // A live box only crops differently. A box painted to fit (a box maker
  // without mount) stretches as it is, and is painted again to fit once the
  // resizing has stopped
  let settle = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    if (live) {
      if (surface) mountLive();
      else draw();
    } else if (asBox && chosen !== null && layer.children.length) {
      for (const line of layer.children) if (state.has(line)) place(line);
      settle = setTimeout(() => (frame = requestAnimationFrame(draw)), 250);
    } else draw();
  });
  observer.observe(element);
  // (and its font: text can wrap differently in a box that stays the same size)
  const em = emProbe(element);
  observer.observe(em);
  document.fonts?.ready.then(() => requestAnimationFrame(draw));

  const stop = () => {
    observer.disconnect();
    if (watching) watching.disconnect();
    surface?.destroy();
    em.remove();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    version++;
    layer.remove();
    element.classList.remove("pt-stroked", "pt-stroked--clip");
    delete element.dataset.ptStrokeReveal;
  };
  stop.strokes = () => chosen;
  stop.ready = ready; // resolves once the lines first have their strokes
  return stop;
}

/**
 * A hidden span 1em wide in `element`, to watch with a ResizeObserver: text
 * can wrap differently without its element changing size (a font sized by
 * the window, in a box whose width is capped and whose line-height is fixed
 * in px), and this changes size when its font does. Ignored by the copies of
 * the text and by pt-text's watch for edits.
 */
export function emProbe(element) {
  const probe = document.createElement("span");
  probe.className = "pt-stroke-probe";
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position: absolute; top: 0; left: 0; width: 1em; height: 0; overflow: hidden; visibility: hidden; pointer-events: none;";
  element.prepend(probe);
  return probe;
}

// The baseline grid in px: `grid` if given (px, or a CSS length), else the
// element's --pt-grid; 0 for none.
function gridSize(element, grid) {
  const value = grid ?? getComputedStyle(element).getPropertyValue("--pt-grid").trim();
  if (typeof value === "number") return Math.max(0, value);
  if (!value || value === "none") return 0;
  const probe = document.createElement("span");
  probe.className = "pt-stroke-probe";
  probe.style.cssText = `position: absolute; visibility: hidden; width: ${value}`;
  element.append(probe);
  const px = parseFloat(getComputedStyle(probe).width);
  probe.remove();
  return px > 0 ? px : 0;
}

// How far a stroke is from fitting a line: the image width its ink would need
// to cover the target at the target's height, against the width it has.
function miss(stroke, target) {
  const { ink } = stroke;
  const W = stroke.ratio * stroke.height;
  const k = target.h / (ink.bottom - ink.top);
  const needs = target.w / k + ink.left + (W - ink.right);
  return Math.abs(Math.log(W / needs));
}

// The closest stroke in length, passing over the recent ones: a recent one
// only wins when every other is more than about 1.6 times off.
function choose(strokes, target, recent) {
  let best = strokes[0];
  let score = Infinity;
  for (const stroke of strokes) {
    const off = miss(stroke, target) + (recent.includes(stroke) ? 0.5 : 0);
    if (off < score) [best, score] = [stroke, off];
  }
  return best;
}

// The element's lines of text, as rows in its padding box: every text
// node's line boxes, merged by line, so markup inside the text is fine.
function lines(element, layer) {
  const base = element.getBoundingClientRect();
  const scale = base.width / element.offsetWidth || 1; // under a scale transform
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      layer.contains(node) || !node.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const rows = [];
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue;
      const row = rows.find(
        (row) => Math.min(row.bottom, r.bottom) - Math.max(row.top, r.top) > 0.5 * Math.min(row.bottom - row.top, r.height),
      );
      if (row) {
        row.left = Math.min(row.left, r.left);
        row.right = Math.max(row.right, r.right);
        row.top = Math.min(row.top, r.top);
        row.bottom = Math.max(row.bottom, r.bottom);
      } else rows.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
  }
  rows.sort((a, b) => a.top - b.top || a.left - b.left);
  const x = (v) => (v - base.left) / scale - element.clientLeft;
  const y = (v) => (v - base.top) / scale - element.clientTop;
  return rows.map((r) => ({ left: x(r.left), right: x(r.right), top: y(r.top), bottom: y(r.bottom) }));
}

// Where the element's text wraps onto its next line by itself (not at a <br>
// or a block's edge, which a copy breaks at anyway): [the text node's place
// among its text nodes, the offset in it, a hyphen to show there or ""], in
// the order breakCopy meets them in a copy (the stroke layer and probes left
// out). A text node all on one line is measured once; one that wraps, by the
// character.
function textBreaks(element, layer) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n === layer || n.classList?.contains("pt-stroke-probe") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const isBlock = new Map();
  const blockOf = (node) => {
    for (let el = node.parentElement; el && el !== element; el = el.parentElement) {
      if (!isBlock.has(el)) {
        const display = getComputedStyle(el).display;
        isBlock.set(el, !display.startsWith("inline") && display !== "contents");
      }
      if (isBlock.get(el)) return el;
    }
    return element;
  };
  const range = document.createRange();
  const rects = (node, from, to) => {
    range.setStart(node, from);
    range.setEnd(node, to);
    return [...range.getClientRects()].filter((r) => r.width > 0 || r.height > 0);
  };
  const sameRow = (a, b) =>
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5 * Math.min(a.bottom - a.top, b.bottom - b.top);
  const isPreBreak = new Map();
  const preservesBreak = (el) => {
    if (!el) return false;
    if (!isPreBreak.has(el)) {
      const ws = getComputedStyle(el).whiteSpace;
      isPreBreak.set(el, ws === "pre" || ws === "pre-wrap" || ws === "pre-line" || ws === "break-spaces");
    }
    return isPreBreak.get(el);
  };
  const breaks = [];
  let index = -1;
  let prev = null;
  let prevBlock = null;
  let hard = true; // the next line starts at a <br>, preserved newline, or block (or the start)
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.localName === "br") hard = true;
      continue;
    }
    index++;
    const text = node.data;
    const preBreak = preservesBreak(node.parentElement);
    if (!/\S/.test(text)) {
      if (preBreak && /[\r\n]/.test(text)) hard = true;
      continue;
    }
    const block = blockOf(node);
    if (block !== prevBlock) hard = true;
    prevBlock = block;
    const at = (i, r) => {
      if (prev && !hard && !sameRow(prev, r)) {
        // broken inside a word: hyphenated (shown in the copy too), or not
        const before = text[i - 1];
        const style = getComputedStyle(node.parentElement);
        const hyphenated = before === "­" || (style.hyphens === "auto" && /\p{L}/u.test(before ?? ""));
        const mark = style.hyphenateCharacter?.replace(/^["']|["']$/g, "");
        breaks.push([index, i, hyphenated ? (mark && mark !== "auto" ? mark : "‐") : ""]);
      }
      hard = false;
      prev = r;
    };
    const all = rects(node, 0, text.length);
    if (!all.length) continue;
    if (all.every((r) => sameRow(r, all[0]))) {
      const first = text.search(/\S/);
      if (preBreak && first > 0 && /[\r\n]/.test(text.slice(0, first))) hard = true;
      const [r] = rects(node, first, first + 1);
      if (r) at(first, r);
      prev = all[all.length - 1];
      if (preBreak && /[\r\n]/.test(text.slice(text.search(/\S\s*$/) + 1))) hard = true;
      continue;
    }
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (preBreak && (text[i] === "\n" || text[i] === "\r")) {
        hard = true;
        continue;
      }
      if (/\s/.test(text[i]) || text[i] === "­" || (code >= 0xdc00 && code <= 0xdfff)) continue;
      const [r] = rects(node, i, i + (code >= 0xd800 && code <= 0xdbff ? 2 : 1));
      if (r) at(i, r);
    }
  }
  return breaks;
}

// Puts a <br> (after a hyphen, if the text was hyphenated there) at each of
// textBreaks' breaks in a copy of the element's text.
function breakCopy(copy, breaks) {
  if (!breaks.length) return;
  const nodes = [];
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) nodes.push(walker.currentNode);
  // from the last, so splitting a node leaves the offsets before it as they were
  for (let k = breaks.length - 1; k >= 0; k--) {
    const [index, offset, hyphen] = breaks[k];
    const node = nodes[index];
    if (!node || offset > node.length) continue;
    const rest = node.splitText(offset);
    rest.before(...(hyphen ? [hyphen] : []), document.createElement("br"));
  }
}
// ---------------------------------------------------------------- helpers --

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const toURL = (c) => new Promise((done) => c.toBlob((blob) => done(URL.createObjectURL(blob))));

// mulberry32: the same seed gives the same numbers
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where a stroke's ink is, in px of its image: the first and last columns
// (across the middle rows) and rows (across the middle columns) at least
// `level` inked (a fifth, so a ragged edge counts where it starts to read).
function inkOf(c, level = 0.2) {
  const { width: W, height: H } = c;
  const px = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const inked = (x, y) => px[(y * W + x) * 4 + 3] > 96;
  const [y0, y1] = [Math.floor(H * 0.3), Math.ceil(H * 0.7)];
  const [x0, x1] = [Math.floor(W * 0.3), Math.ceil(W * 0.7)];
  const col = (x) => { let n = 0; for (let y = y0; y < y1; y++) n += inked(x, y); return n / (y1 - y0); };
  const row = (y) => { let n = 0; for (let x = x0; x < x1; x += 2) n += inked(x, y); return n / ((x1 - x0) / 2); };
  let left = 0, right = W, top = 0, bottom = H;
  while (left < W - 1 && col(left) < level) left++;
  while (right > left + 1 && col(right - 1) < level) right--;
  while (top < H - 1 && row(top) < level) top++;
  while (bottom > top + 1 && row(bottom - 1) < level) bottom--;
  return { left, right, top, bottom };
}
