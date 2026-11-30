# Portamento 0.2.0, a CSS-first declarative scrollytelling library: card sort

From `cards.yaml`, 2026-11-27, 27 model calls. Synthetic sorts under stated limits: a language model sorting as each archetype, not people. The groups come from the uncapped open sorts; the broad groups above them from the 9 capped at 3, 4, 5, 6 groups (below the uncapped sorts' own count), the grain people group at; what's wanted in view and unneeded from the uncapped too, what's missing from every open sort.

## Portamento 0.2.0 elements, renamed props, and functions

18 open sorts, 9 closed. Agreement between open sorts 91 %, against 76 % by chance. The consensus agrees with the current grouping on 90 % of card pairs.

**The groups people would make, in the order they expect them**

| # | Their names | Cards, in order | Agreement |
|---|---|---|---|
| 1 | grid & columns; layout grid; layout grid & placement | <pt-grid> (wrapping multi-row 12-column grid), <pt-row> (single-row 12-column grid), <pt-layer> (content layer placed on columns), cols (column span shorthand: 1..6, body, full, left..8), hang (let oversized content bleed past column edge), overlap (stack layer over siblings without taking height) | 87 % |
| 2 | layout grid elements; layout elements; scenes & frames | <pt-frame> (layout & parallax frame, no fade) | — |
| 3 | responsive breakpoints; layout grid; responsive widths | stackBelow (width where rows or overlap layers stack), fullWidthBelow (width where layers expand to full bleed), defineWidths() (register named responsive widths like phone: 700) | 78 % |
| 4 | scenes & triggers; scene triggers & fades; scenes & when they appear | <pt-scene> (scene with fade & trigger lifecycle), enterAt / exitAt (viewport trigger lines for scene enter/exit), triggered (switch scene visibility at trigger lines with timed fade), fadeDuration (timed duration of a triggered scene fade), fadeDistance (scroll distance of a scrubbed scene fade), sceneFade (fade element in/out with its enclosing scene), progress (expose --pt-progress 0..1 inside scene or frame) | 94 % |
| 5 | pinning & parallax; scenes & frames; layout grid | clip (clip pinned & overlapping layers to scene/frame bounds), pinned (pin layer to viewport while scene is in view), drift (bounded gentle vertical drift for pinned layers) | 59 % |
| 6 | scroll-driven animation; scroll animations; scroll animation | <pt-anim> (scroll-driven animation wrapper), xFrom / xTo (start & end values across scroll range), parallax (scroll speed multiplier: 1 normal, >1 fast, <1 slow), enterRange / exitRange (separate scroll ranges for enter & exit), xHold / opacityHold (middle hold value for enter-hold-exit) | 79 % |
| 7 | tactile text & paper; tactile visual effects; visual effects: text & surfaces | <pt-text strokes> (per-line hand-drawn strokes & type scale), ink (printed letterpress ink filter on text), <pt-surface> (torn/cut paper or layered tape block surface) | 100 % |
| 8 | filmstrips; filmstrips (sprite sheets); filmstrips (sprite animation) | <pt-filmstrip> (vertical strip or 2D columns sprite animation), scrub (drive filmstrip frames with scroll instead of clock), shuffle (non-repeating frame order for filmstrips) | 100 % |
| 9 | js helpers; js helpers & debugging; setup & debugging | initFallback() (JS fallbacks for older browsers), keepPlaceOnResize() (keep scroll position on window resize), showMarkers() (visual debug overlay for trigger lines) | 100 % |

**The broad groups above them** (the capped sorts)

| # | Their names | Cards, in order | Agreement |
|---|---|---|---|
| 1 | layout & grid; grid, columns & responsive layout; layout grid (grid, row, layer) | <pt-grid> (wrapping multi-row 12-column grid), <pt-row> (single-row 12-column grid), <pt-layer> (content layer placed on columns), cols (column span shorthand: 1..6, body, full, left..8), hang (let oversized content bleed past column edge), overlap (stack layer over siblings without taking height), stackBelow (width where rows or overlap layers stack), fullWidthBelow (width where layers expand to full bleed), clip (clip pinned & overlapping layers to scene/frame bounds), defineWidths() (register named responsive widths like phone: 700) | 88 % |
| 2 | scenes & triggers; scenes & scroll animation; scenes, pinning & triggers | <pt-frame> (layout & parallax frame, no fade), <pt-scene> (scene with fade & trigger lifecycle), enterAt / exitAt (viewport trigger lines for scene enter/exit), triggered (switch scene visibility at trigger lines with timed fade), fadeDuration (timed duration of a triggered scene fade), pinned (pin layer to viewport while scene is in view), fadeDistance (scroll distance of a scrubbed scene fade), sceneFade (fade element in/out with its enclosing scene), progress (expose --pt-progress 0..1 inside scene or frame), drift (bounded gentle vertical drift for pinned layers), parallax (scroll speed multiplier: 1 normal, >1 fast, <1 slow) | 73 % |
| 3 | scroll motion; scroll-driven animation; scenes & scroll animation | <pt-anim> (scroll-driven animation wrapper), xFrom / xTo (start & end values across scroll range), enterRange / exitRange (separate scroll ranges for enter & exit), xHold / opacityHold (middle hold value for enter-hold-exit) | 94 % |
| 4 | visual effects (text, paper, filmstrips); paper, ink & filmstrips; tactile text, paper & filmstrips | <pt-text strokes> (per-line hand-drawn strokes & type scale), ink (printed letterpress ink filter on text), <pt-surface> (torn/cut paper or layered tape block surface), <pt-filmstrip> (vertical strip or 2D columns sprite animation), scrub (drive filmstrip frames with scroll instead of clock), shuffle (non-repeating frame order for filmstrips) | 87 % |
| 5 | js helpers & debugging; scenes & scroll animation; grid, columns & responsive layout | initFallback() (JS fallbacks for older browsers), keepPlaceOnResize() (keep scroll position on window resize), showMarkers() (visual debug overlay for trigger lines) | 78 % |

**As it is now**

- Layout & grid: <pt-frame> (layout & parallax frame, no fade), <pt-row> (single-row 12-column grid), <pt-grid> (wrapping multi-row 12-column grid), <pt-layer> (content layer placed on columns), cols (column span shorthand: 1..6, body, full, left..8), hang (let oversized content bleed past column edge), overlap (stack layer over siblings without taking height), stackBelow (width where rows or overlap layers stack), fullWidthBelow (width where layers expand to full bleed)
- Scenes & pinning: <pt-scene> (scene with fade & trigger lifecycle), pinned (pin layer to viewport while scene is in view), clip (clip pinned & overlapping layers to scene/frame bounds), sceneFade (fade element in/out with its enclosing scene), triggered (switch scene visibility at trigger lines with timed fade), enterAt / exitAt (viewport trigger lines for scene enter/exit), fadeDistance (scroll distance of a scrubbed scene fade), fadeDuration (timed duration of a triggered scene fade), progress (expose --pt-progress 0..1 inside scene or frame)
- Scroll animations: <pt-anim> (scroll-driven animation wrapper), xFrom / xTo (start & end values across scroll range), xHold / opacityHold (middle hold value for enter-hold-exit), enterRange / exitRange (separate scroll ranges for enter & exit), parallax (scroll speed multiplier: 1 normal, >1 fast, <1 slow), drift (bounded gentle vertical drift for pinned layers)
- Tactile text, surfaces & filmstrips: <pt-text strokes> (per-line hand-drawn strokes & type scale), <pt-surface> (torn/cut paper or layered tape block surface), ink (printed letterpress ink filter on text), <pt-filmstrip> (vertical strip or 2D columns sprite animation), scrub (drive filmstrip frames with scroll instead of clock), shuffle (non-repeating frame order for filmstrips)
- Runtime helpers: initFallback() (JS fallbacks for older browsers), keepPlaceOnResize() (keep scroll position on window resize), defineWidths() (register named responsive widths like phone: 700), showMarkers() (visual debug overlay for trigger lines)

**Misgrouped: most closed sorts put it elsewhere**

- drift (bounded gentle vertical drift for pinned layers): in Scroll animations; 100 % put it in Scenes & pinning, 0 % in Scroll animations
- progress (expose --pt-progress 0..1 inside scene or frame): in Scenes & pinning; 100 % put it in Scroll animations, 0 % in Scenes & pinning

**Expected much earlier or later than it is**

- defineWidths() (register named responsive widths like phone: 700): expected at 45 % of the way down, now at 97 %

**Missing: what open sorts looked for and didn't find**, alike wishes together

- 9 of 18 sorts (editorial-designer, frontend-dev, coding-agent): "rotate / scale from-to values"; also "yFrom / yTo or scale/rotate animation props", "yFrom / yTo, scale, and rotate animation values", "scale or rotate from/to values" and 11 more
- 7 of 18 sorts (coding-agent, frontend-dev, editorial-designer): "reduced-motion opt-out prop"; also "prefers-reduced-motion opt-out prop", "reduced-motion fallback option", "reduced-motion switch to turn motion off" and 1 more
- 7 of 18 sorts (coding-agent, frontend-dev, editorial-designer): "filmstrip frame count / fps prop"; also "filmstrip fps / frame count prop", "filmstrip frame rate / fps prop", "filmstrip frame count / columns prop" and 4 more
- 6 of 18 sorts (coding-agent, frontend-dev): "easing / timing-function prop for pt-anim"; also "easing prop for pt-anim", "easing / timing function prop for pt-anim", "easing / keyframe timing prop" and 5 more
- 4 of 18 sorts (frontend-dev, coding-agent): "hideMarkers() or destroy/cleanup helper"; also "hideMarkers() or teardown/destroy() helper", "refresh or destroy helper for SPA route changes", "destroy/cleanup helper for SPA unmount" and 1 more
- 4 of 18 sorts (editorial-designer, coding-agent): "watercolor or wash surface"; also "watercolor or marker surface texture", "watercolor or marker highlight texture", "texture/roughness options for surfaces" and 2 more
- 3 of 18 sorts (editorial-designer): "blend mode on a layer"; also "blend mode option on layers", "blend mode setting for layers"
- 3 of 18 sorts (editorial-designer): "gutter and margin size"; also "gutter and margin size settings", "gutter/margin setting for the grid", "gutter and margin width control"
- 2 of 18 sorts (editorial-designer): "blur from-to values"
- 1 of 18 sorts (coding-agent): "rowGap / column gap prop for grid"
- 1 of 18 sorts (frontend-dev): "an event or callback for scene enter and exit"
- 1 of 18 sorts (editorial-designer): "vertical (y) from/to values"
- 1 of 18 sorts (editorial-designer): "sticky offset from top"

## How they went about it

- api-020, coding-agent, seed 0: "I sorted the way I'd lay out an API reference I'm writing typed components from. First the layout elements and their props, then scenes and triggers, then scroll animation props, then the paper and text effects and filmstrips, and last the JS helpers. That keeps layout, animation and visual effects apart."
- api-020, editorial-designer, seed 0: "I grouped things the way I'd build a page: first the grid and columns, then putting layers on it, then scenes and when they show up, then scroll motion like parallax and fades, then the paper and marker look, filmstrips, and last the small JS setup helpers I'd paste in once."
- api-020, frontend-dev, seed 0: "I sorted the way I read API docs: first the layout components and the props they own, then scenes and how they trigger, then the animation props, then the tactile and filmstrip components, and last the JS helpers I call in onMount or useEffect."
- api-020, coding-agent, seed 1: "I sorted these the way I'd split an API reference before writing component wrappers: the layout elements and their placement props first, then scenes and triggers, then scroll animation and parallax, then the visual effects, filmstrips, and finally the JS helpers. I kept the props for each element next to it so the TypeScript props interfaces map one-to-one."
- api-020, editorial-designer, seed 1: "I sorted it the way I'd build a page: grid and columns first, then scenes and when they show up, then pinning and parallax, then scroll animations, then the paper and marker textures and filmstrips, and last the JS helpers I'd hope never to touch."
- api-020, frontend-dev, seed 1: "I sorted these like an API reference: first the layout components and their placement props, then scenes and when they trigger, then scroll animation, then the tactile and filmstrip parts, and the JS helpers last. Inside each group I put the component first and the props it owns after it."
- api-020, coding-agent, seed 2: "I sorted the way I'd want an API reference laid out for generating components: layout elements and their props first, then responsive breakpoints, then scenes and triggers, then scroll animation props, then filmstrips and the tactile visual effects, and JS helpers last. Each group keeps the element first and its props after it."
- api-020, editorial-designer, seed 2: "I sorted these the way I'd build a page: first the grid and where things sit on it, then scenes and when they show up, then the scroll motion, then the paper-and-ink look, and the JavaScript helpers last since I hope I can mostly ignore them."
- api-020, frontend-dev, seed 2: "I sorted these the way the API docs would be laid out: the layout components and their props first, then the scenes with their trigger and fade props, then frames and layers, then scroll animation, then filmstrips and the tactile paper and text pieces, and the JS helpers last. Mostly I asked which component owns each prop."
- api-020, coding-agent, seed 0: "I split the reference the way I'd want to generate components from it. Layout covers grid, columns, breakpoints and clipping. Scroll covers scenes, triggers, animation values and their debug/fallback JS helpers. Visual effects covers text, paper and filmstrip rendering."
- api-020, editorial-designer, seed 0: "I sorted it like I build a page: first the grid and columns, then the scenes that pin and fade as you scroll, then the actual motion values, and last the fun paper, ink and filmstrip touches. The JS helpers went next to whatever they support, so the width and resize ones sit with layout and the markers sit with triggers."
- api-020, frontend-dev, seed 0: "I sorted these the way I read API docs: by which component owns each prop, with the layout grid first, then scenes, animations, the tactile/filmstrip pieces, and the JS helpers you call once at setup last. Within each group the element comes first, then its props."
