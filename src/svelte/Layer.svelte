<!--
  <Layer pinned colStart={2} colEnd={9} alignX={0.2} alignYMobile={0} minHeight="80lvh" blend="multiply">…</Layer>
  overlap: true, or "desktop" / "mobile" to overlap on one side of 900px only.
  snap: round the columns to whole grid lines.
  fluid: the name of @keyframes that set the layout by viewport width.
  fade: follow the section's in-view state (like .pt-fade).

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { LAYER_KEYS, overlapClass, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  export let colStart = undefined;
  export let colEnd = undefined;
  export let colStartMobile = undefined;
  export let colEndMobile = undefined;
  export let alignX = undefined;
  export let alignY = undefined;
  export let alignXMobile = undefined;
  export let alignYMobile = undefined;
  export let fluid = undefined;
  export let fluidFrom = undefined;
  export let fluidTo = undefined;
  export let minHeight = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  export let pinned = false;
  /** @type {boolean | "desktop" | "mobile"} */
  export let overlap = false;
  export let fade = false;
  export let snap = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle(
    {
      colStart, colEnd, colStartMobile, colEndMobile,
      alignX, alignY, alignXMobile, alignYMobile,
      fluid, fluidFrom, fluidTo,
      minHeight, blend,
    },
    LAYER_KEYS,
  );
</script>

<svelte:element
  this={as}
  class="pt-layer {overlapClass(overlap)} {className}"
  class:pt-layer--pinned={pinned}
  class:pt-layer--snap={snap}
  class:pt-fade={fade}
  style="{vars} {style}"
  {...$$restProps}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
