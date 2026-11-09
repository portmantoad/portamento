<!--
  <Row>
    <Layer colStart={2} colEnd={6}>…image…</Layer>
    <Layer colStart={7} colEnd={13}>…text…</Layer>
  </Row>

  Side by side on desktop, stacked in source order on mobile.
  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { ROW_KEYS, toStyle, widthMapStyles } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  /** space between children when they stack on mobile (default 2rem); takes a width map */
  export let rowGap = undefined;
  /** min-height; takes a width map, e.g. {{ xs: "50lvh", xl: "80lvh" }} */
  export let minHeight = undefined;
  /** name of your own fluid @keyframes (width maps set this for you) */
  export let fluid = undefined;
  export let fluidFrom = undefined;
  export let fluidTo = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  /** follow the in-view state (like .pt-fade) */
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = { rowGap, minHeight, blend, fluid, fluidFrom, fluidTo };
  $: vars = toStyle(options, ROW_KEYS);
  $: keyframes = widthMapStyles(options, ROW_KEYS).css;
  // Generated width-map keyframes, rendered into <head> so they also work
  // when rendered on the server.
  $: styleTag = keyframes ? "<style>" + keyframes + "</" + "style>" : "";
</script>

<svelte:head>
  {#if keyframes}{@html styleTag}{/if}
</svelte:head>

<svelte:element
  this={as}
  class="pt-row {className}"
  class:pt-fade={fade}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
