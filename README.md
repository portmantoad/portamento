# portamento

_In music, a portamento is a smooth slide from one note to the next._

A CSS-first scroll animation and fluid layout library for web narratives, essays, and editorial sites. Animations run on native CSS scroll timelines (`animation-timeline: view()`) — **zero scroll listeners, zero scrolljacking, and no JavaScript running while you scroll**.

Write it with **HTML custom elements** (no build step), **Svelte**, **React**, or **plain CSS classes and custom properties**.

```html
<link rel="stylesheet" href="portamento/src/index.css" />
<script type="module" src="portamento/src/elements.js"></script>

<pt-frame scene clip min-height="130lvh">
  <pt-layer pinned>
    <pt-anim timeline="--pt-scene" range="exit-crossing" y-to="-12lvh">
      <img src="highway.jpg" alt="" />
    </pt-anim>
  </pt-layer>

  <pt-layer cols="body lg:2..8" align-y="0.5" x-from="xs:-8vw xl:-20vw" range="entry">
    <h1>Slides smoothly with the scroll, and across every screen width.</h1>
  </pt-layer>
</pt-frame>
```

> **Full API reference:** See [REFERENCE.md](./REFERENCE.md) for every prop, attribute, CSS variable, and runtime helper.

---

## Try the demos locally

```bash
npm install && npm run demo
```

- `http://localhost:4321/` — interactive landing page & live 12-column layout playground
- `http://localhost:4321/demo/` — full demo hub (`rooster-king`, `wallcloud`, `gauntlet`, `homepage`, `gather`, `bowman`, `lcc`, `portfolio`, `paris`, `compare/`, `recipes/`, `strokes/`, `boxes/`)

---

## The 4 + 3 primitives

Portamento is built around **4 core layout & motion primitives** and **3 optional tactile primitives**:

| Core | HTML | React / Svelte | CSS class | What it does |
| --- | --- | --- | --- | --- |
| **Frame** | `<pt-frame>` | `<Frame>` | `.pt-frame` | Section / collage container owning `--pt-frame`. Add `scene` or `triggered` for `--pt-scene` and in-view fades; add `clip` to clip `pinned` backdrops to its bounds. |
| **Layer** | `<pt-layer>` | `<Layer>` | `.pt-layer` | Places content on the 12-column grid (`cols`) and 2D coordinate space (`align-x`, `align-y`). Supports `overlap`, `pinned`, `stretch`, `hang`, `snap`, and any animation prop directly. |
| **Row** | `<pt-row>` | `<Row>` | `.pt-row` | Places children side by side on the 12-column grid, stacking cleanly below `stack-below` (default `900px`). Add `wrap` for multi-row grids. |
| **Anim** | `<pt-anim>` | `<Anim>` | `.pt-anim` | Scroll-driven transform, scale-x/y, filter, opacity, parallax, drift, or custom `@keyframes` wrapper. |

| Optional tactile | HTML | React / Svelte | What it does |
| --- | --- | --- | --- |
| **Filmstrip** | `<pt-filmstrip>` | `<Filmstrip>` | Plays vertical strips or 2D sprite grids (`columns`) in CSS — loops, `shuffle` (non-repeating Eulerian circuit), `jitter` (flipbook gate weave), or `scrub` driven by scroll. |
| **Text** | `<pt-text>` | `<Text>` | Type scale + hand-drawn per-line strokes (`marker`, `pen`, `watercolor`, `tape`, `paper:<stock>`) + SVG printed `ink` filter. |
| **Surface** | `<pt-surface>` | `<Surface>` | Dynamic torn or scissor-cut paper sheets (`white`, `cream`, `newsprint`, `kraft`, `washi`, `watercolor`, `recycled`, `black`) and layered masking tape boxes. |

---

## 1. Setup

Every authoring style compiles down to the exact same classes, data attributes, and CSS custom properties (`colStart` = `col-start` = `--pt-col-start`).

### Plain HTML (custom elements, no build step)

```html
<link rel="stylesheet" href="portamento/src/index.css" />
<script type="module" src="portamento/src/elements.js"></script>
<!-- Optional: <pt-text> and <pt-surface> live in their own entrypoint -->
<script type="module" src="portamento/src/text.js"></script>
```

Or use the standalone classic bundle (`npm run build` → `dist/portamento.css`, `dist/portamento.js`, `dist/text.js`, `dist/markers.js`) for pages without a bundler or opened from `file://`:

```html
<link rel="stylesheet" href="portamento/dist/portamento.css" />
<script src="portamento/dist/portamento.js"></script>
<script>
  portamento.initFallback();
  portamento.keepPlaceOnResize();
</script>
```

### Svelte (works in Svelte 4 and 5)

```svelte
<script>
  import "portamento";
  import { Frame, Layer, Anim, anim } from "portamento/svelte";
  import { Text, Surface } from "portamento/svelte/text";
</script>

<Frame scene clip>
  <Layer pinned cols="1..8" alignX={0.2}>
    <h1 use:anim={{ parallax: 0.4 }}>…</h1>
  </Layer>
</Frame>
```

### React

```jsx
import "portamento";
import { Frame, Layer, Anim, anim } from "portamento/react";
import { Text, Surface } from "portamento/react/text";

<Frame scene clip>
  <Layer pinned cols="1..8" alignX={0.2}>
    <Anim as="h1" parallax={0.4}>…</Anim>
    {/* or without a wrapper: <img {...anim({ parallax: 1.3 })} /> */}
  </Layer>
</Frame>;
```

### Zero-JS CSS classes

```html
<section class="pt-frame pt-frame--scene pt-frame--clip">
  <div class="pt-layer pt-layer--pinned" style="--pt-col-start: 1; --pt-col-end: 8; --pt-align-x: 0.2">
    <div class="pt-layer__inner">
      <h1 class="pt-anim" data-pt-channels="parallax" style="--pt-parallax: 0.4">…</h1>
    </div>
  </div>
</section>
```

### Modular CSS imports

Import `portamento` (`src/index.css`) for everything, or only the layers you need:

| Import | Gives you |
| --- | --- |
| `portamento/layout.css` | `Layer`, `Row`, fluid stops, `overlap`, `pinned`, `stretch`, `hang`, `snap`, blend modes |
| `portamento/anim.css` | `Anim` scroll-driven transforms, filters, opacity, parallax, drift |
| `portamento/scene.css` | `Frame`, `scene` / `triggered` in-view fades, `clip`, `--pt-progress` |
| `portamento/filmstrip.css` | `Filmstrip` playback, scrub, and jitter |
| `portamento/typography.css` | Baseline-grid type & spacing scale (`--pt-text-*`, `--pt-leading-*`, `--pt-space-*`) |
| `portamento/paper.css` | Seamless paper background classes (`.pt-paper-kraft`, `.pt-paper-newsprint`, …) |

---

## 2. Two layout systems that stack

Portamento combines two orthogonal layout tools on `<pt-layer>`:

1. **2D alignment (`align-x`, `align-y`):** Places content anywhere inside its box from `0` (start) to `1` (end), just like CSS `background-position`. Pair with `<pt-layer overlap>` inside a `<pt-frame>` to compose layered collages without fighting `position: absolute` math.
2. **A 12-column grid with fluid gutters (`cols`):** Columns **`1..12`** fill `--pt-body-width` (default `min(50rem, 100vw)`), centered once the viewport grows wider. **`0`** (`left`) and **`13`** (`right`) are the outer viewport gutters.

- `cols="body"` → `1..12` (centered body column)
- `cols="full"` → `0..13` (full bleed, the default)
- `cols="left..8"` → bleeds into the left gutter (`0..8`)
- `cols="5..right"` → bleeds into the right gutter (`5..13`)
- `cols="1..6"` → left half of body

### Fluid stops (smooth by default)

Any numeric layout or animation prop accepts **fluid stops** — either smooth ramps that blend continuously across viewport widths, or hard `@width` steps:

```html
<!-- Smoothly blends from body (1..12) at xs (375px) to cols 3..10 at xl (1280px) -->
<pt-layer cols="body xl:3..10">…</pt-layer>

<!-- Same ramp, but snaps to whole column lines -->
<pt-layer snap cols="body xl:3..10">…</pt-layer>

<!-- Hard step (mobile-first): 2..11 below phone (720px), 2..6 at/above phone -->
<pt-layer cols="2..11 @phone:2..6">…</pt-layer>

<!-- Smoothly scales scroll travel with viewport width -->
<pt-anim x-from="xs:-8vw xl:-24vw" range="entry">…</pt-anim>
```

Built-in width presets: `xs` (`375`), `sm` (`640`), `md` (`768`), `lg` (`1024`), `xl` (`1280`), `2xl` (`1536`). Register custom names once with `<html data-pt-widths="phone:720">` or `defineWidths({ phone: 720 })`.

Call `keepPlaceOnResize()` from `portamento/anchor` if you want the reader's vertical scroll position anchored smoothly while resizing the window.

---

## 3. Scroll animations & scenes

Put animation props on `<pt-anim>` or directly on any `<pt-layer>`:

- **Transform:** `x-from`/`x-hold`/`x-to`, `y-*`, `scale-*`, `scale-x-*`, `scale-y-*`, `rotate-*`, `skew-*`
- **Filter & Opacity:** `filter-from`/`filter-hold`/`filter-to`, `opacity-from`/`opacity-hold`/`opacity-to` (multiplicative via `filter: opacity()`, so it composes with the element's own `opacity`)
- **Parallax & Drift:** `parallax` (`1` = normal, `> 1` faster, `< 1` slower; slow/negative in-flow layers auto-promote to a fixed slot so they never fight scroll); `drift` on `pinned` layers for bounded ±viewport travel across the scene
- **Three-stage holds:** Adding any `*-hold` prop animates `from → hold` (`0% → 25%`), holds steady (`25% → 75%`), and exits `hold → to` (`75% → 100%`), customizable via `enter-range`/`exit-range` and `enter-ease`/`exit-ease`
- **Custom keyframes:** `keyframes="my-anim"` binds any CSS `@keyframes` to the scroll timeline

### Scenes, pinning & clipping

- Add `scene` to `<pt-frame scene>` to own `--pt-scene` and drive scroll-scrubbed `--pt-in-view` (`0 → 1 → 0`) fades for `pinned` and `fade` children.
- Add `triggered` (`<pt-frame triggered>`) to switch `--pt-in-view` at `enter-at` / `exit-at` trigger lines and transition smoothly over `fade-duration`.
- Add `clip` (`<pt-frame scene clip>`) to clip `pinned` (`position: fixed`) backdrops strictly inside the frame's top and bottom seams.
- Plain nested `<pt-frame>` wrappers own `--pt-frame` and never shadow an enclosing `--pt-scene`.

---

## 4. Filmstrips, text strokes & tactile surfaces

### `<pt-filmstrip>`

Plays a vertical strip or 2D sprite grid (`columns`) in pure CSS and automatically pauses off-screen:

```html
<!-- Shuffled non-repeating loop with subtle flipbook gate weave -->
<pt-filmstrip src="letters.jpg" frames="9" fps="6" shuffle="3" jitter></pt-filmstrip>

<!-- 6×6 sprite grid scrubbed directly by scroll inside a pinned scene -->
<pt-frame scene clip min-height="260lvh">
  <pt-layer pinned>
    <pt-filmstrip src="sequence-grid.webp" frames="36" columns="6" fit="cover" scrub></pt-filmstrip>
  </pt-layer>
</pt-frame>
```

### `<pt-text>` & `<pt-surface>`

Loaded separately (`portamento/text`, `portamento/react/text`, `portamento/svelte/text`) so layout-only bundles stay tiny:

```html
<pt-text size="xl" strokes="pen" color="#b83a16" stagger="1.2">
  each wrapped line measured and given the hand-drawn stroke closest to its length
</pt-text>

<pt-text size="4xl" ink>Printed letterpress headline</pt-text>

<pt-surface kind="paper:kraft" pad="lg">
  <p>Torn paper sheet cropped dynamically across four corners as you resize.</p>
</pt-surface>
```

Built-in packs: `marker`, `pen`, `watercolor`, `tape`, `paper`, and `paper:<stock>` (`white`, `cream`, `newsprint`, `kraft`, `washi`, `watercolor`, `recycled`, `black`).

---

## 5. Browser support, fallbacks & debugging

Built on CSS scroll-driven animations (`Chrome/Edge 115+`, `Safari 26+`, `Firefox 159+`). In older browsers everything renders cleanly in its resting state, and `prefers-reduced-motion: reduce` disables motion automatically.

```js
import { initFallback } from "portamento/fallback";
import { keepPlaceOnResize } from "portamento/anchor";
import { showMarkers } from "portamento/markers";

const stopFallback = initFallback();       // no-op where CSS timelines + style queries + tan() work
const stopAnchor = keepPlaceOnResize();    // keeps vertical reading position across width resizes
const hideMarkers = showMarkers();         // visualizes scene trigger lines (or add ?pt-markers)
```

Every runtime helper returns a cleanup function for SPA unmounts.

---

## Status & Licence

`0.2.0` — [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (see [LICENSE](./LICENSE)). Free for personal projects, study, hobby work, charities, schools, and public institutions.
