# Plan: text treatments

What portamento does to text beyond laying it out: surfaces behind it
(strokes behind each line, a box behind a passage) and effects on it (WebGL,
on headers, and on hero images too). Agreed November 2026. Step 1 is built:
`<pt-text>` in `src/text.js` (sizes, leading, lines, built-in packs,
page-wide sets, Svelte and React), on the stroke engine in `src/strokes.js`.

## Decisions so far

- **One element**, `<pt-text>`, with the treatments as attributes, since they
  combine (a header can have strokes and an effect). Svelte and React get the
  same options, as everything else in portamento does.
- **It's part of the type scale.** `size="lg"` sets the font size and
  line-height from `typography.css`; `leading` adds grid lines to the
  line-height. **Lines add leading by default** (two grid lines, 0.5rem, as
  the demo does by hand), so touching strokes have room.
- **Torn paper and masking tape** are the surfaces to make next, for lines
  and boxes, if they can be made to look real (see below).
- **The WebGL engine is for hero images too**, not just headers.
- **patina only as prerendered images.** Its renders are very high quality
  and take minutes each, so patina output comes in as image sets, never
  rendered in the page.

## The element

```html
<pt-text size="lg" lines="pen" stagger="1.5">…</pt-text>
<pt-text size="base" box="tape" pad="sm">…</pt-text>
<pt-text size="6xl" ink lines="marker">…</pt-text>
```

- `size`: a step of the type scale (`xs` … `8xl`).
- `leading`: grid lines added to the line-height (`+2`); lines default to +2.
- `lines`: a surface behind each line. `box`: a surface behind the passage.
  Lines take a pack (`marker`, `watercolor`, `pen`, or `pack:…`), `tape`,
  `paper` or `images`; a box takes `paper` (the default), `tape` or
  `images`. One or the other, not both.
- `pad`: a box's padding from the spacing scale, so its edges are on the
  grid.
- Everything the stroke engine takes already: `color`, `reveal`, `stagger`,
  `grid`, `clip-text`, `seed`.
- Strokes with the same source and colour are one set for the page: painted
  once, and the no-repeat rule runs across the page.
- Importing `portamento/text` defines it; `dist/text.js` for a script tag.
  (`portamento/strokes` stays the engine underneath, for doing it by hand.)
- **No painting in the page** (decided after trying it): strokes painted
  in the browser from brushes (built-in, or Procreate files) never came up
  to the hand-made strokes or the paper and tape, so they're gone, with the
  draw reveal that replayed them. More strokes come as prerendered packs:
  scanned, painted, or rendered with patina.

## Surfaces: lines and boxes are one engine

A box is a tall line. Everything the line strokes do carries over:
measuring the ink, picking by proportion with no repeats, the reveals and
the text arriving with the ink, the grid. What's new is the
nine-slice in two directions: corners and edges fixed, the middle
stretched.

Sources, all making nine-sliceable images:

- **Images**: your own, or a prerendered **pack** (patina output, scans): a
  folder of images and a small manifest (caps, and the ink bounds, which can
  be measured as now). `lines="pack:inkwash/"`.
- **Generators**: torn paper and masking tape first; a pencil outline that
  overshoots its corners, hatch and halftone fills later.

### Making tape and paper look real

Painted in canvas, like the strokes, from noise and a little lighting:

- **Masking tape**: warm cream, slightly translucent, so what's behind shows
  a little. Crepe texture: fine wrinkles running across the tape, from
  noise stretched one way, lit so they read as relief. Now and then a larger
  crease, a light and dark pair. Torn ends: small serrated teeth with loose
  fibres, as masking tape tears. Edges a touch darker; where strips overlap,
  darker (they multiply); a soft shadow underneath. A strip per line, turned
  a degree or so; for a box, strips side by side, or a sheet held at the
  corners.
- **Torn paper**: a paper colour and grain (fibres). The torn edge: a noisy,
  fractal outline, and a thin lighter rim of fuzzy fibres where the tear
  shows the paper's core. A soft shadow; a little crumple, optionally, lit
  from a height map. Lines as torn strips (ransom-note collage); boxes as a
  torn sheet.
- **Turned slightly**: a strip turned a degree needs the line element
  rotated (the nine-slice can't rotate), and a choice of whether the text
  turns with it.
- **Judging realism**: side by side with photographs of real tape and torn
  paper (yours, or scans), and against a patina render of the same thing.
  If procedural can't get close enough, the fallback is a pack of
  prerendered strips and sheets.

## Effects: WebGL, for headers and hero images

**Decided (November 2026): not in the library.** They were built and taken
out: effects like these are hard to get right in general, and every project
wants its own. What follows is how they were made, for doing them in a
project (commit d301a09 has the code).

A separate module, loaded only when a page uses it:

- **One shared WebGL context** for every effect on the page (browsers cap
  how many a page may have), drawing into each element's box.
- **Text stays text**: the header remains in the page for reading, selecting
  and search; the canvas is decoration over it, `aria-hidden`. Text gets
  into a texture by drawing it with the same font; images come in as they
  are.
- **Driven by scroll**: the same timelines and reveal words as everything
  else, read from the element's own scroll-driven animation each frame, only
  while it's on screen.
- **Fallback**: no WebGL, or reduced motion, shows the plain header or image.
- **First effects**: to choose (ink bleed, displacement, a print or halftone
  look, chromatic shifts). patina's looks come in as prerendered images, not
  shaders.

## Build order

1. **The element, sizes, lines.** Done: `<pt-text>` wrapping the stroke
   engine; `size` and `leading` (lines +2 by default); built-in strokes;
   page-wide stroke sets; Svelte and React.
2. **Boxes.** Done: `box` and `pad`, each box painted to fit its
   element (not picked from a set: boxes are few, and all different sizes),
   lazily, near the screen; the nine-slice in two directions covers resizing
   until it's painted again. Masking tape and torn paper done, for lines and
   boxes (`src/surfaces.js`): a first pass, judged against Wikimedia Commons
   photographs of masking tape. Next: a realism pass with Drew's own
   photographs; a trial on Gauntlet looked right (tape over the collages,
   paper beside the missing-cat poster), not adopted yet.
   Then reworked for speed (a box went from 0.5–1.6 s to tens of ms): each
   surface a tile made or fetched once, a strip or sheet its torn outline
   filled with it, only the edges drawn on their own. Paper's tiles are
   blank sheets rendered with patina (packs/paper/, scripts/paper-tiles.py),
   eight papers, `paper="kraft"`; a tear's fibres as long as the paper's.
   The tear's pale core is a band that swells and dies away along the edge
   (as a real tear's does, the split going one way then the other), filled
   with a fibre mat; the loose fibres past it short and few. A strip's long
   edges torn with the grain (gently wandering), its ends across it. Cut
   paper too (`edge="cut"`): straight, a snip at a time, slightly off
   square, but too clean to be the default: boxes are torn as strips are
   (top and bottom gently, sides roughly). Strips and boxes have a faint
   shadow hugging their edges; tape overlaps show only a faint edge line.
   A text has lines or a box, not both. Packs aren't boxes: their strokes
   are lines' strokes and blur and seam stretched over a passage.
   The same tiles are CSS backgrounds (paper.css, .pt-paper-kraft).
3. **Packs.** Done, early: `packStrokes()` and `lines="pack:…"`, a sprite
   and a pack.json (or one file per stroke), recolourable. Built in by name:
   `marker` (Rooster King's), `watercolor` and `pen` (Wall Cloud's), Drew's
   hand-drawn strokes, in `packs/`, fetched beside portamento's files (or from
   `setPackBase()`).
   Brushes painted in the page (built-in and Procreate) were tried and
   removed: not up to the packs. Box-shaped strokes, if wanted, would be a
   pack too: painted or rendered at box proportions.
4. **WebGL effects**, for headers and hero images. First, without WebGL:
   printed ink (`ink`), an SVG filter on the text alone (nudged with
   feDisplacementMap, spread with blur, noise and a threshold), like
   Rooster King's about page but on any background, in any colour, and as
   sharp in Safari (no feImage: Safari draws nothing for it).
   Then WebGL effects were built (aberration, fluid, and a datamosh from
   Tempest's textmosh model, strongest as the text enters and leaves the
   screen, in one shared WebGL 2 context with the text drawn into a texture
   and kept in the page) and taken out again (commit d301a09 has them):
   effects like these are hard to get right in general, and each project
   wants its own. They belong in the project, not the library. Hero images
   likewise: the point there is motion (depth parallax, a living photo).

## Still open

- Which header and hero-image effects to make first.
- Whether text on a turned tape or paper strip turns with it.
- Reference photographs of tape and torn paper to judge against.
