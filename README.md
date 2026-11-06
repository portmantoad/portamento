# portamento

_In music, a portamento is a smooth slide from one note to the next._

Declarative scroll-driven animation and layout for scrollytelling, in plain
CSS. No scroll listeners, no framework, no JS required.

Built on CSS scroll-driven animations (`animation-timeline: view()`), which
are Baseline in Chrome/Edge 115+, Safari 26+ and Firefox 159+. In older
browsers everything renders in its resting state, and an optional
~30-line script keeps the section fades working.

```html
<link rel="stylesheet" href="portamento/src/index.css" />

<p class="pt-anim" style="--pt-x-start: -30vw; --pt-range: entry">
  slides in from the left as it enters the viewport
</p>
```

Run the demos locally:

```bash
npm install && npm run demo   # then open http://localhost:4321/demo/
```

`demo/index.html` is the showcase. `demo/compare/` builds the same scene
four ways (classes, custom elements, Svelte, React) and they render
identically.

## The three pieces

| File          | Classes                         | What it does                                       |
| ------------- | ------------------------------- | -------------------------------------------------- |
| `anim.css`    | `.pt-anim`                      | Scroll-linked transform, filter, parallax, extras  |
| `layout.css`  | `.pt-layer`, `.pt-layer__inner` | 12-column placement and x/y alignment, no grid parent |
| `section.css` | `.pt-group`, `.pt-section`      | Shared timelines; pinned layers that fade with their section |

`index.css` imports all three. Each also works on its own.

## `.pt-anim`

Describe the start and end states with custom properties. Anything you leave
out stays at its identity value.

| Property                                | Type        | Default |
| --------------------------------------- | ----------- | ------- |
| `--pt-x-start` / `--pt-x-end`           | length or % | `0px`   |
| `--pt-y-start` / `--pt-y-end`           | length or % | `0px`   |
| `--pt-scale-start` / `--pt-scale-end`   | number      | `1`     |
| `--pt-rotate-start` / `--pt-rotate-end` | angle       | `0deg`  |
| `--pt-skew-start` / `--pt-skew-end`     | angle       | `0deg`  |
| `--pt-filter-start` / `--pt-filter-end` | filter list | `none`  |
| `--pt-opacity-start` / `--pt-opacity-end` | number or % | `1`   |
| `--pt-parallax`                         | number      | `1` in flow, `0` pinned |

`--pt-parallax` is the element's apparent speed relative to the page:
1 = scrolls normally, 2 = twice as fast, 0.4 = 40% of the speed, 0 = stays
put. How it gets there depends on where the element is:

- **In normal flow, use values of 1 or more.** The page already moves the
  element, and the animation adds the extra distance on top.
- **For values below 1, put the element in a `.pt-layer--fixed`.** There the
  page doesn't move it at all. The animation alone moves it, at exactly
  `--pt-parallax` × scroll speed, and the default is 0. Slow parallax in
  normal flow has to pull the element *back* against the scroll every
  frame, and any frame where the two disagree shows up as a jump. Pinning
  avoids that entirely.

```html
<section class="pt-section">
  <div class="pt-layer pt-layer--fixed">
    <div class="pt-layer__inner">
      <h1 class="pt-anim" style="--pt-parallax: 0.4">drifts up slowly</h1>
    </div>
  </div>
  …
</section>
```

A pinned element sits at its laid-out position when its section's top
reaches the top of the viewport. It keeps moving at that speed for
`--pt-pin-distance` of scrolling (default `1000lvh`).

Timing, shared by every channel:

| Property        | Default  | Example                    |
| --------------- | -------- | -------------------------- |
| `--pt-range`    | `cover`  | `entry 0% cover 60%`       |
| `--pt-ease`     | `linear` | `ease-out`                 |
| `--pt-timeline` | `view()` | `--pt-section`             |

Each channel can override them: `--pt-transform-range`, `--pt-filter-ease`,
`--pt-parallax-timeline`, and so on.

**Extra slot.** For anything the built-in channels don't cover, pass a
normal animation shorthand with your own `@keyframes`:

```css
.hero {
  --pt-extra: ease-out shrink both;
  --pt-extra-range: contain 0% cover 50%;
  /* --pt-extra-timeline, --pt-extra-composition (default: replace) */
}
```

**Composition.** The transform, filter and parallax channels use
`animation-composition: add`, so they stack on top of the element's own
`transform`, `filter` and `translate`. If you don't need that,
`--pt-composition: replace` (or `--pt-transform-composition` and so on)
lets the browser run the animation on the compositor, which tracks the
scroll a little more tightly.

**Opacity multiplies.** The opacity channel animates `filter: opacity()`,
not the `opacity` property. CSS composition can only *sum* opacity values,
so animating `opacity` directly would fight any opacity the element already
has, such as the in-view fade on `.pt-layer--fixed`. Filter functions
multiply instead: an element with `opacity: 0.8` and
`--pt-opacity-start: 0` fades from 0 up to 0.8. It also combines with
`--pt-filter-*`, and with any static `filter`, because that channel always
composites with `add`. Like any filter, it creates a stacking context.

All of these properties are registered with `inherits: false`, so a nested
`.pt-anim` never picks up its parent's values.

`.pt-anim` respects `prefers-reduced-motion: reduce` by not animating at all.

## `.pt-layer`

Places content on a 12-column grid, sized from the viewport. You don't need
a grid container.

```html
<div class="pt-layer" style="--pt-col-start: 2; --pt-col-end: 7; --pt-x: 0">
  <div class="pt-layer__inner">
    <p>Left-aligned in columns 2 to 7</p>
  </div>
</div>
```

There are 14 tracks: 1 is the left gutter, 2 to 13 are the body columns,
14 is the right gutter. Start and end are inclusive.

| Property                                    | Default  |
| ------------------------------------------- | -------- |
| `--pt-col-start` / `--pt-col-end`           | `1` / `14` (full bleed) |
| `--pt-m-col-start` / `--pt-m-col-end`       | desktop values (applies at 900px and below) |
| `--pt-x` / `--pt-y`                         | `0.5` (0 = left/top, 1 = right/bottom) |
| `--pt-body-width` (inherits, set on `:root`) | `min(50rem, 100vw)` |
| `--pt-col-gap` (inherits)                   | `min(1rem, 3.5vw)` |

Give the layer a `min-height` for `--pt-y` to have room to work.
`.pt-layer__inner` lays its children out in a row, so wrap multiple elements
in one container.

Modifiers:

- **`.pt-layer--overlap`** fills its nearest positioned ancestor (such as a
  `.pt-group`), so layers can stack.
- **`.pt-layer--fixed`** pins the layer to the viewport. Its opacity follows
  `--pt-in-view`, so put it inside a `.pt-section`. Every `.pt-anim` on or
  inside the layer animates against the section's timeline by default. A
  fixed element never moves through the viewport, so `view()` wouldn't do
  anything there. Inside the layer, `--pt-parallax` switches to its pinned
  meaning (see above).

## `.pt-group` and `.pt-section`

**`.pt-group`** sets `position: relative` and creates a named view timeline,
`--pt-section`, that its descendants can animate against.

**`.pt-section`** is a group that also sets `--pt-in-view` for everything
inside it. That's a number from 0 to 1: it's 1 while the section spans the
middle of the viewport, and it fades over `--pt-fade-distance` (default
`15dvh`) at each edge. Use it for anything you like:

```css
.caption {
  opacity: var(--pt-in-view);
}
```

Don't put `.pt-anim` on a `.pt-section` element itself, because both set
`animation`. Wrap it instead.

## Nicer markup (optional)

The CSS above is the whole library. These wrappers only write that class
markup for you, so pick whichever fits. All three map props to the same
custom properties: `colStart` or `col-start` becomes `--pt-col-start`.

**Custom elements** for plain HTML:

```html
<script type="module" src="portamento/src/elements.js"></script>

<pt-section fade-distance="20dvh">
  <pt-layer fixed col-start="2" col-end="9" x="0.2">
    <h1 class="pt-anim" style="--pt-parallax: 0.4">…</h1>
  </pt-layer>
</pt-section>
```

`<pt-section>`, `<pt-group>` and `<pt-layer>` (with `fixed` and `overlap`
attributes) use light DOM, so your CSS and the scroll timelines reach
inside. The script turns attributes into custom properties and wraps a
layer's children in the `.pt-layer__inner` element. Until it runs,
horizontal alignment can be briefly off, so load it early. Don't render
framework children into `<pt-layer>`, because moving them into the wrapper
confuses the framework. Use the components below instead.

**Svelte** (written in Svelte 4 syntax so it also works in 5):

```svelte
<script>
  import { Section, Layer, anim } from "portamento/svelte";
</script>

<Section>
  <Layer fixed colStart={2} colEnd={9} x={0.2}>
    <h1 use:anim={{ parallax: 0.4 }}>…</h1>
  </Layer>
</Section>
```

**React**:

```jsx
import { Section, Layer, Anim, anim } from "portamento/react";

<Section>
  <Layer fixed colStart={2} colEnd={9} x={0.2}>
    <Anim as="h1" parallax={0.4}>…</Anim>
    {/* or, without a wrapper: <img {...anim({ parallax: 1.3 })} /> */}
  </Layer>
</Section>;
```

`Layer`, `Section` and `Group` take an `as` prop for the element type, and
pass `className`, `style` and any other props through. `Anim` takes the
`.pt-anim` options as camelCase props (`xStart`, `opacityStart`, `range`, and
so on).

## Older browsers

```js
import { initScrollFallback } from "portamento/fallback";
const stop = initScrollFallback(); // no-op where scroll timelines are supported
```

This uses IntersectionObserver to toggle `data-pt-in-view` on each section,
and fixed layers fade with a CSS transition (`--pt-fade-duration`, default
`500ms`). Call it again after you add sections to the page. Without the
script, `--pt-in-view` stays 1 and every fixed layer shows.

## Status

`0.1.0`. This is a scaffold pulled out of
[Rooster King](https://roosterking.drewschorno.com). The license hasn't been
chosen yet.
