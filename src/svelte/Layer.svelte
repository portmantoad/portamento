<!--
  <Layer pinned colStart={2} colEnd={9} alignX={0.2} minHeight="80lvh" blend="multiply">…</Layer>
  <Layer colStart={{ xs: 2, 900: 3, xl: 5 }} alignX="xs:.5 xl:0">…</Layer>
  Columns, alignment and minHeight take width maps: values per viewport
  width (px or a preset: xs, sm, md, lg, xl, 2xl) that the layout slides between.
  overlap: true, or "desktop" / "mobile" to overlap on one side of 900px only.
  fluid: the name of @keyframes that set the layout by viewport width.
  fade: follow the section's in-view state (like .pt-fade).

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { LAYER_KEYS, overlapClass, toStyle, widthMapStyles } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  export let colStart = undefined;
  export let colEnd = undefined;
  export let alignX = undefined;
  export let alignY = undefined;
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
  let className = "";
  export { className as class };
  export let style = "";

  $: options = {
    colStart, colEnd, alignX, alignY,
    fluid, fluidFrom, fluidTo,
    minHeight, blend,
  };
  $: vars = toStyle(options, LAYER_KEYS);
  $: keyframes = widthMapStyles(options, LAYER_KEYS).css;
  // Generated width-map keyframes, rendered into <head> so they also work
  // when rendered on the server.
  $: styleTag = keyframes ? "<style>" + keyframes + "</" + "style>" : "";
</script>

<svelte:head>
  {#if keyframes}{@html styleTag}{/if}
</svelte:head>

<svelte:element
  this={as}
  class="pt-layer {overlapClass(overlap)} {className}"
  class:pt-layer--pinned={pinned}
  class:pt-fade={fade}
  style="{vars} {style}"
  {...$$restProps}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
