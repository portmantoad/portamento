<!--
  <Row>
    <Layer colStart={2} colEnd={6}>…image…</Layer>
    <Layer colStart={7} colEnd={13}>…text…</Layer>
  </Row>

  Side by side on desktop, stacked in source order on mobile.
  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { ROW_KEYS, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  /** space between children when they stack on mobile (default 2rem) */
  export let rowGap = undefined;
  export let minHeight = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  /** follow the in-view state (like .pt-fade) */
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle({ rowGap, minHeight, blend }, ROW_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-row {className}"
  class:pt-fade={fade}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
