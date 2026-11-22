# portamento

_In music, a portamento is a smooth slide from one note to the next._

Declarative scroll-driven animation and layout for scrollytelling. The
effects run entirely in CSS: no scroll listeners, and no JavaScript while
you scroll. Write it with Svelte or React components, or with custom
elements in plain HTML.

Built on CSS scroll-driven animations (`animation-timeline: view()`), which
are Baseline in Chrome/Edge 115+, Safari 26+ and Firefox 159+. In older
browsers everything renders in its resting state, and an optional small
script keeps the section fades working.

```html
<link rel="stylesheet" href="portamento/src/index.css" />
<script type="module" src="portamento/src/elements.js"></script>

<pt-anim x-start="xs:-10vw xl:-30vw" range="entry">
  slides in from the left as it enters the viewport, further on wide screens
</pt-anim>
```

Run the demos locally:

```bash
npm install && npm run demo   # then open http://localhost:4321/demo/
```

The custom-element demos also open straight from disk, except that browsers
won't apply CSS mask images to a `file://` page, so the masked shapes in
`lyra` and `bowman` only show through the server.

`demo/index.html` is the showcase. Eight real sites, first hand-built and
now ported to portamento, each with a phone layout:

- `demo/gauntlet/`: a photo essay with rows, collages and pinned backgrounds.
- `demo/gather/`: an event page with photo collages over pinned parallax
  layers.
- `demo/lyra/`: a product page whose wordmark animates across the whole
  cover, with a rocket drifting behind the overview.
- `demo/bowman/`: an event page with turning patterned backdrops, a drifting
  two-layer logo and parallax photos.
- `demo/lcc/`: a company homepage with a sunset drifting across the whole
  page, a pinned logo and film grain over everything.
- `demo/rooster-king/`: a nine-page multimedia memoir: pinned backdrops,
  lyric videos and poems typed out on brush strokes. Ported by a script
  (`port.py`) and checked against the original, element by element, at
  four scroll positions on desktop and phone; the original's audio is left
  out.
- `demo/homepage/`: a personal homepage built before portamento existed:
  hand-written grids, blend modes everywhere and twenty scroll animations.
  Each section's grid is now one `<pt-row flow>`, each grid item a layer
  with its columns and motion as attributes, and it matches the original
  element for element at every scroll position, from 390px to 1800px.
- `demo/portfolio/`: a design portfolio whose parallax ran on Rellax, a
  scroll-listener library, with hand-placed collages that fell into one
  column of images on phones. Rebuilt on the grid: each project's collage
  is a group of overlap layers (`build.py` writes them from a table, with
  a phone arrangement as width maps), and the motion is scroll-driven CSS
  matched to Rellax's formula.
- `demo/paris/`: the Paris chapter of Poison Cookie (Bearded Ladies
  Cabaret, 2020), a scrapbook of postcards holding videos, torn posters
  and curtained interviews, first built in Gatsby on a 3D-perspective
  scroll box. Each of its ~40 sections is a `<pt-section>` (`build.py`
  writes them): its perspective depths become `parallax` that keeps each
  layer's relative depth, the curtains open from the section's
  `--pt-in-view` with no script, the art it blended in a canvas is
  unblended once into transparent images, and on phones its collages
  stack (`stack-below`).
- `demo/wallcloud/`: Wall Cloud (Young Unknowns, 2013), a "media book"
  setting the song "I Want to Lose" to a poem and still images, once
  clicked through a page at a time, now scrolled. The poem scrolls, a
  stanza a screen, as ordinary text wiping in line by line on Wall Cloud's own watercolor
  strokes; the pictures behind it turn by themselves, as they did, once
  you reach them. Each picture and its pages are a timed section (a
  chapter): its picture, a pinned layer, slides in from the right as the
  chapter crosses the middle of the screen and out to the left as it
  leaves (the other way scrolling up: a scroll-driven flag says which
  side of the chapter you're on), and the frames inside it fade in on
  their own pages, timed sections nested in it. Its animations are
  filmstrips (the glitch shuffled), and the arrow keys still turn a page.
  `build.py` writes it, reading the poem from the original.

`demo/swarm/` is a stress test: 250 shapes, each drifting, spinning,
scaling, fading and (half of them) blurring or shifting colour its own way,
with a frame-rate readout, a timed scroll test, a filters switch and the
same motion written as plain CSS (`?plain=1`) for comparison. 250 is where
Chrome, Firefox and Safari all held about 60fps on a MacBook Air, even
while busy; `?n=` goes higher for testing. At 500 Safari drops to about
40fps, at 1,000 every browser to 20–35, and at 3,000 to single figures,
however the CSS is written.

`demo/compare/` builds the same scene four
ways (custom elements, Svelte, React, and bare classes), and they render
identically. [Recipes](#9-recipes) has copy-paste versions of a pinned hero,
a fade section and horizontal scrolling (`demo/recipes/` runs them),
[brush strokes](#10-strokes-behind-text) puts a stroke behind each
line of text (`demo/strokes/`), and every option and its default is listed
in the [reference](#reference) at the end.

## 1. Setup

Every way of writing it produces the same classes and custom properties,
and the CSS does the rest.

**Svelte** (written in Svelte 4 syntax, so it works in 4 and 5):

```svelte
<script>
  import { Section, Layer, Anim, anim } from "portamento/svelte";
</script>

<Section>
  <Layer pinned colStart={2} colEnd={9} alignX={0.2}>
    <h1 use:anim={{ parallax: 0.4 }}>…</h1>
    <!-- or: <Anim as="h1" parallax={0.4}>…</Anim> -->
  </Layer>
</Section>
```

**React**:

```jsx
import { Section, Layer, Anim, anim } from "portamento/react";

<Section>
  <Layer pinned colStart={2} colEnd={9} alignX={0.2}>
    <Anim as="h1" parallax={0.4}>…</Anim>
    {/* or, without a wrapper: <img {...anim({ parallax: 1.3 })} /> */}
  </Layer>
</Section>;
```

**Plain HTML, with custom elements.** Options are attributes, and one script
tag (no build step) turns them into styles:

```html
<script type="module" src="portamento/src/elements.js"></script>

<pt-section>
  <pt-layer pinned col-start="2" col-end="9" align-x="0.2">
    <pt-anim parallax="0.4"><h1>…</h1></pt-anim>
  </pt-layer>
</pt-section>
```

`<pt-section>`, `<pt-group>`, `<pt-row>`, `<pt-layer>` and `<pt-anim>` use
light DOM, so your CSS and the scroll timelines reach inside. Their
attributes only take effect once the script defines them, so load it early,
in the `<head>`; until then they're hidden, then [fade in](#7-fades). To
avoid layout shifts while images load, give images their `width` and
`height`. Don't render Svelte or React children into `<pt-layer>`, because
moving them into its inner wrapper confuses the framework. Use the
components instead.

Pages opened straight from disk (`file://`) can't load modules, so for those,
or anywhere without a bundler, there's one classic script,
`dist/portamento.js` (minified, about 4KB gzipped). It defines the elements
and puts the helpers on `window.portamento`. Put it at the end of the
`<body>` (or give it `defer`). `dist/portamento.css` is the CSS in one file,
so the browser doesn't fetch `src/index.css` and then its three imports:

```html
<link rel="stylesheet" href="portamento/dist/portamento.css" />

<script src="portamento/dist/portamento.js"></script>
<script>
  portamento.initScrollFallback();
  portamento.keepPlaceOnResize();
</script>
```

`npm run build` rebuilds them (and `dist/markers.js`), and `npm run demo` keeps the script current
while you work.

**Under the hood: classes and custom properties.** This is what all of the
above write, and it works with no JavaScript at all:

```html
<section class="pt-section">
  <div class="pt-layer pt-layer--pinned" style="--pt-col-start: 2; --pt-col-end: 9; --pt-align-x: 0.2">
    <div class="pt-layer__inner">
      <h1 class="pt-anim" style="--pt-parallax: 0.4">…</h1>
    </div>
  </div>
</section>
```

Everything works this way, but [width maps](#5-screen-widths) become long
`calc()`s, so this is better generated than written by hand. For pages that
ship no script, render the Svelte or React components on the server: the
output is exactly this, options and width maps included as inline styles.

How the names map: `colStart` (prop) = `col-start` (attribute) =
`--pt-col-start` (CSS). Components take an `as` prop for the element type
and pass `class`/`className`, `style` and any other props through. Both
packages ship TypeScript types.

Every wrapper also takes four **shortcuts**, each described with its
feature: [`minHeight` and `height`](#2-sections-and-layers),
[`blend`](#6-motion-and-effects) and [`fade`](#7-fades).

### Loading only part of the CSS

`portamento` is all five files; each is also exported on its own:

| File | Gives you | Needs |
| --- | --- | --- |
| `portamento/layout.css` | layers, rows, screen widths, overlap, pinning, blend modes | overlap layers need a positioned parent (`.pt-group` from `section.css`, or your own `position: relative`); pinned layers need `section.css` |
| `portamento/anim.css` | `.pt-anim` and `<pt-anim>` | nothing |
| `portamento/section.css` | groups, sections, in-view fades, `.pt-fade` | nothing |
| `portamento/filmstrip.css` | filmstrips | nothing (the element pauses them off screen) |
| `portamento/grain.css` | film grain | nothing (its tile is `packs/grain/plate.webp`, loaded only when grain is used) |

Pinned layers need `section.css` twice over: for their fade, and for the
section's `--pt-group` timeline that animations inside them run on.

### Browsers

Shares of global traffic from caniuse (November 2026):

| | Needs | Share |
| --- | --- | --- |
| Everything | Chrome/Edge 115, Safari 26, Firefox 159 (scroll-driven animations) | ~88% |
| Correct layout, animations at rest | Chrome/Edge 111, Safari 16.4, Firefox 128 (`@property`, `tan()`/`atan2()`, `lvh`, `:is()`) | another ~5% |
| Correct static layout, width maps step | older: no `@property` (Safari 15.4–16.3, Firefox 108–127) or no `tan()` (Chrome/Edge before 111) | ~2.5% (plus ~2% in browsers caniuse can't place) |

The first row grows fast: most of the gap is iOS 18 users who haven't
updated yet and Firefox 157–158, released weeks before 159.

Without scroll-driven animations, everything renders in its resting state,
so content never stays hidden. Timed fades also need container style
queries. This script covers both cases:

```js
import { initScrollFallback } from "portamento/fallback";
const stop = initScrollFallback(); // no-op where the CSS path works
```

It uses IntersectionObserver to toggle `data-pt-in-view` on each section that
needs it, reading each section's own `--pt-trigger-inset` so it flips at the
same place as the CSS. Without container style queries, it also sets
`data-pt-stacked` on groups below their `--pt-stack-below`, and without
`tan()`, `data-pt-full-width` on layers below their
`--pt-full-width-below`. Call it again
after you add sections. Without it, `--pt-in-view` stays 1, so everything
shows, and collages stay overlapped at every width.

**If you use pinned layers, the script isn't optional** in those browsers:
pinned layers are fixed to the viewport, and without the fades every one of
them shows at once, stacked on top of each other.

In the last row, every option has its default written into the CSS
(`var(--pt-col-start, 1)`), since without `@property` nothing registers
one, and the layout is the same as in a current browser. Without `tan()`,
a width map can't slide, so the custom elements give each one the value
for the current width instead: each value holds from its width up (the
first one below that too), switching when the window crosses a width,
like breakpoints. The Svelte and React components write the sliding
`calc()`, so their width maps need `tan()`. `full-width-below` there needs
`initScrollFallback()`, which also covers stacking. `round()` (Chrome
125) is optional: without it, only width keyframes lose their snapping to
grid lines.

## 2. Sections and layers

A page is a stack of **sections**. Inside each one, **layers** hold the
content and can scroll normally, overlap each other, or
[pin to the screen](#3-pinning-and-parallax).

**`.pt-group`** sets `position: relative` and creates a named view timeline,
`--pt-group`, that anything inside it can [animate against](#8-timing-and-triggers).

**`.pt-section`** is a group that also tracks whether it's on screen, as
[`--pt-in-view`](#8-timing-and-triggers) (0 to 1). Pinned layers fade with it.

**`.pt-layer`** places content on the [grid](#4-layout-grid). Its one
required child, `.pt-layer__inner`, holds the content: one child is placed
on its own, and several stack like normal content, aligned together as one
block. Modifiers:

- **`.pt-layer--overlap`** fills its nearest positioned ancestor (a group or
  section) instead of taking up space, so layers can stack. To put it back
  in the flow on narrow screens, say an image behind the text on desktop but
  above it on a phone, give the group or section a
  [`stack-below`](#stacking-a-collage). For an image *beside* the text, use
  a [row](#rows).
- **`.pt-layer--stretch`** (`stretch`) gives the content the layer's full
  height: children stretch, and `height: 100%` inside works, e.g. an image
  cropped to the height of the text beside it. It needs a layer with a
  height of its own, like an overlap layer.
- **`.pt-layer--pinned`** fixes the layer to the screen while its section is
  in view; see [Pinning and parallax](#3-pinning-and-parallax).

**Sizes.** `minHeight` / `min-height` sets `min-height` and `height` sets
`height`, on layers, sections, groups and rows (a bare number means px).
Both take [width maps](#5-screen-widths). `height` is handy on a pinned
layer that shouldn't be a full screen tall, and a `min-height` gives
[vertical alignment](#4-layout-grid) room to work.

Don't put `.pt-anim` on a `.pt-section` element itself, because both set
`animation`. Wrap it instead.

## 3. Pinning and parallax

**`.pt-layer--pinned`** (`pinned`) fixes the layer to the screen while its
section is in view, and fades it in and out with the section, over the
section's `fade-duration` or the layer's own ([Fades](#7-fades)). Anything
animated on or inside a pinned layer uses the section's timeline by
default, because a pinned element never moves through the viewport, so
`view()` wouldn't do anything.

A pinned layer is `position: fixed`, so it paints over anything unpositioned
that comes after it. Put what should scroll over it in a group, which is
positioned ([A pinned hero](#a-pinned-hero)).

**Parallax** is an element's apparent speed relative to the page:
`--pt-parallax` (`parallax`), 1 = normal, 2 = twice as fast. In normal
flow, use values of 1 or more. For slower ones, pin the element.

**Use pinning for anything slower than the page.** Slow parallax in normal
flow has to pull the element *back* against the scroll every frame, and
any frame where the two disagree shows up as a jump. A pinned element isn't
moved by the page at all, so there's nothing to disagree with.

```html
<section class="pt-section">
  <div class="pt-layer pt-layer--pinned">
    <div class="pt-layer__inner">
      <h1 class="pt-anim" style="--pt-parallax: 0.4">drifts up slowly</h1>
    </div>
  </div>
  …
</section>
```

**Pinned parallax.** Inside a pinned layer, `--pt-parallax` is an exact
speed: 0.4 moves at 40% of the scroll speed, driven only by the animation.
The default there is 0 (stays put). A pinned element sits at its laid-out
position when its section's top reaches the top of the screen, and it keeps
moving for `--pt-pin-distance` (`pin-distance`) of scrolling (default
`1000lvh`).

**Section parallax.** Or move a pinned element the way it would move in
normal flow, relative to its section: `--pt-section-parallax: 1.2`
(`section-parallax`, `sectionParallax`) runs from 20lvh below its pinned
spot to 20lvh above it across the section's time on screen, faster than the
page by the same amount an in-flow 1.2 would be. A backdrop that drifts a
little against the scroll while its section passes, without leaving the
screen.

## 4. Layout grid

`.pt-layer` places content on a 12-column grid sized from the viewport. You
don't need a grid container.

```html
<div class="pt-layer" style="--pt-col-start: 2; --pt-col-end: 7; --pt-align-x: 0">
  <div class="pt-layer__inner"><p>Left-aligned in columns 2 to 7</p></div>
</div>
```

There are 14 tracks: 1 is the left gutter, 2 to 13 are the body columns,
14 is the right gutter. Start and end are inclusive, so the default (1 to
14) is full bleed, 2 to 13 is body width, and 5 to 5 is one column.

`--pt-align-x` / `--pt-align-y` place the content inside the layer:
0 = left/top, 0.5 = centred (default), 1 = right/bottom. Give the layer a
`min-height` so vertical alignment has room to work.

Columns and alignment can take a value per screen width; see
[Screen widths](#5-screen-widths).

**Width.** Set `--pt-body-width` (default `min(50rem, 100vw)`) and
`--pt-col-gap` (default `min(1rem, 3.5vw)`) on `:root`.

**Hanging off the edge.** `bleed` (`.pt-layer--bleed`) lets the content
keep its own width, even wider than the layer, and alignment places it by
the leftover space, which is now negative: `align-x="1"` puts its right edge
on the layer's right edge and the rest hangs out to the left, `0` the
other way round. So "the slice's edge touches column 9 and the rest runs
off the screen" is:

```html
<pt-layer bleed col-start="1" col-end="700:9 700:9" align-x="1">
  <img src="pizza.jpg" alt="A slice of pizza" style="width: 120vw">
</pt-layer>
```

The content keeps its own width, so give it one (here 120vw); text in a
bleeding layer stays on one line. `bleed` on its own is always on; as a
number it takes width maps, so `bleed="700:1 700:0"` bleeds only below
700px, e.g. to keep a photo big on phones and crop it at the screen edge
while it sits normally in its columns on desktop (this needs container
style queries). To move the whole layer instead, see
[Moving a whole layer](#moving-a-whole-layer).

Sections, groups and rows clip what sticks out sideways (`overflow-x: clip`,
which, unlike `hidden`, leaves scroll timelines alone), so the page doesn't
scroll sideways. Only sideways: something placed across the boundary
between two sections, half in each, still shows. To send phones a cropped
image instead of hiding most of a big one, use `<picture>` with a `media`
source.

### Rows

Layers on their own stack top to bottom, and `overlap` takes them out of the
flow. **`.pt-row`** (`<pt-row>`, `Row`) puts its children side by side at
their columns on desktop and stacks them on mobile, with the page flowing
around it either way:

```html
<div class="pt-row">
  <div class="pt-layer" style="--pt-col-start: 8; --pt-col-end: 13">
    <div class="pt-layer__inner"><img src="…" alt="…" /></div>
  </div>
  <div class="pt-layer" style="--pt-col-start: 2; --pt-col-end: 7; --pt-align-x: 0">
    <div class="pt-layer__inner"><p>Text on the left, image on the right.</p></div>
  </div>
</div>
```

- **Desktop:** every child sits in one grid row at its columns. The row is as
  tall as its tallest child, and `--pt-align-y` places the others within that
  height. Columns that overlap overlap on purpose, without leaving the flow.
- **Narrow screens (900px and below, or the row's own `stack-below`):**
  children stack in **source order**, so write
  them in the order they should read on a phone, which is also the order
  screen readers use. Columns decide desktop placement on their own. The
  example above has the image on the right on desktop and above the text on
  mobile. To put it below, put it second.
- On mobile each child spans the body width (2 to 13), or bleeds to an edge
  if its desktop columns do, unless its columns are width-mapped. Children
  whose mobile columns fit side by side stay side by side.
- `--pt-row-gap` (default `2rem`) spaces the stacked children.
- **Stack where it suits the content:** `stack-below="700px"` (`stackBelow`,
  `--pt-stack-below`) keeps a row side by side down to 700px; a larger value
  stacks it sooner. Like the collage stack width below, it needs container
  style queries, and `initScrollFallback()` covers older browsers (without
  either, the row stacks at 900px). Give a stacked image its narrow-screen
  columns with a width map that switches at the same width, e.g.
  `col-start="xs:2 700:7 700:8"`, so it doesn't jump to the full width.
- **A grid that wraps:** `flow` (`.pt-row--flow`, `<pt-row flow>`) lets the
  children fill rows the way plain grid items do. Each one goes on the first
  row, at or after the one before it, where its columns are free, so two
  that fit side by side share a row and the next one wraps below. Use it to
  lay out a whole section as one grid. `--pt-row-gap` spaces those rows, and
  the row still stacks on narrow screens unless `stack-below` says otherwise.
- A row is positioned, so an `overlap` layer inside it covers the row, which
  makes a background that follows the row's height.

Children don't have to be layers: any element with `--pt-col-start` /
`--pt-col-end` is placed the same way. Use a layer when you want the
alignment options.

### Stacking a collage

A row is for things that sit *beside* each other. A collage, where images
overlap the text on purpose, never "runs out of room" in that sense, so
nothing tells it when to stack. Each one stops reading at a different
width, so give it its own:

```html
<pt-section stack-below="700px">
  <pt-layer overlap col-start="700:2 700:8" col-end="13">…image…</pt-layer>
  <pt-layer align-x="0.3" min-height="50lvh">…text…</pt-layer>
</pt-section>
```

Below `--pt-stack-below` (`stackBelow`, `stack-below`), the overlap layers
that are direct children of that group or section drop into normal flow, in
source order, so here the image ends up above the text. Each
group or section sets its own width.

Stacking only changes how the layers flow; their columns stay whatever you
set. So give a stacked layer its narrow-screen columns with a width map.
The image above switches at the same width it stacks: body width (2 to 13)
below 700px, columns 8 to 13 from there up.

It works in CSS alone wherever container style queries do (Chrome 111+,
Safari 18+, Firefox 151+). Media queries can't read custom properties, so
the group turns its width into a 0/1 flag that a style query reads. In
older browsers, `initScrollFallback()` covers it with `matchMedia`
([Browsers](#browsers)).

## 5. Screen widths

Numeric options can take a value per screen width instead of one value: a
*width map*. In between those widths the value slides from one to the next;
below the narrowest and above the widest, it holds.

```svelte
<Layer colStart={{ xs: 2, 900: 3, "2xl": 5 }} colEnd={{ xs: 13, 900: 10, "2xl": 9 }} alignX={{ xs: 0.5, 900: 0, "2xl": 1 }}>
  <Anim xStart={{ xs: "-10vw", xl: "-30vw" }} parallax="xs:1 lg:1.4">…</Anim>
</Layer>
```

```html
<pt-layer col-start="xs:2 900:3 2xl:5" col-end="xs:13 900:10 2xl:9" align-x="xs:.5 900:0 2xl:1">
```

That works for columns, alignment, `minHeight` and `height` (layers,
sections, groups, rows), `rowGap`, and the animation numbers: offsets,
scale, rotate, skew, opacity (start, hold and end) and `parallax`. Filters,
ranges, easings and other non-numeric options don't slide, so they take one
value.

**Presets.** Widths are px numbers or presets. The presets are Tailwind's
breakpoints, `sm` 640, `md` 768, `lg` 1024, `xl` 1280 and `2xl` 1536, plus
`xs` 375 for phones (Tailwind's unprefixed base covers those, but a value
that slides needs a width to slide from). One difference from Tailwind:
they're points the layout slides between, not "from here up". `"md:3 xl:5"`
is 3 at 768px and 5 at 1280px either way, but in between Tailwind steps and
this slides. Each option can use its own widths. A plain value
(`colStart={3}`) still means the same at every width.

- **Columns land on whole grid lines,** so a layer's edges jump from line to
  line as the width changes. For smooth movement, slide the alignment.
- **For a hard switch,** give one width two values (in the string form):
  `alignY="900:0.2 900:0.7"` is 0.2 below 900px and 0.7 from there up.
- **Values with spaces** are fine inside brackets:
  `min-height="700:100lvh 700:max(75lvh, 38rem)"`.
- **Name your own widths** so a layout's switch reads as one word. On the
  page, `<html data-pt-widths="phone:700">`; in code (before rendering),
  `defineWidths({ phone: 700 })` from `portamento/react`,
  `portamento/svelte` or `portamento/elements`. Then
  `col-start="phone:2 phone:8"` is 2 below 700px and 8 from there up. The
  demos all switch this way.
- **Rows:** a child with width-mapped columns keeps them below 900px, where
  other row children switch to the body width. Children still stack there.
- **Plain HTML:** the custom elements take width maps as attributes
  (`<pt-anim x-start="xs:-10vw xl:-30vw">`). With bare classes you'd write
  the `calc()` below yourself, which is why that's better generated.

[`demo/fluid`](demo/fluid/index.html) shows it; resize the window.

**Under the hood,** a width map becomes one `calc()` of the viewport width,
written to the option's usual property:

```css
/* xStart="xs:-10vw xl:-30vw": -10vw up to 375px, sliding to -30vw at 1280px */
--pt-x-start: calc(-10vw + (-30vw - -10vw) * clamp(0, tan(atan2(var(--_pt-vw, 100vw) - 375px, 905px)), 1));
```

Each further width adds one more `+ (next - this) * clamp(…)` term.
(`tan(atan2(a, b))` is `a / b` as a plain number, which dividing two lengths
isn't yet in every browser. `--_pt-vw` is `100vw` registered as a `<length>`,
so it reaches `atan2()` in px: Chrome up to at least 133 gets `atan2()` wrong
with viewport units in it.) It's an ordinary computed value, so there's no
animation, nothing to inject, server rendering just works, and the scroll
animations read it like any other value; the transform still runs on the
compositor.

For what width maps can't do, like easing between widths or sliding a
filter, write [width keyframes](#width-keyframes).

### Full width on phones

Below a width you choose, layers can span the whole screen (tracks 1 to 14)
unless you say otherwise: set `--pt-full-width-below` (`full-width-below`,
`fullWidthBelow`) on a section, a group, or anything above them; it
inherits.

```html
<html style="--pt-full-width-below: 900.02px">   <!-- every layer on the page -->
<pt-section full-width-below="700px">…</pt-section>  <!-- or one section -->
```

A layer whose columns have a width map keeps them, so the narrow-screen
exceptions are the only ones you write. Rows keep their own rule (body
width when stacked).

### Keeping your place on resize

When the window's width changes, everything above the reader changes
height (columns, width maps, rows stacking), but the browser keeps the same
pixel scroll position, so the page slides under them. Browsers' own scroll
anchoring is meant to fix this, but Safari doesn't have it and the others
turn it off when layout like stacking moves elements. This opt-in helper
keeps whatever was in the middle of the screen in the middle:

```js
import { keepPlaceOnResize } from "portamento/anchor";
const stop = keepPlaceOnResize();
```

It notes the place once scrolling settles (nothing runs while you scroll)
and restores it on width changes only, since phone toolbars change the
height mid-scroll.

## 6. Motion and effects

Put `.pt-anim` on any element and describe where it starts and ends. Anything
you leave out stays put. It doesn't need its own wrapper: a list item, a
heading or an image can be the `.pt-anim` (with the custom elements too,
since the class works on any tag), or use `<pt-anim>` around it.

**A layer can animate itself:** give `<pt-layer>` (or `Layer`) the same
options, `<pt-layer pinned x-end="-2vw" range="exit">`, and it gets
`.pt-anim`. That moves the layer's whole box, on its own timeline (or the
section's, when pinned), which is what a wrapper inside it can't do when the
layer is taller than its content. Not together with
[width keyframes](#width-keyframes), which are an animation too.

The channels run at the same time:

- **Transform:** `--pt-x-start`/`-end`, `--pt-y-*`, `--pt-scale-*`,
  `--pt-rotate-*`, `--pt-skew-*`
- **Filter:** `--pt-filter-start`/`-end`, e.g. `blur(20px)`
- **Opacity:** `--pt-opacity-start`/`-end` (see [Fades](#7-fades))
- **Parallax:** `--pt-parallax` (see [Pinning and parallax](#3-pinning-and-parallax))
- **Extra:** `--pt-extra`, any animation shorthand with your own `@keyframes`:

```css
.hero {
  --pt-extra: ease-out shrink both;
  --pt-extra-range: contain 0% cover 50%;
}
```

Transform, filter and opacity also take an optional `-hold` (see below).
When and how fast each one runs is in [Timing and triggers](#8-timing-and-triggers).

Each channel only runs on elements that use it: an animation from nothing
to nothing still updates every frame, and a filter one costs as much as a
real filter, which on a page with a thousand animated elements is a third
of the frame rate. Variables in the element's inline style switch their
channel on by themselves, which covers the components, `use:anim`, `anim()`,
`<pt-anim>` and inline `style="…"`. Set from a stylesheet, they also need
the channel's class: `.pt-anim--transform`, `.pt-anim--parallax`,
`.pt-anim--filter` or `.pt-anim--opacity` (a channel's `-hold` class, below,
does it too).

**In, hold, out.** Give a channel a hold value and it animates in as the
element enters the viewport, holds while it's in view, and animates out as
it leaves:

```html
<p class="pt-anim" style="--pt-opacity-start: 0; --pt-opacity-hold: 1; --pt-opacity-end: 0">
```

```svelte
<Anim as="p" xStart="-20vw" xHold="0px" xEnd="20vw" opacityStart={0} opacityHold={1} opacityEnd={0}>
```

Every transform part, the filter and the opacity take a hold
(`--pt-x-hold`, `--pt-filter-hold`, `--pt-opacity-hold`, …). Channels without
one keep going straight from start to end. A few details:

- CSS can't add a keyframe only when a variable is set, so a hold switches
  its channel to a second set of keyframes. A hold in the element's inline
  style does this automatically, and that covers the components,
  `use:anim`, `anim()` and inline `style="…"`. A hold set from a stylesheet
  also needs the channel's class: `.pt-anim--transform-hold`,
  `.pt-anim--filter-hold` or `.pt-anim--opacity-hold`.
- By default the in and the out are the timeline's `entry` and `exit`, so
  holds need a view timeline (the default, or the section's when pinned).
  The channel's range clips them: at `contain` you'd only see the hold. To
  put the in and the out anywhere, see
  [Custom in and out](#custom-in-and-out).
- The channel's easing applies to the in and the out separately, so
  `ease-in-out` eases into the hold and out of it.
- In the transform channel, parts without a hold stop halfway between their
  start and end.

### Moving a whole layer

`translateX` / `translateY` (`translate-x`, `--pt-translate-x`) shift a
layer in any unit, a percentage being of the layer's own size, e.g.
`translate-x="700:70% 700:0%"` to push a full-bleed image 70% off the right
edge on phones. `rotate` and `scale` work the same way (`rotate="-4deg"`,
`scale="0.9"`), for the tilted-photo look. All of them take width maps.
These don't animate with the scroll; they place the layer. They're only set
when you use them, since each makes the layer a stacking context.

### Width keyframes

For what width maps can't do, like easing between widths or sliding a
filter, write keyframes driven by the screen width and name them in
`--pt-width-keyframes` (`widthKeyframes` prop, `width-keyframes`
attribute):

```css
@keyframes art-width {
  0%   { width: 100%; animation-timing-function: ease-in; } /*  375px */
  100% { width: 70%; }                                     /* 1536px */
}
```

```html
<img class="pt-width-keyframes" style="--pt-width-keyframes: art-width">
```

0% is `--pt-width-keyframes-from` (default `375px`) and 100% is
`--pt-width-keyframes-to` (default `1536px`), so a stop for width *w* goes
at (*w* − from) / (to − from). Values that can't slide (a keyword, say)
switch halfway between their stops. Inline `--pt-width-keyframes` switches
it on by itself; from a stylesheet, add `.pt-width-keyframes`. These run as
a paused animation whose position the viewport width sets, so they can't go
on a section or a `.pt-anim`, which run animations of their own.

### Stacking with the element's own styles

By default the transform, filter and parallax channels *replace* the
element's own `transform`, `filter` and `translate`
(`animation-composition: replace`). That lets the browser run transform and
parallax off the main thread, so they keep tracking the scroll when the
page is busy. If an element is positioned with its own transform or
translate (say `translate: -50% -50%` to centre it), set
`--pt-composition: add` on it and the animation stacks on top instead, at
the cost of running on the main thread. The opacity and filter channels
always run on the main thread. [`demo/bench`](demo/bench/index.html)
measures the difference.

Animation options never leak: a `.pt-anim` inside another doesn't pick up
its parent's values.

### Blend modes

`blend="multiply"` (on every wrapper, and on `Anim`, `use:anim` and
`anim()`) sets `mix-blend-mode`; with classes, `.pt-blend-multiply`,
`-screen`, `-overlay`, `-color-burn`, `-hard-light`, `-difference`,
`-exclusion`, `-luminosity`, `-plus-lighter` and the rest. An element only
blends with what's behind it *inside its stacking context*, and pinned
layers and `.pt-anim` elements that move, scale, rotate, filter or fade
each create one. To blend a whole pinned layer with the page, put the blend
on the layer, not on its child.

### Filmstrips

A filmstrip is a short animation from one image: its frames stacked top to
bottom, played like film, as Wall Cloud's train and snowfall were. No video,
no GIF: one JPEG and a CSS animation stepping through it.

```html
<pt-filmstrip src="train-strip.jpg" frames="7" fps="10"></pt-filmstrip>
<pt-filmstrip src="snowfall-strip.jpg" frames="5" fit="cover" focus-x=".3"></pt-filmstrip>
<pt-filmstrip src="train-strip.jpg" frames="7" scrub loops="3"></pt-filmstrip>
```

- `frames` (how many the image holds) and `fps` (10). The frame's shape
  comes from the image (its width ÷ its height ÷ `frames`), or `ratio`.
- By default it's as wide as you make it and as tall as a frame. `fit="cover"`
  fills the element instead (give it a size, or `position: absolute; inset:
  0` in a positioned parent), cropped around `focus-x` / `focus-y` (0 to
  1), as `object-fit: cover` and `object-position` would.
- It pauses while it's off the screen, and with reduced motion it shows one
  frame (`still`, the first).
- `shuffle` plays the frames in a random order with nothing repeating, for
  things that flicker rather than move: every transition from one frame
  to another happens exactly once a loop (an Eulerian circuit through all
  of them), so no frame follows itself and no pair of frames, or any
  longer run, comes round twice. Five frames make a loop of twenty; a
  number seeds a different order.
- `scrub` plays it with the scroll instead of the clock: its frames follow
  its own pass through the screen (`scrub-range`, `cover`), `loops` times.
  In a pinned layer, give it `scrub-timeline="--pt-group"`.

Without the script, `.pt-filmstrip` with `--pt-src: url(…)`, `--pt-frames`,
`--pt-fps` and `--pt-ratio` plays the same (`.pt-filmstrip--cover`,
`.pt-filmstrip--scrub`), just without pausing off screen. In Svelte,
`<Filmstrip src frames>` or `use:filmstrip`; in React, `<Filmstrip>`;
`filmstrip(element, options)` from `portamento/elements` does it by hand.

### Grain

Film grain over the page: the Lifestyle Computer Company homepage's, two
layers of plate dust flickering over everything, one changing 8 times a
second and the other 12.

```html
<pt-grain></pt-grain>
<pt-grain strength="0.6" fps="12" size="24rem"></pt-grain>
<div class="card" style="position: relative"><pt-grain local></pt-grain>…</div>
```

- It never visibly repeats, with no script: each layer is the tile moved
  and stretched by eight stepped animations at once, added together
  (`animation-composition: add`), whose loops of 2, 3, 5, 7, 11 and 13
  steps share no factor, so a layer only comes round again after some
  60,000 frames. The stretching changes the dust's spacing, so each frame
  reads as new grain rather than the same grain moved.
- It costs next to nothing: two layers moving and stretching on the
  compositor, no repainting, nothing on the main thread.
- `strength` (its opacity, 1: the layers at 0.4 and 0.3), `fps` (the first
  layer's, 8; the second's is 1.5×), `size` (the first layer's tile,
  `40rem`; the second's is ¾), `blend` (`plus-lighter`, which only adds
  light: right for dark pages; on light ones try `difference`, or
  `normal` with a dark tile of your own, `src`).
- It sits over the page (`z-index: 100`, clicks pass through), or with
  `local` over its positioned parent. With reduced motion it holds still.

Without the script, `.pt-grain` with `--pt-grain-strength`, `--pt-grain-fps`,
`--pt-grain-size`, `--pt-grain-blend` and `--pt-grain-src: url(…)` is the
same (`.pt-grain--local`). In Svelte, `<Grain>` or `use:grain`; in React,
`<Grain>`; `grain(element, options)` from `portamento/elements`.
`demo/grain/` tries it over photographs, black and a light page.

### Reduced motion

With `prefers-reduced-motion: reduce`, `.pt-anim` doesn't animate at all,
and elements stay in their resting state. Section fades still happen,
because they're opacity changes, not motion, and the custom elements' fade
in on load is skipped.

## 7. Fades

There are two kinds of fade.

**An element fading as it moves:** `--pt-opacity-start` / `-end` on
`.pt-anim`. It animates `filter: opacity()` rather than the `opacity`
property. CSS can only *add* opacity values together, so animating `opacity`
directly would fight any opacity the element already has. Filters multiply
instead: an element with `opacity: 0.8` and `--pt-opacity-start: 0` fades
from 0 up to 0.8. To fade in, stay, and fade out again, add
`--pt-opacity-hold: 1` ([In, hold, out](#6-motion-and-effects)).

**Things fading with their section:** a section's
[`--pt-in-view`](#8-timing-and-triggers) goes from 0 to 1 for everything
inside it. Pinned layers, and anything with `fade` (`.pt-fade` with
classes), use it as their opacity. You can also use it yourself, e.g.
`opacity: var(--pt-in-view)`.

A section fades one of two ways:

- **Scroll-linked (default).** It fades over `--pt-fade-distance` (default
  `15dvh`) of scrolling, so the fade tracks the scrollbar.
- **Timed: `.pt-section--timed`** (`timed` prop/attribute). It switches at
  the trigger line and fades over `--pt-fade-duration` (default `1s`), so
  the fade plays out even if the reader stops scrolling. A pinned layer can
  set its own `fade-duration`.

Timed mode is still pure CSS. A scroll animation flips a flag on the
section, a container style query turns that into `--pt-in-view: 1` on its
children, and because that change comes from a selector rather than an
animation, it runs an ordinary CSS transition.

**The custom elements fade in on load.** Their attributes only take effect
once the script defines them, so until then they're laid out but invisible,
then fade in over `--pt-reveal-duration` (default `0.6s`; none with reduced
motion) instead of jumping into place. If the script never runs, they show
anyway after 3 seconds.

## 8. Timing and triggers

**Timelines.** An animation runs against its own pass through the viewport
by default (`view()`). Anything inside a group or section can run against
that group's instead: each one creates a named view timeline, `--pt-group`,
so `--pt-timeline: --pt-group` (`timeline="--pt-group"`) times the
animation to the whole section. Pinned layers use it by default. Any other
timeline works too, e.g. `scroll()` for the page.

**When a section counts as in view.** A section's `--pt-in-view` is 1 while
it's in view and 0 while it isn't, sliding between them over the fade (see
[Fades](#7-fades)). `--pt-trigger-inset` is how far into the screen the
section's edge has to reach:

| `--pt-trigger-inset` | In view while the section… |
| -------------------- | -------------------------- |
| `50dvh` (default)    | crosses the middle line |
| `25dvh`              | overlaps the middle half of the screen |
| `0dvh`               | is visible at all |
| `-20dvh`             | is within 20dvh of the screen |

Two values set the top and bottom of that band separately, like `margin`:
`trigger-inset="50dvh 10dvh"` (`--pt-trigger-inset-top` and
`--pt-trigger-inset-bottom`) comes into view when the section's top is 10%
of the way up the screen, and goes out when its bottom passes the middle.

```html
<section class="pt-section pt-section--timed"
         style="--pt-trigger-inset: 0dvh; --pt-fade-duration: 1.5s">
```

**Seeing the trigger lines.** The markers draw each section's lines on the
page while you build it: green where a section's top brings it into view,
pink where its bottom takes it out, a shaded band over each scroll-linked
fade, and a badge on each section with its live `--pt-in-view`. Sections
that share lines share a label. Turn them on with `?pt-markers` in the URL
or `<html data-pt-markers>`, which also lets a tool that can't watch the
page scroll check where triggers fall, and load them only while building:

```html
<script src="portamento/dist/markers.js"></script>  <!-- or: import "portamento/markers"; -->
```

From code, `showMarkers()` (from `portamento/markers`, or
`portamentoMarkers.showMarkers()` with the script tag) turns them on and
returns a function that removes them. They run a frame loop while they're
on, so leave them out of the page you ship.

**Progress.** A section or group with `progress` (`.pt-progress`) exposes
`--pt-progress` inside it: 0 as its top enters the bottom of the screen, 1
as its bottom leaves the top (its `cover` range). `.pt-page-progress`
exposes `--pt-page-progress` the same way, from the top of the page to the
bottom. Use them in any calculation, e.g. a progress bar, with the class on
the bar itself:

```html
<div class="bar pt-page-progress" style="transform-origin: left; scale: var(--pt-page-progress) 1"></div>
```

They're opt-in because they inherit: a value that changes every frame
makes the browser restyle everything inside the element that has it. Put
the class on the element that uses the value, never on `<html>` or
`<body>`: on `<body>`, the Paris demo spent 11ms of every frame restyling
the page, and Safari dropped to about 38fps. Browsers without scroll timelines keep them at 0.

**When an animation runs.** These apply to every channel of a `.pt-anim`:

| Property        | Default | Example |
| --------------- | ------- | ------- |
| `--pt-range`    | `cover` | `entry 0% cover 60%` |
| `--pt-ease`     | `linear` | `ease-out` |
| `--pt-timeline` | `view()` (pinned: `--pt-group`) | `scroll()` |

Each channel can override them, e.g. `--pt-transform-range`,
`--pt-filter-ease`, `--pt-opacity-timeline`.

### Custom in and out

For a channel with a [hold](#6-motion-and-effects), the in and the out are
the timeline's `entry` and `exit`. To put them anywhere, or ease them
differently, set `inRange` / `outRange` (`--pt-in-range` / `--pt-out-range`)
or `inEase` / `outEase`:

```svelte
<Anim xStart="-30vw" xHold="0px" xEnd="30vw" opacityStart={0} opacityHold={1} opacityEnd={0}
      inRange="cover 0% cover 15%" outRange="cover 35% cover 50%"
      inEase="ease-out" outEase="ease-in">
```

The unset ones default to `entry`, `exit` and the channel's easing. Any
timeline works, e.g. `timeline="scroll()" inRange="0% 10%" outRange="90% 100%"`.
These apply to every channel on the element that has a hold, replacing its
range; channels without a hold keep theirs. Inline they switch on by
themselves; from a stylesheet, add `.pt-anim--in-out`.

They run the in and the out as two separate animations, and two animations
on one property have costs:

- Chrome won't composite two transform animations on one element, so an
  element with a transform hold runs its transform on the main thread, like
  `add` composition does. Fades lose nothing; they're on the main thread
  anyway.
- Opacity multiplies, so the out works as a fraction of the hold:
  `opacityHold` must be a number above 0 and `opacityEnd` can't be above it.
  Fading in, holding and fading out (0 → 1 → 0) is fine; dimming while in
  view and brightening after (1 → 0.5 → 1) isn't.
- With `add` composition the out stacks on the hold, which is only right
  when the hold is the resting value (`0px`, `1`, `0deg`, `none`).

## 9. Recipes

Three common patterns, written with the custom elements; the components
take the same options as props. [`demo/recipes`](demo/recipes/index.html)
runs all three.

### A pinned hero

A full-screen picture that stays put while the title and text scroll over
it, then fades out as its section leaves:

```html
<pt-section>
  <pt-layer pinned>
    <img src="hero.jpg" alt="…" style="width: 100vw; height: 100lvh; object-fit: cover">
  </pt-layer>
  <pt-group>
    <pt-layer col-start="2" col-end="700:13 700:9" min-height="100lvh" align-x="0" align-y="0.8">
      <h1>Title</h1>
    </pt-layer>
    <pt-layer col-start="700:2 700:7" col-end="13" min-height="100lvh" align-x="1">
      <p>Text that scrolls over the picture.</p>
    </pt-layer>
  </pt-group>
</pt-section>
```

- The text is in a group because a group is positioned, and a pinned layer
  is `position: fixed`: positioned elements paint over unpositioned ones
  whatever the order, so text in plain layers would end up *under* the
  picture.
- Each text layer is a screen tall, so the picture holds for about two
  screens of scrolling. Add layers, or make them taller, to hold it longer.
- It fades out when the section's bottom passes the middle of the screen;
  move that with [`trigger-inset`](#8-timing-and-triggers).

### A fade section

Text that fades in as its section reaches the middle of the screen and out
as it leaves, beside a picture that fades and rises into place as it enters:

```html
<pt-section>
  <pt-row min-height="100lvh">
    <pt-layer fade col-start="2" col-end="7" align-x="0">
      <h2>Heading</h2>
      <p>Fades in and out with the section.</p>
    </pt-layer>
    <pt-layer col-start="8" col-end="13">
      <pt-anim opacity-start="0" y-start="3rem" range="entry 20% entry 100%" ease="ease-out">
        <img src="photo.jpg" alt="…" width="1200" height="900" style="width: 100%; height: auto">
      </pt-anim>
    </pt-layer>
  </pt-row>
</pt-section>
```

- `fade` follows the section, so the section needs some height to stay in
  view: here a screen (`min-height` on the row). A short section is in view
  only for a moment.
- Add `timed` to the section to fade over a set time once it crosses the
  line, instead of over a stretch of scrolling ([Fades](#7-fades)).
- The picture fades on its own, over its own entry, so it can lead or
  follow the text.

### Horizontal scrolling

A row of panels that slides sideways while the reader scrolls down:

```html
<pt-section class="hscroll">
  <pt-layer pinned bleed align-x="0">
    <pt-anim class="strip" range="contain" x-end="calc(100vw - 100%)">
      <img src="1.jpg" alt="…"> <img src="2.jpg" alt="…"> <img src="3.jpg" alt="…">
    </pt-anim>
  </pt-layer>
</pt-section>
```

```css
.hscroll { height: 400lvh; }   /* the scroll distance: taller is slower */
.strip { display: flex; gap: 4vw; padding: 0 8vw; height: 100lvh; align-items: center; }
.strip > * { flex: none; width: min(70vw, 40rem); }

/* where the strip can't move (reduced motion, or no scroll timelines),
   unpin it into a column, so every panel can still be reached */
@media (prefers-reduced-motion: reduce) {
  .hscroll { height: auto; }
  .hscroll > pt-layer { position: relative; height: auto; opacity: 1; }
  .strip { flex-direction: column; height: auto; padding: 4rem 8vw; }
}
@supports not (animation-timeline: view()) {
  /* the same three rules */
}
```

- Anything inside a pinned layer runs on its section's timeline, and
  `contain` is the stretch while the section covers the screen. Over it the
  strip moves left by its own width (`100%`) less the screen's (`100vw`),
  so the last panel ends at the right edge.
- `bleed` keeps the strip at its full width instead of squeezing it into
  the layer, and `align-x="0"` starts it at the left.
- Pinned layers ignore the pointer, so links in the strip need
  `pointer-events: auto` on them.

## 10. Strokes behind text

`<pt-text>` puts text on the [type scale](#a-type-scale-on-a-baseline-grid)
and a stroke behind each of its lines, as Rooster King's poems have them,
or one surface behind the whole passage. It's a separate script, since it measures the lines (the rest of
portamento is CSS): `import "portamento/text"`, or `dist/text.js` in a
script tag.

```html
<pt-text size="lg" lines="pen" color="#f4d03f" stagger="1.5">
  a list of things the sea returned<br>one shoe, the left
</pt-text>

<pt-text size="base" lines="paper" paper="newsprint">…</pt-text>

<pt-text size="base" lines="images" images="strokes/80.png strokes/555.png strokes/1322.png">…</pt-text>
```

- `size` sets the font size and line-height from the scale (`xs` to
  `8xl`; it has the scale's values built in, so typography.css is
  optional). `leading` adds grid lines to the line-height; with `lines` it's
  two unless you say otherwise, so the strokes have room.
- `lines` takes hand-drawn strokes, built in: `marker` (the 43 white marker
  strokes behind Rooster King's poems), `watercolor` (black paint) and
  `pen` (a white dry pen), both from Wall Cloud, all drawn by hand by Drew
  Schorno; any `color` recolours them. Or masking tape or torn paper (`tape`,
  `paper`, below), a pack of your own (`pack:…`), or `images` with
  `images="…"`. Every stroke is made ahead of time, by hand or rendered
  elsewhere; nothing is painted in the page but tape and paper, which are
  tiles and torn outlines. (More strokes come as more packs: scanned,
  painted, or rendered with patina.)
- Every option below is an attribute too, in kebab-case: `color`, `seed`,
  `ink` (printed ink, below), `reveal`, `stagger`, `grid`, `pad-x`,
  `pad-y`, `clip-text`, `avoid`.
  Changing one strokes it again; so does changing the text inside.
- Texts with the same source and look share one set of strokes for the
  page: each stroke is painted once, and no text starts on a stroke the
  one before it ended on.
- `lines="tape"` and `lines="paper"`: masking tape (a strip
  per line: ivory, a faint crinkle across it, a little see-through, its
  ends torn) and torn paper (strips torn from a sheet, the paper's paler,
  fibrous core showing along each tear, loose fibres past it). `paper`
  picks the sheet: `white` (the default), `cream`, `newsprint`, `kraft`,
  `washi`, `watercolor`, `recycled` or `black`, blank sheets rendered with
  patina, and a tear's fibres are as long as that paper's (washi's long and
  wispy). `edge="cut"` cuts the paper with scissors instead: straight edges,
  a snip at a time, not quite square. Strips and boxes show
  their edges with a faint shadow hugging them, so you can tell one from
  the next. `color` recolours the tape, or the paper keeping its texture. Each
  surface is a tile, made or fetched once; a strip or sheet is its
  outline filled with it, and only the edges are drawn on their own, so a
  box takes tens of milliseconds.
- The hand-drawn ones (`marker`, `watercolor`, `pen`) are packs, files in
  `packs/`, fetched when used, from beside
  portamento's own files; a site that bundles portamento serves them itself
  (copy `node_modules/portamento/packs`) and says where with
  `setPackBase("/packs/")`.
- `lines="pack:strokes/inkwash/"` uses a **pack** of your own: strokes made ahead of
  time (scanned, painted by hand, rendered elsewhere) as one sprite and a
  `pack.json`: `{ "sprite": "strokes.png", "height": 100, "widths": [143,
  177, …], "cap": 0.4 }`, each stroke a 100px row as wide as its entry, its
  ends `cap` of the height that don't stretch (or `"files"`, one image
  each). With `color` each stroke is a shape filled with that colour, so one
  pack is any colour. The built-in ones in `packs/` are examples.
- Behind big type a pack's strokes are shown bigger than they were drawn,
  and would blur. A pack can have sharper copies (`"scales"` in its
  pack.json: `{ "2": "strokes@2x.webp" }` for a sprite, `{ "2":
  "@2x/{name}.webp" }` for files), and a line shown bigger than the pack's
  height on its screen gets the smallest that covers it, fetched only
  then. The built-in packs have @2x copies: upscaled with Real-ESRGAN, the
  grain put back in (`scripts/upscale-packs.py`).
- Strokes reach past the text, and on a narrow screen past the window: give
  the page `overflow-x: clip` so it doesn't scroll sideways to show them.
- `box` puts one surface behind the whole passage instead: a paper box (the
  default) is a sheet torn as the strips are, its top and bottom gently and
  its sides roughly (or cut, with `edge="cut"`), a tape box strips of tape
  laid down it (each edge a faint line on the one below); images are picked
  by proportion. Not the hand-drawn packs (`marker`, `watercolor`, `pen`):
  they're strokes for lines, and stretched over a passage they blur and
  seam, so a box naming one gets paper. `pad` is its padding, a step of the
  spacing scale (`base`, 1rem, unless you say). Each box is painted once
  it comes within a screen of view, bigger than its element, and cropped to
  it: each corner pinned to the element's corner, the four cross-fading
  across the middle. Resized, it follows in the same frame, showing more or
  less of its middle: nothing stretches, and nothing is painted again
  (unless the element outgrows it: then it's painted bigger, and what was
  showing stays as it was). A tape box's strips are rows, the last pinned
  to the bottom; as the box grows, the next comes out from under it.
  A text has lines or a box, not both (given both, the box is used).
  `demo/boxes/` shows every kind, with a playground.

```html
<pt-text size="base" box="paper" paper="kraft" pad="sm">
  <p>A passage in a box…</p>
</pt-text>
```

In Svelte, `<Text size="lg" lines="pen">` or `use:text={{ size: "lg",
lines: "pen" }}` on any element; in React, `<Text as="p" size="lg"
lines="pen">`. Underneath, `text(element, options)` from `portamento/text`
does it for all of them, and `portamento/strokes` is the engine, for doing
it by hand:

```js
import { imageStrokes, strokeText } from "portamento/strokes";

const strokes = await imageStrokes(["strokes/80.png", "strokes/555.png", "strokes/1322.png"]);
strokeText(document.querySelector(".poem"), { strokes });
```

- **One stroke per line, whatever wraps.** The text needs no line breaks
  written in; links and italics across lines are fine. It measures again
  when the element changes size, and a line keeps its stroke while it
  still fits.
- **Picked by length, never repeated nearby.** Each line gets the stroke
  closest to its length that the last `avoid` lines (3) haven't used. A
  repeat only wins when every other stroke is more than about 1.6 times
  off.
- **Drawn as nine-slices.** A stroke's brushy ends keep their shape and only
  the middle stretches, so it fits a line at any font size. With image
  strokes, `cap` (0.12) is how much of each end, as a share of the height,
  is kept.
- **Drawn in as it scrolls into view.** `reveal: "wipe"` (the default)
  wipes each line's stroke in left to right, `"fade"` fades and slides it,
  and `false` shows it as it is. Like the rest, it's off with reduced motion,
  and without scroll timelines the strokes simply show.
- **The text arrives with the ink.** While a reveal runs, the text is only
  seen where the stroke has got to (`clipText`, on by default): the
  element's own text is hidden, though still there to read, select and
  click, and each line shows a copy of it cut to the line and uncovered as
  the ink arrives.
- **Placed by their ink.** Each stroke's ink is measured, and it's set so
  the ink, not the image, lands where it should. By default (`padY:
  "touch"`) the ink fills each line's line-height, so lines' strokes touch
  like strips of tape; set the gap with `line-height`. `padX: "auto"` leaves
  as much room beside the text as above it. Either can be a number of em
  instead. The strokes sit in a layer at the back of the element (which
  becomes `position: relative` unless it's positioned already).
- **On a baseline grid.** If the element has a `--pt-grid` (or you pass
  `grid`, a CSS length or px), it all snaps to it: the room beside the text
  and the indents are whole grid steps, the ink starts and ends on gridlines
  (counted from the element's content edge), and touching strokes meet
  exactly at their line boxes, which on a grid-set page are on gridlines
  already. [`portamento/typography.css`](#a-type-scale-on-a-baseline-grid)
  sets `--pt-grid: 0.25rem`.
- **Staggered, if you like.** `stagger` (em) indents lines a step or two
  now and then, text and stroke together, as Rooster King's poems were set:
  never past the element's edge, and never more than a fifth of its width.
  It moves each line's copy of the text, so it needs `clipText`; the
  element's own text stays where it is, for reading and selecting.

### Printed ink

`ink` makes text look printed, as if pressed into paper: its edges nudged
about by under a pixel or two, and the ink spread unevenly past them. It
keeps the text's own colours (a red link prints red), works on any
background, and with `lines` or a `box` it prints the text and not the
strokes, tape or paper behind it. Selected text is printed too.

```html
<pt-text size="6xl" ink>A printed page</pt-text>
<pt-text size="base" lines="tape" ink="1.5">heavier ink on tape</pt-text>
```

`ink` is on, or a strength (1; `0.5` lighter, `1.5` heavier). It's an SVG
filter, made once per text size and strength. The roughness at the edges
is the paper's, about the same at any size, so body text shows it too;
the ink spreading and the letters shifting grow with the type, so a
headline looks pressed into the page while body text keeps its weight and
stays easy to read. On its own it filters the whole element, so put a background on
a parent, not on the `<pt-text>` (it warns if you don't). `inkFilter(size,
strength)` from `portamento/text` gives the CSS `filter` value, for text of
your own.

It's made to draw the same everywhere, and quickly: the noise is the
filter's own (Safari draws nothing for a filter that uses an image), and
the ink's colour comes from one blur rather than thickening the glyphs.
Scrolling a long printed page stays at the frame rate in Chrome, Safari
and Firefox; where text animates under it (a wipe), Firefox, which runs
these filters on the CPU, works hardest.

## Paper backgrounds

`portamento/paper.css` puts the same papers behind anything, as CSS: a class
a paper, `.pt-paper-white`, `-cream`, `-newsprint`, `-kraft`, `-washi`,
`-watercolor`, `-recycled`, `-black`.

```html
<section class="pt-paper-kraft">…</section>
```

Each is a blank sheet rendered with patina under soft room light, a seamless
tile at real size (a millimetre of paper is a millimetre on screen at 96 CSS
px an inch), drawn at 2x for sharp screens, 24 to 44 KB. It's a background
(the paper's colour, then the tile), so it costs nothing to draw, and
`scripts/paper-tiles.py` renders them again with patina.

## A type scale on a baseline grid

`portamento/typography.css` is a type scale on a 0.25rem baseline grid,
separate from the rest (import it or not). Every line-height and space is a
whole number of grid lines:

- **Font sizes** go up in steps of √φ, each from the one before, rounded to
  the grid (eighths of a rem below the base): 0.625, 0.75, 1, 1.25, 1.5, 2,
  2.5, 3.25, 4.25, 5.5, 7 and 9rem, `--font-size--xs` to `--font-size--8xl`.
- **Line-heights** are the size times a leading that fades from φ at the
  smallest size to 1 (set solid) by 6xl, rounded to the grid: 1, 1.25, 1.5,
  1.75, 2, 2.5, 3, 3.75, 4.5, 5.5, 7 and 9rem, `--font-lh--*`.
- **Spaces** are powers of √φ from 1rem, rounded to the grid (to half rems
  from 4rem up): 0.5rem to 14rem, `--spacing--xs` to `--spacing--10xl`.

`.pt-font-lg` and the rest set a size with its line-height. 1rem grows
gently with the screen, from the reader's own font size (usually 16px) on
phones to 125% of it (20px) on very wide screens, `clamp(100%, 87.5% +
0.25vw, 125%)`, so the whole design scales in proportion and a reader's
bigger font setting makes everything bigger. It leans on the screen width
only a little, so zoom still works. Set html's font-size to change it.
The values are worked out with `round()` and `pow()` where the browser has
them, and given as plain values where it doesn't. It also sets `--pt-grid`,
so strokes on the page snap to the grid.

## How it works

Notes for reading or changing the source; none of this is needed to use it.

- **Everything is registered.** Every option is an `@property` with
  `inherits: false`, so values never leak into nested elements (a section
  inside a section uses its own trigger, not its parent's), defaults live in
  one place, and numbers and lengths interpolate. The exceptions inherit on
  purpose: `--pt-body-width`, `--pt-col-gap` and `--pt-fade-duration`, which
  pinned layers read from their section.
- **Layers place themselves.** A `.pt-layer` has no grid parent: its left
  and right margins are computed from its columns, the body width, the gap
  and the viewport, so any element can sit on the grid. It copies its
  options into inheritable `--_pt-*` properties so its inner wrapper and
  `::before` / `::after` spacers can read them; the spacers' `flex-grow`
  (`y` and `1 - y`) is the alignment. Columns round to whole lines with
  `round()`, guarded by `@supports` for browsers without it. A row is a real
  14-track grid with the same tracks.
- **Animation channels.** `.pt-anim` runs one `animation` list: parallax,
  then transform, filter and opacity (each with a second slot, `none`
  unless an element uses custom in/out ranges), and the extra slot. Each
  channel's name is `none` until an attribute selector on the inline style
  (`[style*="--pt-x-"]`) or the channel's class switches it on, since CSS
  can't test whether a variable is set; holds swap a channel's keyframes
  the same way (`[style*="--pt-x-hold"]`). Custom in/out puts the out in
  the second slot, filling forwards only, so the in shows through before
  it.
- **Parallax** is two formulas blended by a 0/1 "pinned" flag. In flow it
  adds ±100lvh × (speed − 1) across `cover`, on top of the page's own
  movement. Pinned, the offset is −speed × the scroll since the section's
  top reached the top of the viewport, over a fixed `--pt-pin-distance`;
  the range starts one viewport earlier (`cover 0%`), hence a `100dvh` term.
- **Section fades.** Two scroll animations on the section (`pt-enter`,
  `pt-leave`) set `--_pt-enter` and `--_pt-leave` across the trigger lines,
  and `--pt-in-view` is their difference. Timed sections instead set a 0/1
  flag between the lines, which a container style query turns into
  `--pt-in-view`, so the change fires a transition.
- **Widths as numbers.** `tan(atan2(a, b))` is `a / b` as a plain number, so
  lengths can drive numbers: `--pt-stack-below` becomes a 0/1 flag
  (`× 1e5`, clamped) for a style query, width maps become a `calc()`, and
  width keyframes get a viewport-driven `animation-delay` on a paused
  animation.
- **The JS is thin.** `props.js` turns options into the same custom
  properties (and width maps into their `calc()`); the custom elements and
  the Svelte and React components all go through it. The custom elements
  read their attributes once when they connect, then again only when one
  changes. `fallback.js` is the only code that runs while you scroll, and
  only in browsers without scroll timelines.

## Reference

Every option, its default, and the prop name in the wrappers. Layout and
section options apply to the element they're set on and don't inherit,
except where noted.

**Classes:** `.pt-anim`, `.pt-group`, `.pt-section`, `.pt-section--timed`,
`.pt-layer`, `.pt-layer__inner`, `.pt-layer--pinned`, `.pt-layer--overlap`,
`.pt-layer--stretch`, `.pt-layer--bleed`, `.pt-row`, `.pt-row--flow`,
`.pt-fade`, `.pt-blend-<mode>`, `.pt-width-keyframes`, `.pt-progress`,
`.pt-page-progress`; for stylesheet-set animation options,
`.pt-anim--{transform,parallax,filter,opacity}`,
`.pt-anim--{transform,filter,opacity}-hold` and `.pt-anim--in-out`.

**Layers** (`.pt-layer`, `<pt-layer>`, `Layer`)

| CSS | Prop | Default |
| --- | ---- | ------- |
| `--pt-col-start` / `--pt-col-end` | `colStart` / `colEnd` (width map ok) | `1` / `14` |
| `--pt-align-x` / `--pt-align-y` | `alignX` / `alignY` (width map ok) | `0.5` |
| `--pt-translate-x` / `--pt-translate-y` | `translateX` / `translateY` (width map ok) | none |
| `--pt-rotate`, `--pt-scale` | `rotate`, `scale` (width map ok) | none |
| `.pt-layer--bleed`, `--pt-bleed` (0 or 1) | `bleed` (`true`, or a width map) | off |
| `.pt-layer--pinned` | `pinned` | off |
| `.pt-layer--overlap` | `overlap` | off (in flow; `stackBelow` on the group or section turns it off below a width) |
| `.pt-layer--stretch` | `stretch` | off |
| `.pt-anim` and its options (the layer animates itself) | `xStart`, `parallax`, … as on `Anim` | off |
| `--pt-full-width-below` (inherits; set on any ancestor) | `fullWidthBelow` on sections, groups, rows | none |
| `--pt-fade-duration` | `fadeDuration` | the section's (`1s`) |
| `--pt-width-keyframes` (`.pt-width-keyframes` from a stylesheet; not sections or `.pt-anim`) | `widthKeyframes` | none |
| `--pt-width-keyframes-from` / `--pt-width-keyframes-to` | `widthKeyframesFrom` / `widthKeyframesTo` | `375px` / `1536px` |
| `--pt-body-width` (inherits) | n/a | `min(50rem, 100vw)` |
| `--pt-col-gap` (inherits) | n/a | `min(1rem, 3.5vw)` |

**Rows** (`.pt-row`, `<pt-row>`, `Row`)

| CSS | Prop | Default |
| --- | ---- | ------- |
| `--pt-row-gap` | `rowGap` (width map ok) | `2rem` (between stacked or flowing rows) |
| `.pt-row--flow` | `flow` | off (every child in one row on desktop) |
| `--pt-stack-below` | `stackBelow` | `900px` (stacks at 900px and below) |
| children's columns on mobile | width maps | body width, or full bleed if the desktop columns bleed |

**Sections** (`.pt-section`, `<pt-section>`, `Section`)

| CSS | Prop | Default |
| --- | ---- | ------- |
| `.pt-section--timed` | `timed` | off (scroll-linked) |
| `--pt-trigger-inset` | `triggerInset` (two values: top, bottom) | `50dvh` |
| `--pt-trigger-inset-top` / `-bottom` | `triggerInset="top bottom"` | `--pt-trigger-inset` |
| `--pt-fade-distance` | `fadeDistance` | `15dvh` |
| `--pt-fade-duration` | `fadeDuration` | `1s` |
| `--pt-stack-below` (also on groups and rows) | `stackBelow` | never (rows: `900px`) |
| `--pt-full-width-below` (also on groups and rows; inherits) | `fullWidthBelow` | none |
| `.pt-progress` → `--pt-progress` inside (also on groups) | `progress` | off |
| `.pt-page-progress` → `--pt-page-progress` inside (any element) | n/a | off |
| `--pt-in-view` (output, inherits) | n/a | `1` outside any section |
| `--pt-reveal-duration` (inherits; custom elements) | n/a | `0.6s`, the fade-in once defined |

**Animation** (`.pt-anim`, `Anim`, `use:anim`, `anim()`). The offsets,
scale, rotate, skew, opacity and parallax take width maps.

| CSS | Prop | Default |
| --- | ---- | ------- |
| `--pt-x-start` / `--pt-x-end` | `xStart` / `xEnd` | `0px` |
| `--pt-y-start` / `--pt-y-end` | `yStart` / `yEnd` | `0px` |
| `--pt-scale-start` / `--pt-scale-end` | `scaleStart` / `scaleEnd` | `1` |
| `--pt-rotate-start` / `--pt-rotate-end` | `rotateStart` / `rotateEnd` | `0deg` |
| `--pt-skew-start` / `--pt-skew-end` | `skewStart` / `skewEnd` | `0deg` |
| `--pt-filter-start` / `--pt-filter-end` | `filterStart` / `filterEnd` | `none` |
| `--pt-opacity-start` / `--pt-opacity-end` | `opacityStart` / `opacityEnd` | `1` |
| `--pt-{x,y,scale,rotate,skew,filter,opacity}-hold` | e.g. `xHold`, `opacityHold` | none: start → end without a hold |
| `--pt-in-range` / `--pt-out-range` | `inRange` / `outRange` | `entry` / `exit` (setting either: separate in/out animations) |
| `--pt-in-ease` / `--pt-out-ease` | `inEase` / `outEase` | the channel's easing (likewise) |
| `--pt-parallax` | `parallax` | `1` (pinned: `0`) |
| `--pt-pin-distance` | `pinDistance` | `1000lvh` |
| `--pt-section-parallax` (pinned) | `sectionParallax` | none (pinned parallax is an exact speed) |
| `--pt-range` | `range` | `cover` |
| `--pt-ease` | `ease` | `linear` |
| `--pt-timeline` | `timeline` | `view()` (pinned: `--pt-group`) |
| `--pt-composition` | `composition` | `replace` |
| `--pt-{transform,filter,opacity}-{range,ease,timeline}` | e.g. `filterEase` | the shared value |
| `--pt-{transform,filter,parallax}-composition` | e.g. `transformComposition` | the shared value |
| `--pt-parallax-range`, `--pt-parallax-timeline` | `parallaxRange`, `parallaxTimeline` | `cover` (pinned: a fixed distance) / shared timeline |
| `--pt-extra` | `extra` | `none` |
| `--pt-extra-range` / `-timeline` / `-composition` | `extraRange` / … | shared / shared / `replace` |

**Shortcuts** (layers, sections, groups, rows; `blend` also on animation)

| CSS | Prop / attribute | Default |
| --- | ---------------- | ------- |
| `min-height` | `minHeight` / `min-height` (width map ok) | n/a |
| `height` | `height` (width map ok) | n/a |
| `mix-blend-mode` (`.pt-blend-<mode>`) | `blend` | n/a |
| `.pt-fade` | `fade` | off |

## Status

`0.1.0`, pulled out of
[Rooster King](https://roosterking.drewschorno.com) and the sites built on
the same components.

## Licence

[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
(see `LICENSE`). It's free for personal projects, study, hobby work, and for
charities, schools and public institutions. Commercial use, including client
work, needs a licence: message [@dschorno](https://twitter.com/dschorno) on
Twitter. That covers the library and the stroke,
paper and grain images in `packs/`.
