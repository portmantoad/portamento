# Portamento 0.2.0 — Complete Component & Option Reference

Complete reference for every Portamento component, option, CSS custom property, syntax form, and utility function.

---

## Table of Contents

1. [Syntax & Naming Conventions](#1-syntax--naming-conventions)
2. [Shared Syntax: Columns, Responsive & Fluid Stops](#2-shared-syntax-columns-responsive--fluid-stops)
3. [Global CSS Variables & Utility Classes](#3-global-css-variables--utility-classes)
4. [`<pt-frame>` / `Frame` / `.pt-frame`](#4-pt-frame--frame--pt-frame)
5. [`<pt-layer>` / `Layer` / `.pt-layer`](#5-pt-layer--layer--pt-layer)
6. [`<pt-row>` / `Row` / `.pt-row`](#6-pt-row--row--pt-row)
7. [`<pt-anim>` / `Anim` / `.pt-anim` / `anim()`](#7-pt-anim--anim--pt-anim--anim)
8. [`<pt-filmstrip>` / `Filmstrip` / `filmstrip()`](#8-pt-filmstrip--filmstrip--filmstrip)
9. [`<pt-text>` / `Text` / `text()`](#9-pt-text--text--text)
10. [`<pt-surface>` / `Surface` / `surface()`](#10-pt-surface--surface--surface)
11. [JavaScript Helpers & Package Entry Points](#11-javascript-helpers--package-entry-points)

---

## 1. Syntax & Naming Conventions

Every Portamento component is available in four equivalent forms:

| HTML Custom Element | React (`portamento/react`) | Svelte (`portamento/svelte`) | Plain CSS Class (`portamento`) |
| --- | --- | --- | --- |
| `<pt-frame>` | `<Frame>` | `<Frame>` | `.pt-frame` |
| `<pt-layer>` | `<Layer>` | `<Layer>` | `.pt-layer` (with `.pt-layer__inner`) |
| `<pt-row>` | `<Row>` | `<Row>` | `.pt-row` |
| `<pt-anim>` | `<Anim>` / `anim()` | `<Anim>` | `.pt-anim` |
| `<pt-filmstrip>` | `<Filmstrip>` | `<Filmstrip>` | `.pt-filmstrip` + `filmstrip()` |
| `<pt-text>` | `<Text>` (`portamento/react/text`) | `<Text>` (`portamento/svelte/text`) | `text()` (`portamento/text`) |
| `<pt-surface>` | `<Surface>` (`portamento/react/text`) | `<Surface>` (`portamento/svelte/text`) | `surface()` (`portamento/text`) |

### Prop / Attribute / CSS Variable Mapping

- **React & Svelte:** `camelCase` props (e.g. `colStart`, `xFrom`, `stackBelow`). Both also accept `as` (element tag), `className`/`class`, `style`, and standard HTML attributes.
- **HTML Custom Elements:** `kebab-case` attributes (e.g. `col-start`, `x-from`, `stack-below`). Boolean flags are written bare (`pinned`, `fade`, `triggered`, `clip`, `wrap`, `scrub`).
- **Plain CSS:** Custom properties prefixed with `--pt-` (e.g. `--pt-col-start`, `--pt-x-from`, `--pt-stack-below`), except three **direct CSS style shortcuts**:
  - `minHeight` / `min-height` → `min-height`
  - `height` → `height`
  - `blend` → `mix-blend-mode`

---

## 2. Shared Syntax: Columns, Responsive & Fluid Stops

### Column Track Model & `cols` Shorthand

Portamento's grid has **14 tracks**:
- `0` (`left`) = left outer gutter (collapses to `0` at or below `--pt-body-width`)
- `1..12` (`body`) = 12 centered body columns inside `--pt-body-width`
- `13` (`right`) = right outer gutter

The `cols` shorthand expands into `colStart` + `colEnd` (without overriding explicit `colStart`/`colEnd`):

| `cols` value | Expands to (`colStart` .. `colEnd`) | Meaning |
| --- | --- | --- |
| `"1..6"` | `1` .. `6` | Columns 1 through 6 (inclusive) |
| `"5"` | `5` .. `5` | Single column 5 |
| `"body"` | `1` .. `12` | Full 12-column body width |
| `"full"` | `0` .. `13` | Full viewport bleed, edge to edge |
| `"left..8"` | `0` .. `8` | Bleeds to left viewport edge, ends at column 8 |
| `"5..right"` | `5` .. `13` | Starts at column 5, bleeds to right viewport edge |

### Built-In & Custom Width Presets

| Preset | Pixels |
| --- | --- |
| `xs` | `375px` |
| `sm` | `640px` |
| `md` | `768px` |
| `lg` | `1024px` |
| `xl` | `1280px` |
| `2xl` | `1536px` |

Define custom named widths in HTML or JS:

```html
<html data-pt-widths="phone:720 tablet:960 wide:1600">
```

```js
import { defineWidths } from "portamento/react"; // or portamento/svelte or portamento/elements
defineWidths({ phone: 720, tablet: 960, wide: 1600 });
```

### Responsive & Fluid Stop Syntax

Options marked **Fluid** below accept a single value, a **smooth fluid ramp** between viewport widths (compiled to pure CSS `calc(tan(atan2(...)))`), or **hard `@width` steps**:

| Pattern | HTML / String Syntax | React / Svelte Object Syntax | Behavior |
| --- | --- | --- | --- |
| Smooth ramp | `"xs:-8vw xl:-24vw"` or `"-8vw xl:-24vw"` | `{ xs: "-8vw", xl: "-24vw" }` or `{ base: "-8vw", xl: "-24vw" }` | Interpolates linearly from `375px` (`xs`) to `1280px`, clamped outside |
| Multi-stop ramp | `"xs:1 md:2 xl:4"` | `{ xs: 1, md: 2, xl: 4 }` | Piecewise linear across stops |
| Bare pixel widths | `"400:1rem 1200:4rem"` | `{ 400: "1rem", 1200: "4rem" }` | Any numeric px width works |
| Hard step (`@width`) | `"1..12 @phone:3..10"` | `{ base: "1..12", "@phone": "3..10" }` | Uses `1..12` below `phone`, jumps to `3..10` at/above `phone` |
| Hard step tuple | — | `{ phone: ["1..12", "3..10"] }` | Same hard step at `phone` |
| Combined ramp + step | `"xs:1..12 md:2..11 @xl:3..10"` | `{ xs: "1..12", md: "2..11", "@xl": "3..10" }` | Smoothly ramps then snaps at `@xl` |

> **Smooth vs. snapped columns:** Fluid stops on `cols`, `colStart`, and `colEnd` slide smoothly between column tracks by default. Add `snap` on `<pt-layer>` (`.pt-layer--snap`) to snap interpolated values to integer grid lines via CSS `round()`.

**All responsive/fluid-capable options:**
`cols`, `colStart`, `colEnd`, `alignX`, `alignY`, `translateX`, `translateY`, `rotate`, `scale`, `hang`, `minHeight`, `height`, `rowGap`, `xFrom`, `xHold`, `xTo`, `yFrom`, `yHold`, `yTo`, `scaleFrom`, `scaleHold`, `scaleTo`, `rotateFrom`, `rotateHold`, `rotateTo`, `skewFrom`, `skewHold`, `skewTo`, `opacityFrom`, `opacityHold`, `opacityTo`, `parallax`, `drift`.

---

## 3. Global CSS Variables & Utility Classes

### Layout & Grid Globals (`:root`)

| CSS Variable | Default | Description |
| --- | --- | --- |
| `--pt-body-width` | `min(50rem, 100vw)` | Max width of the centered 12-column body (`cols="body"`) |
| `--pt-col-gap` | `min(1rem, 3.5vw)` | Horizontal gutter between the 12 body columns |
| `--pt-grid` | `0.25rem` | Baseline grid unit used by `typography.css`, `<pt-text>`, and `<pt-surface>` |

### Page Scroll Progress

| Class | Exposed Variable | Description |
| --- | --- | --- |
| `.pt-page-progress` | `--pt-page-progress` (`0` → `1`) | Animates from `0` at top of page to `1` at bottom on `scroll(root)` |

### Paper Background Classes (`portamento/paper.css`)

`.pt-paper-white`, `.pt-paper-cream`, `.pt-paper-newsprint`, `.pt-paper-kraft`, `.pt-paper-washi`, `.pt-paper-watercolor`, `.pt-paper-recycled`, `.pt-paper-black`.

### Type & Spacing Scale (`portamento/typography.css`)

- **Type sizes (`size`):** `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`, `6xl`, `7xl`, `8xl`
- **Spacing steps (`pad`):** `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`, `6xl`, `7xl`, `8xl`, `9xl`, `10xl`

---

## 4. `<pt-frame>` / `Frame` / `.pt-frame`

The unified section/scene container. Every `<pt-frame>` owns `--pt-frame`. Add **`scene`** (scroll-scrubbed) or **`triggered`** (CSS transition at trigger lines) to turn the frame into a scene: it owns `--pt-scene` (so plain nested `<pt-frame>` wrappers never shadow it) and drives `--pt-in-view` fading for `pinned` and `fade` children.

### Options & Flags

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `scene` | `scene` | `.pt-frame--scene` | `boolean` | `false` | Turns this frame into a scene: owns `--pt-scene` and enables scroll-scrubbed `--pt-in-view` (`0` → `1` → `0`) fade across `enterAt`/`exitAt` |
| `triggered` | `triggered` | `.pt-frame--triggered` | `boolean` | `false` | Triggered scene: owns `--pt-scene`, switches `--pt-in-view` at `enterAt`/`exitAt`, and transitions over `fadeDuration` |
| `clip` | `clip` | `.pt-frame--clip` | `boolean` | `false` | Clips all descendants — including `pinned` layers — to the frame's box (`clip-path: inset(0)`) |
| `progress` | `progress` | `.pt-progress` | `boolean` | `false` | Exposes live `--pt-progress` (`0` → `1`) across the frame's `cover` range |
| `enterAt` | `enter-at` | `--pt-enter-at` | `string` | `50dvh` | Distance up from viewport bottom where frame top enters view (with `fade`/`triggered`) |
| `exitAt` | `exit-at` | `--pt-exit-at` | `string` | `50dvh` | Distance down from viewport top where frame bottom exits view (with `fade`/`triggered`) |
| `fadeDistance` | `fade-distance` | `--pt-fade-distance` | `string` | `40dvh` | Scroll distance for scroll-scrubbed fade at each edge (with `fade`) |
| `fadeDuration` | `fade-duration` | `--pt-fade-duration` | `string` | `1s` | CSS transition duration for `triggered` fades (inherits to children) |
| `stackBelow` | `stack-below` | `--pt-stack-below` | `Breakpoint` | — | Viewport width at/below which direct `overlap` layers drop into normal flow |
| `fullWidthBelow` | `full-width-below` | `--pt-full-width-below` | `Breakpoint` | — | Viewport width at/below which child layers span `0..13` (unless they use fluid column stops). Inherits |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |

### Examples

```html
<!-- Plain layout band -->
<pt-frame>
  <pt-layer cols="body">…</pt-layer>
</pt-frame>

<!-- Triggered scene with clipped pinned backdrop -->
<pt-frame clip triggered enter-at="25dvh" exit-at="25dvh" fade-duration="0.8s" min-height="220lvh">
  <pt-layer pinned><pt-anim drift="1.15"><img src="bg.jpg" alt="" /></pt-anim></pt-layer>
  <pt-layer cols="2..7">…</pt-layer>
</pt-frame>
```

---

## 5. `<pt-layer>` / `Layer` / `.pt-layer`

The core positioning primitive. Places content on the 14-track grid, aligns it, optionally pins or overlaps it, and **also accepts every `<pt-anim>` animation option** directly (animating itself).

### Layout Options & Flags

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `cols` *(Fluid)* | `cols` | `--pt-col-start` + `--pt-col-end` | `ColsShorthand` | `0..13` | Shorthand column span (`"1..6"`, `"body"`, `"full"`, `"left..8"`, `"5..right"`, responsive) |
| `colStart` *(Fluid)* | `col-start` | `--pt-col-start` | `Responsive<number>` | `0` | Inclusive starting track (`0`–`13`) |
| `colEnd` *(Fluid)* | `col-end` | `--pt-col-end` | `Responsive<number>` | `13` | Inclusive ending track (`0`–`13`) |
| `alignX` *(Fluid)* | `align-x` | `--pt-align-x` | `Responsive<number>` | `0.5` | Horizontal alignment inside span: `0` = left, `0.5` = center, `1` = right |
| `alignY` *(Fluid)* | `align-y` | `--pt-align-y` | `Responsive<number>` | `0.5` | Vertical alignment inside layer: `0` = top, `0.5` = middle, `1` = bottom |
| `translateX` *(Fluid)* | `translate-x` | `--pt-translate-x` | `Responsive<string>` | `0px` | Static horizontal offset |
| `translateY` *(Fluid)* | `translate-y` | `--pt-translate-y` | `Responsive<string>` | `0px` | Static vertical offset |
| `rotate` *(Fluid)* | `rotate` | `--pt-rotate` | `Responsive<string>` | `0deg` | Static rotation (e.g. `"-2deg"`) |
| `scale` *(Fluid)* | `scale` | `--pt-scale` | `Responsive<CssValue>` | `1` | Static scale (e.g. `0.95`) |
| `pinned` | `pinned` | `.pt-layer--pinned` | `boolean` | `false` | Pins layer fixed to viewport while enclosing `<pt-frame>` is in view (inherits `--pt-frame` timeline and fades with `--pt-in-view`) |
| `overlap` | `overlap` | `.pt-layer--overlap` | `boolean` | `false` | Overlays nearest `<pt-frame>` without taking flow space (drops into flow below `stack-below`) |
| `stretch` | `stretch` | `.pt-layer--stretch` | `boolean` | `false` | Stretches `.pt-layer__inner` to full height of the layer |
| `hang` *(Fluid)* | `hang` | `.pt-layer--hang` / `--pt-hang` | `boolean \| Responsive<0\|1>` | `false` | Lets oversized content keep its intrinsic width and bleed past its column edges without horizontal scrollbars |
| `fade` | `fade` | `.pt-fade` | `boolean` | `false` | Multiplies opacity by enclosing `<pt-frame scene>` / `<pt-frame triggered>`'s `--pt-in-view` |
| `fadeDuration` | `fade-duration` | `--pt-fade-duration` | `string` | frame's (`1s`) | Override triggered fade duration for this layer |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |
| *(all Anim options)* | *(all Anim attrs)* | *(all Anim vars)* | `AnimOptions` | — | `<pt-layer>` supports every `<pt-anim>` option directly |

> **Slow & negative in-flow parallax:** Setting `parallax` to `0 < s <= 0.5` or `s < 0` on a non-pinned `<pt-layer>` automatically engages viewport-fixed slot mode (`data-pt-slow-parallax`), keeping its flow space while gliding smoothly without fighting native scroll.
>
> **Oversized pinned `drift` centering:** A `pinned` layer with `drift` automatically centers children taller than `100lvh` around `align-y` so top/bottom bleed stays balanced.

---

## 6. `<pt-row>` / `Row` / `.pt-row`

Places direct child `<pt-layer>` elements on the 14-track grid — locked to a single row by default (so overlapping column spans overlay cleanly), or wrapping onto multiple rows like a gallery grid with `wrap`. Stacks vertically at or below `stackBelow`.

### Options & Flags

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `wrap` | `wrap` | `.pt-row--wrap` | `boolean` | `false` | Lets children flow onto multiple rows (`grid-row: auto`) spaced by `rowGap` |
| `cols` *(Fluid)* | `cols` | `--pt-col-start` / `--pt-col-end` | `Responsive<string>` | — | Column span when nested inside another `<pt-row>` as a CSS `subgrid` (e.g. `"1..6"`) |
| `colStart` *(Fluid)* | `col-start` | `--pt-col-start` | `Responsive<Column>` | `0` | Starting column line when nested inside another `<pt-row>` |
| `colEnd` *(Fluid)* | `col-end` | `--pt-col-end` | `Responsive<Column>` | `13` | Ending column line when nested inside another `<pt-row>` |
| `stackBelow` | `stack-below` | `--pt-stack-below` | `Breakpoint` | `900px` | Width at/below which children stack vertically (`"phone"`, `"720px"`, `720`, etc.) |
| `rowGap` *(Fluid)* | `row-gap` | `--pt-row-gap` | `Responsive<string>` | `2rem` | Vertical gap between children when stacked (or between rows with `wrap`) |
| `fullWidthBelow` | `full-width-below` | `--pt-full-width-below` | `Breakpoint` | — | Width at/below which child layers span `0..13`. Inherits |
| `fade` | `fade` | `.pt-fade` | `boolean` | `false` | Fades with enclosing frame's `--pt-in-view` |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |

```html
<!-- Single-row split -->
<pt-row stack-below="phone" row-gap="2rem">
  <pt-layer cols="1..6">Left</pt-layer>
  <pt-layer cols="7..12">Right</pt-layer>
</pt-row>

<!-- Multi-row wrapping gallery -->
<pt-row wrap stack-below="phone" row-gap="1.75rem">
  <pt-layer cols="1..4">Card 1</pt-layer>
  <pt-layer cols="5..8">Card 2</pt-layer>
  <pt-layer cols="9..12">Card 3</pt-layer>
</pt-row>

<!-- Nested subgrid: children still use real page column numbers (1..6, 7..12)
     and each nested row stacks as a cohesive group on mobile -->
<pt-row stack-below="phone" row-gap="2.5rem">
  <pt-row cols="1..6" wrap stack-below="phone" row-gap="2rem">
    <pt-layer cols="1..5">Staggered left</pt-layer>
    <pt-layer cols="2..6">Staggered right</pt-layer>
  </pt-row>
  <pt-row cols="7..12" wrap stack-below="phone" row-gap="2rem">
    <pt-layer cols="7..12">Right column card 1</pt-layer>
    <pt-layer cols="7..12">Right column card 2</pt-layer>
  </pt-row>
</pt-row>
```

---

## 7. `<pt-anim>` / `Anim` / `.pt-anim` / `anim()`

CSS scroll-driven animation wrapper (`animation-timeline: view()` by default, or `--pt-frame` inside a `pinned` layer). Zero scroll listeners; channels compose independently on the compositor. Nest `<pt-anim>` elements whenever you need different ranges or timelines on the same element.

### Transform, Filter & Opacity Channels

Every channel supports **two-stage** (`from` → `to`) or **three-stage** (`from` → `hold` → `to`, entering then holding then exiting).

| Channel | React / Svelte Props | HTML Attributes | CSS Variables | Default | Fluid? |
| --- | --- | --- | --- | --- | --- |
| Translate X | `xFrom`, `xHold`, `xTo` | `x-from`, `x-hold`, `x-to` | `--pt-x-from`, `--pt-x-hold`, `--pt-x-to` | `0px` | Yes |
| Translate Y | `yFrom`, `yHold`, `yTo` | `y-from`, `y-hold`, `y-to` | `--pt-y-from`, `--pt-y-hold`, `--pt-y-to` | `0px` | Yes |
| Scale | `scaleFrom`, `scaleHold`, `scaleTo` | `scale-from`, `scale-hold`, `scale-to` | `--pt-scale-from`, `--pt-scale-hold`, `--pt-scale-to` | `1` | Yes |
| Scale X | `scaleXFrom`, `scaleXHold`, `scaleXTo` | `scale-x-from`, `scale-x-hold`, `scale-x-to` | `--pt-scale-x-from`, `--pt-scale-x-hold`, `--pt-scale-x-to` | `1` | Yes |
| Scale Y | `scaleYFrom`, `scaleYHold`, `scaleYTo` | `scale-y-from`, `scale-y-hold`, `scale-y-to` | `--pt-scale-y-from`, `--pt-scale-y-hold`, `--pt-scale-y-to` | `1` | Yes |
| Rotate | `rotateFrom`, `rotateHold`, `rotateTo` | `rotate-from`, `rotate-hold`, `rotate-to` | `--pt-rotate-from`, `--pt-rotate-hold`, `--pt-rotate-to` | `0deg` | Yes |
| Skew | `skewFrom`, `skewHold`, `skewTo` | `skew-from`, `skew-hold`, `skew-to` | `--pt-skew-from`, `--pt-skew-hold`, `--pt-skew-to` | `0deg` | Yes |
| Filter | `filterFrom`, `filterHold`, `filterTo` | `filter-from`, `filter-hold`, `filter-to` | `--pt-filter-from`, `--pt-filter-hold`, `--pt-filter-to` | `none` | No |
| Opacity *(multiplicative)* | `opacityFrom`, `opacityHold`, `opacityTo` | `opacity-from`, `opacity-hold`, `opacity-to` | `--pt-opacity-from`, `--pt-opacity-hold`, `--pt-opacity-to` | `1` | Yes |

### Parallax, Drift & Timing

| React / Svelte Prop | HTML Attribute | CSS Variable | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `parallax` *(Fluid)* | `parallax` | `--pt-parallax` | `Responsive<CssValue>` | `1` (in flow) / `0` (pinned) | Apparent scroll speed (`1` = normal, `1.2` = faster, `0.8` = slower; `0 < s <= 0.5` or `s < 0` on `<pt-layer>` uses auto-slot fixed mode) |
| `drift` *(Fluid)* | `drift` | `--pt-drift` | `Responsive<CssValue>` | — | On a `pinned` element: bounded ±viewport drift across the frame's lifespan (e.g. `1.15` drifts `±15lvh`) |
| `parallaxHorizon` | `parallax-horizon` | `--pt-parallax-horizon` | `string` | `1000lvh` | Scroll horizon over which pinned `parallax` maintains constant velocity |
| `range` | `range` | `--pt-range` | `string` | `cover` | Animation range (e.g. `"entry"`, `"exit-crossing"`, `"contain 0% cover 50%"`) |
| `ease` | `ease` | `--pt-ease` | `string` | `linear` | Easing function |
| `timeline` | `timeline` | `--pt-timeline` | `string` | `view()` (pinned: `--pt-scene`) | Scroll/view timeline name (`"--pt-scene"`, `"--pt-frame"`, `"scroll()"`) |
| `composition` | `composition` | `--pt-composition` | `"replace" \| "add" \| "accumulate"` | `"replace"` | How animated transforms/filters compose with existing styles |
| `enterRange` / `exitRange` | `enter-range` / `exit-range` | `--pt-enter-range` / `--pt-exit-range` | `string` | `cover 0% cover 25%` / `cover 75% cover 100%` | Custom enter and exit ranges when using `*-hold` |
| `enterEase` / `exitEase` | `enter-ease` / `exit-ease` | `--pt-enter-ease` / `--pt-exit-ease` | `string` | `ease` | Custom enter and exit easings when using `*-hold` |
| `keyframes` | `keyframes` | `--pt-keyframes` | `string` | `none` | Custom CSS animation shorthand using your own `@keyframes` |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |
| `fade` | `fade` | `.pt-fade` | `boolean` | `false` | Fades with enclosing frame's `--pt-in-view` |

### Plain CSS Channel Activation (`data-pt-channels`)

When using plain `.pt-anim` with CSS classes, Portamento auto-detects inline `style="--pt-..."` properties, or you can declare channels explicitly via `data-pt-channels`:
`transform`, `parallax`, `filter`, `opacity`, `transform-hold`, `filter-hold`, `opacity-hold`, `enter-exit`.

---

## 8. `<pt-filmstrip>` / `Filmstrip` / `filmstrip()`

Plays a sprite sheet (vertical strip or 2D grid) on a clock (`fps`), shuffled via an Eulerian circuit (`shuffle`), or scrubbed by scroll (`scrub`). Automatically pauses via `IntersectionObserver` when off-screen, and shows frame `still` under `prefers-reduced-motion: reduce`.

### Options

| React / Svelte Prop | HTML Attribute | CSS Variable | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `src` | `--pt-src` | `string` | — | URL of the sprite image |
| `frames` | `frames` | `--pt-frames` | `number \| string` | `1` | Total frame count |
| `columns` | `columns` | `--pt-columns` | `number \| string` | `1` | Columns in a 2D sprite grid (`1` = vertical strip; rows = `ceil(frames / columns)`) |
| `fps` | `fps` | `--pt-fps` | `number \| string` | `10` | Playback rate in frames per second (clock mode) |
| `ratio` | `ratio` | `--pt-ratio` | `number \| string` | auto from image | Single frame aspect ratio (`width / height`) |
| `fit` | `fit` | `.pt-filmstrip--cover` | `"contain" \| "cover"` | `"contain"` | `"cover"` fills its box, cropped around `focusX`/`focusY` |
| `focusX` | `focus-x` | `--pt-focus-x` | `number \| string` | `0.5` | Horizontal focal point (`0`–`1`) when `fit="cover"` |
| `focusY` | `focus-y` | `--pt-focus-y` | `number \| string` | `0.5` | Vertical focal point (`0`–`1`) when `fit="cover"` |
| `scrub` | `scrub` | `.pt-filmstrip--scrub` | `boolean` | `false` | Scrubs frames with scroll instead of clock |
| `loops` | `loops` | `--pt-loops` | `number \| string` | `1` | Number of full loops played across `scrubRange` |
| `scrubRange` | `scrub-range` | `--pt-scrub-range` | `string` | `cover` | Animation range when `scrub` is enabled |
| `scrubTimeline` | `scrub-timeline` | `--pt-scrub-timeline` | `string` | `view()` (pinned: `--pt-frame`) | Timeline when `scrub` is enabled |
| `shuffle` | `shuffle` | — | `boolean \| number \| string` | `false` | Plays a seeded Eulerian circuit across every frame pair (non-repeating flicker; pass a number for a distinct seed) |
| `jitter` | `jitter` | — | `boolean \| number \| string` | `false` | Flipbook-style per-step frame misalignment (subtle x/y nudge + micro-rotation on a prime 17-step cycle). `true` = strength `1`, or pass a number (`0.5`, `2`, etc.) |
| `still` | `still` | `--pt-still` | `number \| string` | `0` | 0-based frame index displayed when `prefers-reduced-motion: reduce` is active |

---

## 9. `<pt-text>` / `Text` / `text()`

Typography scale, per-line hand-drawn/tape/paper strokes (measured per wrapped line, nine-sliced, never repeated on adjacent lines), scroll-driven reveals, and printed-ink filtering.

Import via `portamento/text`, `portamento/react/text`, or `portamento/svelte/text`.

| React / Svelte Prop | HTML Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `size` | `size` | `TypeSize` (`"xs"`–`"8xl"`) | — | Font size & line-height from the type scale |
| `leading` | `leading` | `number \| string` | `2` (with `strokes`), else `0` | Extra baseline grid lines added to line-height |
| `strokes` | `strokes` | `"marker" \| "watercolor" \| "pen" \| "tape" \| "paper" \| "paper:<stock>" \| "pack:<url>" \| "images" \| boolean` | — | Per-line stroke background (`true`/bare defaults to `"marker"`, or `"images"` if `images` is set) |
| `edge` | `edge` | `"torn" \| "cut"` | `"torn"` | Edge style when `strokes` is `"paper"` / `"paper:<stock>"` |
| `images` | `images` | `string \| string[]` | — | Custom stroke image URLs when `strokes="images"` |
| `color` | `color` | `string` | — | Recolors strokes, tape, or paper while preserving texture |
| `seed` | `seed` | `number` | `1` | Deterministic seed for procedural `tape` and `paper` strips |
| `ink` | `ink` | `boolean \| number \| "" \| "none"` | `false` | Printed-ink SVG edge filter (`true` = strength `1`, number = custom strength, `"none"` disables) |
| `reveal` | `reveal` | `"wipe" \| "fade" \| "none" \| false` | `"wipe"` | Scroll-driven reveal animation for line strokes |
| `stagger` | `stagger` | `number` | `0` | Intermittent per-line indentation in `em` |
| `grid` | `grid` | `string \| number` | `--pt-grid` | Baseline grid unit |
| `overhangX` | `overhang-x` | `number \| "auto"` | `"auto"` | Horizontal stroke overhang past text edges in `em` |
| `overhangY` | `overhang-y` | `number \| "touch"` | `"touch"` | Vertical stroke overhang (`"touch"` meets neighboring lines, or room above/below in `em`) |
| `clipText` | `clip-text` | `boolean` | `true` | Uncovers text in sync with the stroke reveal |
| `avoid` | `avoid` | `number` | `3` | Minimum line distance before reusing the same stroke variant |

**Built-in packs & paper stocks:**
- Hand-drawn packs: `"marker"`, `"watercolor"`, `"pen"`
- Tape: `"tape"`
- Paper stocks: `"white"`, `"cream"`, `"newsprint"`, `"kraft"`, `"washi"`, `"watercolor"`, `"recycled"`, `"black"`

---

## 10. `<pt-surface>` / `Surface` / `surface()`

Tactile block surface behind an entire passage or card — torn or scissor-cut patina paper sheets, layered masking tape, or custom nine-slice images, dynamically cropped across four corners as the container resizes.

| React / Svelte Prop | HTML Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `kind` | `"paper" \| "paper:<stock>" \| "tape" \| "images" \| boolean` | `"paper"` (`paper:white`) | Surface material behind the block |
| `edge` | `edge` | `"torn" \| "cut"` | `"torn"` | Paper edge treatment (`"torn"` fibrous or `"cut"` off-square scissor trim) |
| `pad` | `pad` | `SpaceStep \| "none" \| number` | `"base"` | Internal padding (`"xs"`–`"10xl"`, `"none"`, or `em` number) |
| `size` | `size` | `TypeSize` (`"xs"`–`"8xl"`) | — | Optional type scale size |
| `leading` | `leading` | `number \| string` | `0` | Extra baseline grid lines added to line-height |
| `images` | `images` | `string \| string[]` | — | Custom surface image URLs when `kind="images"` |
| `color` | `color` | `string` | — | Recolors tape or paper while preserving texture |
| `seed` | `seed` | `number` | `1` | Deterministic seed for procedural tape/paper generation |
| `ink` | `ink` | `boolean \| number \| "" \| "none"` | `false` | Printed-ink SVG filter on text inside the surface |
| `reveal` | `reveal` | `"wipe" \| "fade" \| "none" \| false` | `"wipe"` | Scroll-driven reveal animation |
| `grid` | `grid` | `string \| number` | `--pt-grid` | Baseline grid unit |
| `clipText` | `clip-text` | `boolean` | `true` | Uncovers content in sync with the surface reveal |

---

## 11. JavaScript Helpers & Package Entry Points

### Runtime Helpers

| Function | Entry Point | Signature | Description |
| --- | --- | --- | --- |
| `initFallback` | `portamento/fallback` | `(opts?: { root?, rootMargin? }) => () => void` | Polyfills scroll timelines, style queries, and `tan()`/`atan2()` on older browsers, and re-attaches animations to named view timelines Safari drops while loading; returns cleanup fn |
| `keepPlaceOnResize` | `portamento/anchor` | `(opts?: { root? }) => () => void` | Keeps the element in the middle of the screen anchored when viewport width changes; returns cleanup fn |
| `showMarkers` | `portamento/markers` | `(opts?: { root? }) => () => void` | Draws live trigger lines, fade bands, and `--pt-in-view` badges on fading/triggered frames (`<html data-pt-markers>` or `?pt-markers`); returns cleanup fn |
| `defineWidths` | `portamento/elements`, `/react`, `/svelte` | `(widths: Record<string, number>) => void` | Registers named viewport widths usable in fluid stops, `stackBelow`, and `fullWidthBelow` |
| `setPackBase` | `portamento/text`, `/react/text`, `/svelte/text` | `(url: string) => void` | Sets base URL (ending in `/`) where `packs/` are served if hosted separately |
| `filmstrip` | `portamento/elements`, `/react`, `/svelte` | `(node, opts) => { update, destroy }` | Imperative filmstrip controller |
| `text` / `surface` | `portamento/text` | `(node, opts) => { update, destroy }` | Imperative text stroke / surface controllers |
| `packStrokes` / `imageStrokes` | `portamento/strokes` | `(urlOrList, opts?) => Promise<Stroke[]>` | Low-level stroke loaders |
| `inkFilter` | `portamento/text` | `(fontSize: number, strength?: number) => string` | Generates SVG printed-ink filter URL for a given font size |

### Package Exports (`package.json`)

`portamento` (core CSS), `portamento/layout.css`, `portamento/scene.css`, `portamento/anim.css`, `portamento/filmstrip.css`, `portamento/typography.css`, `portamento/paper.css`, `portamento/bundle.css`, `portamento/elements`, `portamento/text`, `portamento/react`, `portamento/react/text`, `portamento/svelte`, `portamento/svelte/text`, `portamento/standalone`, `portamento/fallback`, `portamento/anchor`, `portamento/markers`, `portamento/strokes`.
