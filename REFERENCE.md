# Portamento 0.2.0 — Complete Component & Option Reference

Complete reference for every Portamento component, option, CSS custom property, syntax form, and utility function.

---

## Table of Contents

1. [Syntax & Naming Conventions](#1-syntax--naming-conventions)
2. [Shared Syntax: Columns, Responsive & Fluid Stops](#2-shared-syntax-columns-responsive--fluid-stops)
3. [Global CSS Variables & Utility Classes](#3-global-css-variables--utility-classes)
4. [`<pt-scene>` / `Scene` / `.pt-scene`](#4-pt-scene--scene--pt-scene)
5. [`<pt-frame>` / `Frame` / `.pt-frame`](#5-pt-frame--frame--pt-frame)
6. [`<pt-layer>` / `Layer` / `.pt-layer`](#6-pt-layer--layer--pt-layer)
7. [`<pt-row>` / `Row` / `.pt-row`](#7-pt-row--row--pt-row)
8. [`<pt-grid>` / `Grid` / `.pt-grid`](#8-pt-grid--grid--pt-grid)
9. [`<pt-anim>` / `Anim` / `.pt-anim` / `anim()`](#9-pt-anim--anim--pt-anim--anim)
10. [`<pt-filmstrip>` / `Filmstrip` / `filmstrip()`](#10-pt-filmstrip--filmstrip--filmstrip)
11. [`<pt-text>` / `Text` / `text()`](#11-pt-text--text--text)
12. [`<pt-surface>` / `Surface` / `surface()`](#12-pt-surface--surface--surface)
13. [JavaScript Helpers & Package Entry Points](#13-javascript-helpers--package-entry-points)

---

## 1. Syntax & Naming Conventions

Every core Portamento component is available in four equivalent forms:

| HTML Custom Element | React (`portamento/react`) | Svelte (`portamento/svelte`) | Plain CSS Class (`portamento`) |
| --- | --- | --- | --- |
| `<pt-scene>` | `<Scene>` | `<Scene>` | `.pt-scene` |
| `<pt-frame>` | `<Frame>` | `<Frame>` | `.pt-frame` |
| `<pt-layer>` | `<Layer>` | `<Layer>` | `.pt-layer` (with `.pt-layer__inner`) |
| `<pt-row>` | `<Row>` | `<Row>` | `.pt-row` |
| `<pt-grid>` | `<Grid>` | `<Grid>` | `.pt-grid` |
| `<pt-anim>` | `<Anim>` / `anim()` | `<Anim>` | `.pt-anim` |
| `<pt-filmstrip>` | `<Filmstrip>` | `<Filmstrip>` | `.pt-filmstrip` + `filmstrip()` |
| `<pt-text>` | `<Text>` (`portamento/react/text`) | `<Text>` (`portamento/svelte/text`) | `text()` (`portamento/text`) |
| `<pt-surface>` | `<Surface>` (`portamento/react/text`) | `<Surface>` (`portamento/svelte/text`) | `surface()` (`portamento/text`) |

### Prop / Attribute / CSS Variable Mapping

- **React & Svelte:** `camelCase` props (e.g. `colStart`, `xFrom`, `stackBelow`, `sceneFade`). Both also accept `as` (element tag, e.g. `as="section"`), `className`/`class`, `style`, and standard HTML attributes.
- **HTML Custom Elements:** `kebab-case` attributes (e.g. `col-start`, `x-from`, `stack-below`, `scene-fade`). Boolean flags are written bare (`pinned`, `clip`, `triggered`, `scrub`).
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

Options marked **Fluid** below accept either a single value, a **smooth fluid ramp** between viewport widths (compiled to pure CSS `calc(tan(atan2(...)))`), or **hard `@width` steps**:

| Pattern | HTML / String Syntax | React / Svelte Object Syntax | Behavior |
| --- | --- | --- | --- |
| Smooth ramp | `"xs:-8vw xl:-24vw"` | `{ xs: "-8vw", xl: "-24vw" }` | Interpolates linearly from `375px` to `1280px`, clamped outside |
| Multi-stop ramp | `"xs:1 md:2 xl:4"` | `{ xs: 1, md: 2, xl: 4 }` | Piecewise linear across stops |
| Bare pixel widths | `"400:1rem 1200:4rem"` | `{ 400: "1rem", 1200: "4rem" }` | Any numeric px width works |
| Hard step (`@width`) | `"1..12 @phone:3..10"` | `{ base: "1..12", "@phone": "3..10" }` | Uses `1..12` below `phone`, jumps to `3..10` at/above `phone` |
| Hard step tuple | — | `{ phone: ["1..12", "3..10"] }` | Same hard step at `phone` |
| Multiple steps | `"1..12 @phone:2..11 @lg:3..10"` | `{ base: "1..12", "@phone": "2..11", "@lg": "3..10" }` | Steps at each named/pixel width |
| Combined ramp + step | `"xs:1..12 md:2..11 @xl:3..10"` | `{ xs: "1..12", md: "2..11", "@xl": "3..10" }` | Smoothly ramps then snaps at `@xl` |

> **Column snapping:** When `colStart`, `colEnd`, or `cols` uses fluid stops, Portamento automatically snaps interpolated values to integer column tracks via CSS `round()`.

**All responsive/fluid-capable options:**
`cols`, `colStart`, `colEnd`, `alignX`, `alignY`, `translateX`, `translateY`, `rotate`, `scale`, `hang`, `minHeight`, `height`, `rowGap`, `xFrom`, `xHold`, `xTo`, `yFrom`, `yHold`, `yTo`, `scaleFrom`, `scaleHold`, `scaleTo`, `rotateFrom`, `rotateHold`, `rotateTo`, `skewFrom`, `skewHold`, `skewTo`, `opacityFrom`, `opacityHold`, `opacityTo`, `parallax`, `drift`.

---

## 3. Global CSS Variables & Utility Classes

### Layout & Grid Globals (`:root`)

| CSS Variable | Default | Description |
| --- | --- | --- |
| `--pt-body-width` | `min(75rem, 100vw)` | Max width of the centered 12-column body (`cols="body"`) |
| `--pt-col-gap` | `1rem` | Horizontal gutter between the 12 body columns |
| `--pt-grid` | `0.5rem` | Baseline grid unit used by `typography.css`, `<pt-text>`, and `<pt-surface>` |

### Page Scroll Progress

| Class | Exposed Variable | Description |
| --- | --- | --- |
| `.pt-page-progress` | `--pt-page-progress` (`0` → `1`) | Animates from `0` at top of page to `1` at bottom on `scroll(root)` |

### Paper Background Classes (`portamento/paper.css`)

Apply a seamless, real-scale patina paper texture background to any element:

- `.pt-paper-white`
- `.pt-paper-cream`
- `.pt-paper-newsprint`
- `.pt-paper-kraft`
- `.pt-paper-washi`
- `.pt-paper-watercolor`
- `.pt-paper-recycled`
- `.pt-paper-black`

### Type & Spacing Scale (`portamento/typography.css`)

- **Type sizes (`size`):** `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`, `6xl`, `7xl`, `8xl`
- **Spacing steps (`pad`):** `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`, `6xl`, `7xl`, `8xl`, `9xl`, `10xl`

---

## 4. `<pt-scene>` / `Scene` / `.pt-scene`

Defines a scroll scene owning the `--pt-scene` view-timeline and `--pt-in-view` visibility state (`0` → `1` → `0`) for pinned layers and `scene-fade` descendants.

### Options & Flags

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `triggered` | `triggered` | `.pt-scene--triggered` | `boolean` | `false` | Switches `--pt-in-view` at `enterAt`/`exitAt` and transitions over `fadeDuration` instead of scrubbing with scroll |
| `clip` | `clip` | `.pt-scene--clip` | `boolean` | `false` | Clips all descendants — including `pinned` layers — to the scene's box (`clip-path: inset(0)`) |
| `progress` | `progress` | `.pt-progress` | `boolean` | `false` | Exposes live `--pt-progress` (`0` → `1`) across the scene's `cover` range |
| `sceneFade` | `scene-fade` | `.pt-scene-fade` | `boolean` | `false` | Multiplies opacity by parent scene's `--pt-in-view` |
| `enterAt` | `enter-at` | `--pt-enter-at` | `string` | `50dvh` | Distance up from viewport bottom where scene top enters view |
| `exitAt` | `exit-at` | `--pt-exit-at` | `string` | `50dvh` | Distance down from viewport top where scene bottom exits view |
| `fadeDistance` | `fade-distance` | `--pt-fade-distance` | `string` | `40dvh` | Scroll distance for scroll-scrubbed fade at each edge (non-triggered mode) |
| `fadeDuration` | `fade-duration` | `--pt-fade-duration` | `string` | `1s` | CSS transition duration for `triggered` fades (inherits to children) |
| `stackBelow` | `stack-below` | `--pt-stack-below` | `Breakpoint` | — | Viewport width at/below which direct `overlap` layers drop into normal flow |
| `fullWidthBelow` | `full-width-below` | `--pt-full-width-below` | `Breakpoint` | — | Viewport width at/below which child layers span `0..13` (unless they use fluid column stops). Inherits |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |

### Examples

```html
<!-- HTML -->
<pt-scene clip triggered enter-at="25dvh" exit-at="25dvh" fade-duration="0.8s" min-height="220lvh">
  <pt-layer pinned><pt-anim drift="1.15"><img src="bg.jpg" alt="" /></pt-anim></pt-layer>
  <pt-layer cols="2..7">…</pt-layer>
</pt-scene>
```

```jsx
// React / Svelte
<Scene clip triggered enterAt="25dvh" exitAt="25dvh" fadeDuration="0.8s" minHeight="220lvh">
  <Layer pinned drift={1.15}><img src="bg.jpg" alt="" /></Layer>
  <Layer cols="2..7">…</Layer>
</Scene>
```

---

## 5. `<pt-frame>` / `Frame` / `.pt-frame`

A layout band/group owning the `--pt-frame` view-timeline — like `<pt-scene>` without in-view fade mechanics. Useful for grouping overlapping layers, scoping `stack-below`/`full-width-below`, or clipping a section.

### Options & Flags

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `clip` | `clip` | `.pt-frame--clip` | `boolean` | `false` | Clips all descendants (including pinned layers) to the frame's border box |
| `progress` | `progress` | `.pt-progress` | `boolean` | `false` | Exposes live `--pt-progress` (`0` → `1`) across the frame's `cover` range |
| `sceneFade` | `scene-fade` | `.pt-scene-fade` | `boolean` | `false` | Fades with enclosing scene's `--pt-in-view` |
| `stackBelow` | `stack-below` | `--pt-stack-below` | `Breakpoint` | — | Width at/below which direct `overlap` layers stack in normal flow |
| `fullWidthBelow` | `full-width-below` | `--pt-full-width-below` | `Breakpoint` | — | Width at/below which child layers span `0..13`. Inherits |
| `widthKeyframes` | `width-keyframes` | `--pt-width-keyframes` | `string` | — | Custom `@keyframes` name driven by viewport width |
| `widthKeyframesFrom` | `width-keyframes-from` | `--pt-width-keyframes-from` | `string` | `375px` | Viewport width at `0%` of `widthKeyframes` |
| `widthKeyframesTo` | `width-keyframes-to` | `--pt-width-keyframes-to` | `string` | `1536px` | Viewport width at `100%` of `widthKeyframes` |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |

---

## 6. `<pt-layer>` / `Layer` / `.pt-layer`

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
| `pinned` | `pinned` | `.pt-layer--pinned` | `boolean` | `false` | Pins layer fixed to viewport while enclosing `<pt-scene>` is in view (inherits `--pt-scene` timeline and fades with `--pt-in-view`) |
| `overlap` | `overlap` | `.pt-layer--overlap` | `boolean` | `false` | Overlays nearest `<pt-frame>` or `<pt-scene>` without taking flow space (drops into flow below `stack-below`) |
| `stretch` | `stretch` | `.pt-layer--stretch` | `boolean` | `false` | Stretches `.pt-layer__inner` to full height of the layer |
| `hang` *(Fluid)* | `hang` | `.pt-layer--hang` / `--pt-hang` | `boolean \| Responsive<0\|1>` | `false` | Lets oversized content keep its intrinsic width and bleed past its column edges without horizontal scrollbars |
| `sceneFade` | `scene-fade` | `.pt-scene-fade` | `boolean` | `false` | Fades opacity with enclosing scene's `--pt-in-view` |
| `fadeDuration` | `fade-duration` | `--pt-fade-duration` | `string` | scene's (`1s`) | Override triggered fade duration for this layer |
| `widthKeyframes` | `width-keyframes` | `--pt-width-keyframes` | `string` | — | Custom width-driven `@keyframes` name |
| `widthKeyframesFrom` | `width-keyframes-from` | `--pt-width-keyframes-from` | `string` | `375px` | Start width for `widthKeyframes` |
| `widthKeyframesTo` | `width-keyframes-to` | `--pt-width-keyframes-to` | `string` | `1536px` | End width for `widthKeyframes` |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |
| *(all Anim options)* | *(all Anim attrs)* | *(all Anim vars)* | `AnimOptions` | — | `<pt-layer>` supports every `<pt-anim>` option directly |

> **Slow & negative in-flow parallax:** Setting `parallax` to `0 < s <= 0.5` or `s < 0` on a non-pinned `<pt-layer>` automatically engages Portamento's viewport-fixed slot mode (`data-pt-slow-parallax`), keeping its flow space while gliding smoothly without fighting native scroll.
>
> **Oversized pinned `drift` centering:** A `pinned` layer with `drift` (either on `<pt-layer pinned drift>` or on a direct child `<pt-anim drift>`) automatically centers children taller than `100lvh` around `align-y` so top/bottom bleed stays balanced.

### Examples

```html
<!-- HTML -->
<pt-layer cols="1..6 @phone:body" align-x="0" rotate="-1deg" parallax="1.15">
  <img src="photo.jpg" alt="" />
</pt-layer>
```

```jsx
// React / Svelte
<Layer cols={{ base: "1..6", "@phone": "body" }} alignX={0} rotate="-1deg" parallax={1.15}>
  <img src="photo.jpg" alt="" />
</Layer>
```

```html
<!-- Plain CSS -->
<div class="pt-layer pt-anim" data-pt-channels="parallax"
     style="--pt-col-start: 1; --pt-col-end: 6; --pt-align-x: 0; --pt-rotate: -1deg; --pt-parallax: 1.15">
  <div class="pt-layer__inner">
    <img src="photo.jpg" alt="" />
  </div>
</div>
```

---

## 7. `<pt-row>` / `Row` / `.pt-row`

Places direct child `<pt-layer>` elements side by side on the same horizontal row, stacking them vertically at or below `stackBelow`.

### Options

| React / Svelte Prop | HTML Attribute | CSS Variable / Class | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `stackBelow` | `stack-below` | `--pt-stack-below` | `Breakpoint` | `900px` | Width at/below which children stack vertically (`"phone"`, `"720px"`, `720`, etc.) |
| `rowGap` *(Fluid)* | `row-gap` | `--pt-row-gap` | `Responsive<string>` | `2rem` | Vertical gap between children when stacked |
| `fullWidthBelow` | `full-width-below` | `--pt-full-width-below` | `Breakpoint` | — | Width at/below which child layers span `0..13`. Inherits |
| `sceneFade` | `scene-fade` | `.pt-scene-fade` | `boolean` | `false` | Fades with enclosing scene's `--pt-in-view` |
| `widthKeyframes` / `From` / `To` | `width-keyframes` / `-from` / `-to` | `--pt-width-keyframes*` | `string` | `375px`–`1536px` | Custom width-driven `@keyframes` |
| `minHeight` *(Fluid)* | `min-height` | `min-height` | `Responsive<CssValue>` | — | Direct `min-height` shortcut |
| `height` *(Fluid)* | `height` | `height` | `Responsive<CssValue>` | — | Direct `height` shortcut |
| `blend` | `blend` | `mix-blend-mode` | `BlendMode` | — | Direct `mix-blend-mode` shortcut |

---

## 8. `<pt-grid>` / `Grid` / `.pt-grid`

Multi-row 14-track CSS grid for wrapping cards and galleries on the exact same column tracks as `<pt-layer>`. Takes the **same options as `<pt-row>`** (`stackBelow`, `rowGap`, `fullWidthBelow`, `sceneFade`, `widthKeyframes*`, `minHeight`, `height`, `blend`), where `rowGap` sets the vertical gap between grid rows at all widths.

```html
<pt-grid stack-below="phone" row-gap="1.75rem">
  <pt-layer cols="1..4">Card 1</pt-layer>
  <pt-layer cols="5..8">Card 2</pt-layer>
  <pt-layer cols="9..12">Card 3</pt-layer>
</pt-grid>
```

---

## 9. `<pt-anim>` / `Anim` / `.pt-anim` / `anim()`

CSS scroll-driven animation wrapper (`animation-timeline: view()` by default, or `--pt-scene` inside a `pinned` layer). Zero scroll listeners; channels compose independently on the compositor.

### Transform, Filter & Opacity Channels

Every channel supports **two-stage** (`from` → `to`) or **three-stage** (`from` → `hold` → `to`, entering then holding then exiting).

| Channel | React / Svelte Props | HTML Attributes | CSS Variables | Default | Fluid? |
| --- | --- | --- | --- | --- | --- |
| Translate X | `xFrom`, `xHold`, `xTo` | `x-from`, `x-hold`, `x-to` | `--pt-x-from`, `--pt-x-hold`, `--pt-x-to` | `0px` | Yes |
| Translate Y | `yFrom`, `yHold`, `yTo` | `y-from`, `y-hold`, `y-to` | `--pt-y-from`, `--pt-y-hold`, `--pt-y-to` | `0px` | Yes |
| Scale | `scaleFrom`, `scaleHold`, `scaleTo` | `scale-from`, `scale-hold`, `scale-to` | `--pt-scale-from`, `--pt-scale-hold`, `--pt-scale-to` | `1` | Yes |
| Rotate | `rotateFrom`, `rotateHold`, `rotateTo` | `rotate-from`, `rotate-hold`, `rotate-to` | `--pt-rotate-from`, `--pt-rotate-hold`, `--pt-rotate-to` | `0deg` | Yes |
| Skew | `skewFrom`, `skewHold`, `skewTo` | `skew-from`, `skew-hold`, `skew-to` | `--pt-skew-from`, `--pt-skew-hold`, `--pt-skew-to` | `0deg` | Yes |
| Filter | `filterFrom`, `filterHold`, `filterTo` | `filter-from`, `filter-hold`, `filter-to` | `--pt-filter-from`, `--pt-filter-hold`, `--pt-filter-to` | `none` | No |
| Opacity *(multiplicative)* | `opacityFrom`, `opacityHold`, `opacityTo` | `opacity-from`, `opacity-hold`, `opacity-to` | `--pt-opacity-from`, `--pt-opacity-hold`, `--pt-opacity-to` | `1` | Yes |

### Parallax & Drift

| React / Svelte Prop | HTML Attribute | CSS Variable | Type | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `parallax` *(Fluid)* | `parallax` | `--pt-parallax` | `Responsive<CssValue>` | `1` (in flow) / `0` (pinned) | Apparent scroll speed (`1` = normal, `1.2` = faster, `0.8` = slower; `0 < s <= 0.5` or `s < 0` on `<pt-layer>` uses auto-slot fixed mode) |
| `drift` *(Fluid)* | `drift` | `--pt-drift` | `Responsive<CssValue>` | — | On a `pinned` element: bounded ±viewport drift across the scene's lifespan (e.g. `1.15` drifts `±15lvh`) |
| `parallaxHorizon` | `parallax-horizon` | `--pt-parallax-horizon` | `string` | `1000lvh` | Scroll horizon over which pinned `parallax` maintains constant velocity |

### Timelines, Ranges, Easings & Composition

| React / Svelte Prop | HTML Attribute | CSS Variable | Default | Description |
| --- | --- | --- | --- | --- |
| `range` | `range` | `--pt-range` | `cover` | Animation range for all channels (e.g. `"entry"`, `"exit-crossing"`, `"contain 0% cover 50%"`) |
| `ease` | `ease` | `--pt-ease` | `linear` | Easing for all channels |
| `timeline` | `timeline` | `--pt-timeline` | `view()` (pinned: `--pt-scene`) | Scroll/view timeline name (`"--pt-scene"`, `"--pt-frame"`, `"scroll()"`) |
| `composition` | `composition` | `--pt-composition` | `replace` | `"replace"`, `"add"`, or `"accumulate"` |
| `enterRange` / `exitRange` | `enter-range` / `exit-range` | `--pt-enter-range` / `--pt-exit-range` | `entry` / `exit` | Custom enter and exit ranges when using `*-hold` |
| `enterEase` / `exitEase` | `enter-ease` / `exit-ease` | `--pt-enter-ease` / `--pt-exit-ease` | `ease` | Custom enter and exit easings when using `*-hold` |
| `transformRange` / `Ease` / `Timeline` / `Composition` | `transform-range` / `-ease` / `-timeline` / `-composition` | `--pt-transform-*` | inherits global | Per-channel overrides for transform |
| `filterRange` / `Ease` / `Timeline` / `Composition` | `filter-range` / `-ease` / `-timeline` / `-composition` | `--pt-filter-*` | inherits global | Per-channel overrides for filter |
| `opacityRange` / `Ease` / `Timeline` | `opacity-range` / `-ease` / `-timeline` | `--pt-opacity-*` | inherits global | Per-channel overrides for opacity (always composes with `add`) |
| `parallaxRange` / `Timeline` / `Composition` | `parallax-range` / `-timeline` / `-composition` | `--pt-parallax-*` | `cover` / global | Per-channel overrides for parallax |
| `keyframes` | `keyframes` | `--pt-keyframes` | `none` | Custom CSS animation shorthand using your own `@keyframes` (e.g. `"ease-out my-anim both"`) |
| `keyframesRange` / `Timeline` / `Composition` | `keyframes-range` / `-timeline` / `-composition` | `--pt-keyframes-*` | `cover` / global / `replace` | Timing/composition for custom `keyframes` |
| `blend` | `blend` | `mix-blend-mode` | — | Direct `mix-blend-mode` shortcut |
| `sceneFade` | `scene-fade` | `.pt-scene-fade` | `false` | Fades with enclosing scene's `--pt-in-view` |

### Plain CSS Channel Activation (`data-pt-channels`)

When using plain `.pt-anim` with CSS classes/inline styles (instead of `<pt-anim>`, `<Anim>`, or `anim()`), Portamento auto-detects inline `style="--pt-..."` properties, or you can declare channels explicitly via `data-pt-channels`:
- Space-separated tokens: `transform`, `parallax`, `filter`, `opacity`, `transform-hold`, `filter-hold`, `opacity-hold`, `enter-exit`.

### React `anim()` Spread Helper

```jsx
import { anim } from "portamento/react";
<img {...anim({ parallax: 1.25, rotateFrom: "-6deg", rotateTo: "6deg" })} src="card.jpg" />
```

---

## 10. `<pt-filmstrip>` / `Filmstrip` / `filmstrip()`

Plays a sprite sheet (vertical strip or 2D grid) either on a clock (`fps`), shuffled via an Eulerian circuit (`shuffle`), or scrubbed by scroll (`scrub`). Automatically pauses via `IntersectionObserver` when off-screen, and shows frame `still` under `prefers-reduced-motion: reduce`.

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
| `scrubTimeline` | `scrub-timeline` | `--pt-scrub-timeline` | `string` | `view()` (pinned: `--pt-scene`) | Timeline when `scrub` is enabled |
| `shuffle` | `shuffle` | — | `boolean \| number \| string` | `false` | Plays a seeded Eulerian circuit across every frame pair (non-repeating flicker; pass a number for a distinct seed) |
| `still` | `still` | `--pt-still` | `number \| string` | `0` | 0-based frame index displayed when `prefers-reduced-motion: reduce` is active |

### Examples

```html
<!-- Scroll-scrubbed 24-frame 4×6 2D sprite grid -->
<pt-filmstrip src="./falling-grid.jpg" frames="24" columns="4" fit="cover" scrub loops="2" scrub-range="cover"></pt-filmstrip>

<!-- Shuffled 9-frame flicker at 9 fps -->
<pt-filmstrip src="./letter-p.jpg" frames="9" fps="9" shuffle="7"></pt-filmstrip>
```

---

## 11. `<pt-text>` / `Text` / `text()`

Typography scale, per-line hand-drawn/tape/paper strokes (measured per wrapped line, nine-sliced, never repeated on adjacent lines), scroll-driven reveals, and printed-ink filtering.

Import via `portamento/text` (registers `<pt-text>` & `<pt-surface>`), `portamento/react/text`, or `portamento/svelte/text`.

### Options

| React / Svelte Prop | HTML Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `size` | `size` | `TypeSize` (`"xs"`–`"8xl"`) | — | Font size & line-height from the type scale |
| `leading` | `leading` | `number \| string` | `2` (with `strokes`), else `0` | Extra baseline grid lines added to line-height (e.g. `0`, `2`, `"+2"`) |
| `strokes` | `strokes` | `"marker" \| "watercolor" \| "pen" \| "tape" \| "paper" \| "paper:<stock>" \| "pack:<url>" \| "images" \| boolean` | — | Per-line stroke background (`true`/bare attribute defaults to `"marker"`, or `"images"` if `images` is set) |
| `edge` | `edge` | `"torn" \| "cut"` | `"torn"` | Edge style when `strokes` is `"paper"` / `"paper:<stock>"` |
| `images` | `images` | `string \| string[]` | — | Custom stroke image URLs (array or space-separated string) when `strokes="images"` |
| `color` | `color` | `string` | — | Recolors strokes, tape, or paper while preserving texture |
| `seed` | `seed` | `number` | `1` | Deterministic seed for procedural `tape` and `paper` strips |
| `ink` | `ink` | `boolean \| number \| "" \| "none"` | `false` | Printed-ink SVG edge filter (`true` = strength `1`, number = custom strength, `"none"` disables) |
| `reveal` | `reveal` | `"wipe" \| "fade" \| "none" \| false` | `"wipe"` | Scroll-driven reveal animation for line strokes |
| `stagger` | `stagger` | `number` | `0` | Intermittent per-line indentation in `em` |
| `grid` | `grid` | `string \| number` | `--pt-grid` (`0.5rem`) | Baseline grid unit to snap line-height to |
| `overhangX` | `overhang-x` | `number \| "auto"` | `"auto"` | Horizontal stroke overhang past text edges in `em` |
| `overhangY` | `overhang-y` | `number \| "touch"` | `"touch"` | Vertical stroke overhang (`"touch"` meets neighboring lines, or room above/below in `em`) |
| `clipText` | `clip-text` | `boolean` | `true` | Uncovers text in sync with the stroke reveal |
| `avoid` | `avoid` | `number` | `3` | Minimum line distance before reusing the same stroke variant |

### Built-In Stroke Sources

- **Hand-drawn packs (`packs/`):** `"marker"`, `"watercolor"`, `"pen"`
- **Procedural masking tape:** `"tape"`
- **Procedural patina paper strips:** `"paper"` (white) or `"paper:<stock>"` where `<stock>` is one of:
  `white`, `cream`, `newsprint`, `kraft`, `washi`, `watercolor`, `recycled`, `black`
- **Custom pack manifest:** `"pack:/path/to/pack"` (expects `pack.json`)
- **Custom images:** `strokes="images" images="a.png b.png"`

### Examples

```html
<!-- Hand-drawn marker strokes -->
<pt-text size="xl" strokes="marker" stagger="1.5">
  each wrapped line measured<br />given its own hand-drawn stroke
</pt-text>

<!-- Scissor-cut white paper strips per line -->
<pt-text size="lg" strokes="paper:white" edge="cut" reveal="fade">
  typewriter collage strips behind every wrapped line
</pt-text>
```

---

## 12. `<pt-surface>` / `Surface` / `surface()`

Tactile block surface behind an entire passage or card — torn or scissor-cut patina paper sheets, layered masking tape, or custom nine-slice images, dynamically cropped to fit as the container resizes.

### Options

| React / Svelte Prop | HTML Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `kind` | `"paper" \| "paper:<stock>" \| "tape" \| "images" \| boolean` | `"paper"` (`paper:white`) | Surface material behind the block |
| `edge` | `edge` | `"torn" \| "cut"` | `"torn"` | Paper edge treatment (`"torn"` fibrous edges or `"cut"` off-square scissor trim) |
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

### Example

```html
<pt-surface kind="paper:cream" edge="torn" pad="lg" reveal="wipe">
  <h3>Torn paper card</h3>
  <p>Crops across four corners as the window resizes — zero stretching.</p>
</pt-surface>
```

---

## 13. JavaScript Helpers & Package Entry Points

### Runtime Helpers

| Function | Entry Point | Signature | Description |
| --- | --- | --- | --- |
| `initFallback` | `portamento/fallback` | `(opts?: { root?, rootMargin? }) => () => void` | Polyfills scroll timelines, style queries, and `tan()`/`atan2()` on older browsers; no-op where native CSS works. Returns cleanup fn |
| `keepPlaceOnResize` | `portamento/anchor` | `(opts?: { root? }) => () => void` | Keeps the element in the middle of the screen anchored when viewport width changes. Returns cleanup fn |
| `showMarkers` | `portamento/markers` | `(opts?: { root? }) => () => void` | Draws live scene trigger lines, fade bands, and `--pt-in-view` badges (also enabled via `<html data-pt-markers>` or `?pt-markers`). Returns cleanup fn |
| `defineWidths` | `portamento/elements`, `/react`, `/svelte` | `(widths: Record<string, number>) => void` | Registers named viewport widths usable in fluid stops, `stackBelow`, and `fullWidthBelow` |
| `setPackBase` | `portamento/text`, `/react/text`, `/svelte/text` | `(url: string) => void` | Sets base URL (ending in `/`) where `packs/` (`marker/`, `watercolor/`, `pen/`, `paper/`) are served if hosted separately |
| `filmstrip` | `portamento/elements`, `/react`, `/svelte` | `(node, opts) => { update, destroy }` | Imperative filmstrip controller |
| `text` / `surface` | `portamento/text` | `(node, opts) => { update, destroy }` | Imperative text stroke / surface controllers |
| `packStrokes` / `imageStrokes` | `portamento/strokes` | `(urlOrList, opts?) => Promise<Stroke[]>` | Low-level stroke loaders |
| `inkFilter` | `portamento/text` | `(fontSize: number, strength?: number) => string` | Generates SVG printed-ink filter URL for a given font size |

### Package Exports (`package.json`)

| Import Path | Purpose |
| --- | --- |
| `portamento` | Core CSS (`index.css`: layout, scene, anim, filmstrip) |
| `portamento/layout.css` | Layout grid & layers only |
| `portamento/scene.css` | Scenes, frames, fades & progress only |
| `portamento/anim.css` | Scroll-driven animations & parallax only |
| `portamento/filmstrip.css` | Filmstrip CSS only |
| `portamento/typography.css` | Type & spacing scale |
| `portamento/paper.css` | `.pt-paper-*` patina background classes |
| `portamento/bundle.css` | Bundled single CSS file (`dist/portamento.css`) |
| `portamento/elements` | Custom elements (`<pt-scene>`, `<pt-frame>`, `<pt-layer>`, `<pt-row>`, `<pt-grid>`, `<pt-anim>`, `<pt-filmstrip>`) |
| `portamento/text` | `<pt-text>`, `<pt-surface>`, `text()`, `surface()`, `setPackBase()` |
| `portamento/react` | React components (`Scene`, `Frame`, `Layer`, `Row`, `Grid`, `Anim`, `Filmstrip`, `anim()`, `defineWidths()`) |
| `portamento/react/text` | React `Text`, `Surface`, `setPackBase()` |
| `portamento/svelte` | Svelte components + `defineWidths()` |
| `portamento/svelte/text` | Svelte `Text`, `Surface`, `setPackBase()` |
| `portamento/standalone` | Single-file IIFE/ESM bundle (`dist/portamento.js`) |
| `portamento/fallback` | `initFallback()` |
| `portamento/anchor` | `keepPlaceOnResize()` |
| `portamento/markers` | `showMarkers()` |
| `portamento/strokes` | Low-level stroke primitives |
