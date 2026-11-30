# portamento

_In music, a portamento is a smooth slide from one note to the next._

Declarative scroll-driven animation and fluid layout for scrollytelling. The
effects run entirely in CSS: no scroll listeners, and no JavaScript while
you scroll. Write it with Svelte or React components, or with custom
elements in plain HTML.

Built on CSS scroll-driven animations (`animation-timeline: view()`), which
are Baseline in Chrome/Edge 115+, Safari 26+ and Firefox 159+. In older
browsers everything renders in its resting state, and an optional small
script (`initFallback()`) keeps scene fades and stacking working.

```html
<link rel="stylesheet" href="portamento/src/index.css" />
<script type="module" src="portamento/src/elements.js"></script>

<pt-anim x-from="xs:-10vw xl:-30vw" range="entry">
  slides in from the left as it enters the viewport, further on wide screens
</pt-anim>
```

Run the demos locally:

```bash
npm install && npm run demo   # then open http://localhost:4321/demo/
```

`demo/index.html` is the showcase (`gauntlet`, `gather`, `lyra`, `bowman`,
`lcc`, `rooster-king`, `homepage`, `portfolio`, `paris`, `wallcloud`),
`demo/compare/` builds the same scene four ways (custom elements, Svelte,
React, and bare classes), `demo/recipes/` runs common patterns, and
`demo/strokes/` + `demo/boxes/` showcase text strokes and paper/tape surfaces.

## 1. Setup

Every way of writing it produces the same classes, data attributes and custom
properties, and the CSS does the rest.

**Svelte** (written in Svelte 4 syntax, so it works in 4 and 5):

```svelte
<script>
  import { Scene, Layer, Anim, anim } from "portamento/svelte";
  // Text and Surface live in their own entrypoint so layout bundles stay small:
  import { Text, Surface } from "portamento/svelte/text";
</script>

<Scene>
  <Layer pinned cols="1..8" alignX={0.2}>
    <h1 use:anim={{ parallax: 0.4 }}>…</h1>
    <!-- or: <Anim as="h1" parallax={0.4}>…</Anim> -->
  </Layer>
</Scene>
```

**React**:

```jsx
import { Scene, Layer, Anim, anim } from "portamento/react";
import { Text, Surface } from "portamento/react/text";

<Scene>
  <Layer pinned cols="1..8" alignX={0.2}>
    <Anim as="h1" parallax={0.4}>…</Anim>
    {/* or, without a wrapper: <img {...anim({ parallax: 1.3 })} /> */}
  </Layer>
</Scene>;
```

**Plain HTML, with custom elements.** Options are attributes, and one script
tag (no build step) turns them into styles:

```html
<script type="module" src="portamento/src/elements.js"></script>

<pt-scene>
  <pt-layer pinned cols="1..8" align-x="0.2">
    <pt-anim parallax="0.4"><h1>…</h1></pt-anim>
  </pt-layer>
</pt-scene>
```

`<pt-scene>`, `<pt-frame>`, `<pt-row>`, `<pt-grid>`, `<pt-layer>` and
`<pt-anim>` all use light DOM so page CSS, blend modes, and named scroll
timelines (`--pt-scene`, `--pt-frame`) reach inside cleanly across every
browser (including Firefox). For React or Svelte, use the framework components
instead of `<pt-layer>`. Until the script upgrades them, outermost custom
elements stay hidden and fade in over `--pt-upgrade-duration` (default `0.6s`).

For pages without a bundler or opened from `file://`, load the standalone
classic bundle `dist/portamento.js` (and `dist/portamento.css`):

```html
<link rel="stylesheet" href="portamento/dist/portamento.css" />
<script src="portamento/dist/portamento.js"></script>
<script>
  portamento.initFallback();
  portamento.keepPlaceOnResize();
</script>
```

`npm run build` rebuilds `dist/portamento.js`, `dist/portamento.css`,
`dist/markers.js`, and `dist/text.js`.

**Under the hood: classes and custom properties** (zero JS):

```html
<section class="pt-scene">
  <div class="pt-layer pt-layer--pinned" style="--pt-col-start: 1; --pt-col-end: 8; --pt-align-x: 0.2">
    <div class="pt-layer__inner">
      <h1 class="pt-anim" data-pt-channels="parallax" style="--pt-parallax: 0.4">…</h1>
    </div>
  </div>
</section>
```

How names map: `colStart` (prop) = `col-start` (attribute) = `--pt-col-start`
(CSS). Components take an `as` prop and pass `class`/`className`, `style`, and
other props through. Every wrapper also takes `minHeight`, `height`, `blend`,
and `sceneFade`.

### Loading only part of the CSS

| File | Gives you | Needs |
| --- | --- | --- |
| `portamento/layout.css` | layers, rows, grids, fluid stops, overlap, pinning, blend modes | overlap needs a positioned parent (`.pt-frame` / `.pt-scene`); pinned layers need `scene.css` |
| `portamento/anim.css` | `.pt-anim` and `<pt-anim>` | nothing |
| `portamento/scene.css` | scenes, frames, in-view fades, `.pt-scene-fade` | nothing |
| `portamento/filmstrip.css` | filmstrips | nothing (the element pauses them off screen) |
| `portamento/typography.css` | type & spacing scale on a `0.25rem` baseline grid (`--pt-text-*`, `--pt-leading-*`, `--pt-space-*`) | nothing |
| `portamento/paper.css` | seamless paper background classes (`.pt-paper-kraft`, …) | nothing |

### Browsers & Fallbacks

```js
import { initFallback } from "portamento/fallback";
const stop = initFallback(); // no-op where CSS scroll timelines + style queries + tan() work
```

`initFallback()` covers browsers without scroll timelines (`data-pt-in-view`
via `IntersectionObserver`), without container style queries (`data-pt-stacked`
via `matchMedia`), and without `tan()` (`data-pt-full-width`). If you use
pinned layers, include it for older browsers so pinned layers don't stack on
top of each other.

## 2. Scenes, frames, rows, grids, and layers

- **`.pt-scene`** (`<pt-scene>`, `Scene`): tracks whether it is in view as
  `--pt-in-view` (0 to 1) and creates a named view timeline `--pt-scene`.
  Pinned layers and `sceneFade` elements fade with it. Add `clip`
  (`.pt-scene--clip`) to clip descendants (including `pinned` layers) to the
  scene's bounds.
- **`.pt-frame`** (`<pt-frame>`, `Frame`): a `<pt-scene>` without fades — a
  positioned collage/parallax container with its own named view timeline
  `--pt-frame` (never shadowing the outer `--pt-scene`). Also supports `clip`.
- **`.pt-layer`** (`<pt-layer>`, `Layer`): places content on the 12-column
  grid. Modifiers:
  - `overlap` (`.pt-layer--overlap`): fills its nearest frame/scene instead of
    taking space; drops back into flow below the parent's `stackBelow`.
  - `stretch` (`.pt-layer--stretch`): gives content the layer's full height.
  - `hang` (`.pt-layer--hang`, or fluid stops `hang="1 @700:0"`): content keeps
    its own intrinsic width (`max-content`) and hangs past the layer's edges
    anchored by `alignX`.
  - `pinned` (`.pt-layer--pinned`): fixed to the viewport while its scene is in
    view, running animations on `--pt-scene` by default.
- **`.pt-row`** (`<pt-row>`, `Row`): places children side by side in a single
  grid row on desktop, stacking in source order at or below `stackBelow`
  (default `900px`).
- **`.pt-grid`** (`<pt-grid>`, `Grid`): multi-row 12-column grid whose children
  wrap onto rows automatically, spaced by `rowGap` (default `2rem`).

## 3. Layout grid (12 columns, `1..12`)

Body columns are indexed **`1` to `12`**, with **`0`** as the left viewport
gutter and **`13`** as the right viewport gutter. Start and end are inclusive:

- `cols="body"` → `colStart={1}` `colEnd={12}` (body width)
- `cols="full"` → `colStart={0}` `colEnd={13}` (full bleed, the default)
- `cols="1..6"` → left half of body
- `cols="left..8"` → `0..8`; `cols="4..right"` → `4..13`
- `cols="full @phone:2..8"` → responsive shorthand

Configure width with `--pt-body-width` (default `min(50rem, 100vw)`) and
`--pt-col-gap` (default `min(1rem, 3.5vw)`) on `:root`. Align content inside a
layer with `alignX` / `alignY` (`0` = start, `0.5` = center, `1` = end).

`stackBelow` and `fullWidthBelow` accept CSS lengths (`"700px"`), bare pixel
numbers (`700`), or named widths (`"phone"`), and are inclusive (`<=`). Register
custom named widths once via `<html data-pt-widths="phone:700">` or
`defineWidths({ phone: 700 })`.

## 4. Fluid stops

Numeric options accept **fluid stops** instead of a single value—either smooth
ramps that slide linearly between viewport widths, or hard `@width` steps:

```html
<!-- Smooth ramp: -10vw at 375px sliding to -30vw at 1280px -->
<pt-anim x-from="xs:-10vw xl:-30vw">…</pt-anim>

<!-- Hard step: 1 below 700px ("phone"), 7 at 700px and above -->
<pt-layer col-start="1 @phone:7" col-end="12">…</pt-layer>
```

```jsx
// JS / React / Svelte object syntax:
<Layer colStart={{ phone: [1, 7] }} colEnd={12} />
<Layer colStart={{ base: 1, "@phone": 7, "@lg": 5 }} />
<Anim xFrom={{ xs: "-10vw", xl: "-30vw" }} />
```

Built-in presets: `xs` (375), `sm` (640), `md` (768), `lg` (1024), `xl` (1280),
`2xl` (1536). Define custom names with `<html data-pt-widths="phone:700">` or
`defineWidths({ phone: 700 })`.

For non-numeric properties or custom easing across widths, use `widthKeyframes`
(`--pt-width-keyframes`, `--pt-width-keyframes-from`/`-to`). To preserve scroll
position across width resizes, call `keepPlaceOnResize()` from
`portamento/anchor`.

## 5. Scroll animations and parallax

Put `.pt-anim` / `<pt-anim>` / `Anim` / `use:anim` / `anim()` on any element
(or pass animation props directly to `Layer`):

- **Transform:** `xFrom`/`xHold`/`xTo`, `y*`, `scale*`, `rotate*`, `skew*`
- **Filter:** `filterFrom`/`filterHold`/`filterTo`
- **Opacity:** `opacityFrom`/`opacityHold`/`opacityTo` (multiplies via `filter: opacity()`)
- **Parallax:** `parallax` (`1` = normal, `> 1` faster, `< 1` slower; `parallaxHorizon` default `1000lvh`). On non-`pinned` layers with `parallax <= 0.5` or `< 0`, Portamento automatically promotes `.pt-layer__inner` to a viewport-fixed slot with a flow spacer so it never fights native scroll.
- **Progress variables:** opt in with `progress` (`.pt-progress`) on a `Scene`
  or `Frame` to expose `--pt-progress` (`0` → `1`) for custom CSS animations,
  or `.pt-page-progress` for `--pt-page-progress`.
- **Custom keyframes:** `keyframes` (any CSS animation shorthand) + `keyframesRange` / `keyframesTimeline` / `keyframesComposition`

Channels are activated explicitly via `data-pt-channels` (or `.pt-anim--*`
modifier classes for stylesheet-defined variables). Giving a channel a `*Hold`
value animates `From → Hold` on `entry` (`enterRange` / `enterEase`), holds
while in view, and animates `Hold → To` on `exit` (`exitRange` / `exitEase`).

**Reduced motion:** With `prefers-reduced-motion: reduce`, `.pt-anim` stays in
its resting state, auto-slot slow parallax stays in normal flow, and
`<pt-filmstrip>` holds on its `--pt-still` frame automatically.

## 6. Scenes, pinning, and triggers

A `Scene`’s `--pt-in-view` fades `pinned` layers and `sceneFade` (`.pt-scene-fade`)
elements:

- **Pinned layers & `drift`:** `<pt-layer pinned>` fixes content to the viewport
  while its scene is in view and binds child animations to `--pt-scene`. Pair it
  with `drift` (e.g. `drift="1.15"`) for a bounded gentle vertical drift across
  the scene's lifespan.
- **Scroll-scrubbed (default):** fades over `fadeDistance` (default `40dvh`).
- **Triggered (`triggered` / `.pt-scene--triggered`):** switches at the trigger
  lines and transitions over `fadeDuration` (default `1s`).
- **Trigger lines:** `enterAt` (distance from bottom of viewport where the
  scene's top enters view, default `50dvh`) and `exitAt` (distance from top of
  viewport where the scene's bottom exits view, default `50dvh`).
- **Clipping (`clip` / `.pt-scene--clip` / `.pt-frame--clip`):** applies
  `clip-path: inset(0)` so descendants — including `pinned` (`position: fixed`)
  backdrops — stay strictly inside the scene or frame boundary instead of
  bleeding across adjacent bands.
- **Debug markers & SPA cleanup:** load `portamento/markers` (or `dist/markers.js`)
  and add `?pt-markers` or `<html data-pt-markers>`, or call
  `const hide = showMarkers()`. Every runtime helper (`initFallback()`,
  `keepPlaceOnResize()`, `showMarkers()`) returns a cleanup function you can
  call on unmount in React/Svelte SPAs.

## 7. Filmstrips

`<pt-filmstrip>` / `Filmstrip` / `filmstrip()` plays a vertical strip or 2D
sprite grid (`columns`) of frames as a CSS animation, pausing off-screen via
`IntersectionObserver`. With `scrub`, scroll drives the frames directly — and
inside a `<pt-layer pinned>`, it automatically binds to `--pt-scene`:

```html
<pt-filmstrip src="train-strip.jpg" frames="7" fps="10"></pt-filmstrip>
<pt-filmstrip src="snowfall-strip.jpg" frames="5" fit="cover" focus-x=".3" shuffle></pt-filmstrip>

<!-- 2D sprite grid (6×4 = 24 frames) scrubbed across a pinned scene -->
<pt-scene style="height: 300lvh">
  <pt-layer pinned>
    <pt-filmstrip src="spin-grid.webp" frames="24" columns="6" fit="cover" scrub scrub-range="contain"></pt-filmstrip>
  </pt-layer>
</pt-scene>
```

## 8. Text strokes, surfaces, and printed ink

Loaded separately via `portamento/text` (`dist/text.js`), `portamento/react/text`,
or `portamento/svelte/text`:

```html
<!-- Type scale + per-line brush/tape/paper strokes + printed ink -->
<pt-text size="lg" strokes="pen" color="#f4d03f" stagger="1.5">
  a list of things the sea returned<br>one shoe, the left
</pt-text>
<pt-text size="6xl" ink>A printed headline</pt-text>

<!-- Block surface behind a passage (torn/cut paper, masking tape, or images) -->
<pt-surface size="base" kind="paper:kraft" pad="lg">
  <p>A passage on torn kraft paper…</p>
</pt-surface>
<pt-surface kind="tape" pad="xl"><p>Masking tape strips…</p></pt-surface>
```

- Built-in stroke packs: `marker`, `watercolor`, `pen` (served from `packs/`,
  configurable with `setPackBase()`), plus `pack:<url>`, `tape`, `paper`,
  `paper:<stock>` (`white`, `cream`, `newsprint`, `kraft`, `washi`, `watercolor`,
  `recycled`, `black`), and `images`.
- Line stroke options: `size`, `leading`, `strokes`, `edge` (`torn` | `cut`),
  `color`, `seed`, `reveal` (`wipe` | `fade` | `none`), `stagger`, `grid`,
  `overhangX`, `overhangY`, `clipText`, `avoid`, `ink`.
- Surface options: `kind`, `edge`, `pad` (spacing scale step or em), `size`,
  `leading`, `color`, `seed`, `reveal`, `grid`, `clipText`, `ink`.
- `.pt-stroke-layer` is marked both `aria-hidden="true"` and `inert` so cloned
  reveal lines never trap keyboard focus, and stroke sets revoke cached blob
  URLs once unused.

## 9. Reference

**Classes:** `.pt-anim`, `.pt-scene`, `.pt-scene--triggered`, `.pt-scene--clip`, `.pt-frame`, `.pt-frame--clip`,
`.pt-layer`, `.pt-layer__inner`, `.pt-layer--pinned`, `.pt-layer--overlap`,
`.pt-layer--stretch`, `.pt-layer--hang`, `.pt-row`, `.pt-grid`,
`.pt-scene-fade`, `.pt-blend-<mode>`, `.pt-width-keyframes`, `.pt-progress`,
`.pt-page-progress`, `.pt-filmstrip`, `.pt-paper-<stock>`, `.pt-font-<size>`.

**Key Props / Attributes:**
- **Layer:** `cols`, `colStart` (`0`), `colEnd` (`13`), `alignX`/`alignY` (`0.5`), `translateX`/`translateY`, `rotate`, `scale`, `hang`, `pinned`, `overlap`, `stretch`, `fadeDuration`, `widthKeyframes*`, `minHeight`, `height`, `blend`, `sceneFade`, plus any `Anim` option.
- **Scene:** `triggered`, `clip`, `enterAt` (`50dvh`), `exitAt` (`50dvh`), `fadeDistance` (`40dvh`), `fadeDuration` (`1s`), `stackBelow`, `fullWidthBelow`, `progress`, `minHeight`, `height`, `blend`, `sceneFade`.
- **Frame / Row / Grid:** `clip` (Frame), `stackBelow` (Row/Grid default `900px`), `fullWidthBelow`, `rowGap` (`2rem`), `widthKeyframes*`, `progress` (Frame), `minHeight`, `height`, `blend`, `sceneFade`.
- **Anim:** `{x,y,scale,rotate,skew,filter,opacity}{From,Hold,To}`, `parallax`, `drift`, `parallaxHorizon` (`1000lvh`), `range` (`cover`), `ease` (`linear`), `timeline` (`view()` / pinned `--pt-scene`), `composition` (`replace`), `enterRange`/`exitRange`, `enterEase`/`exitEase`, `{transform,filter,opacity,parallax,keyframes}{Range,Ease,Timeline,Composition}`, `keyframes`, `blend`.

## Status & Licence

`0.2.0` — [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (see `LICENSE`).
