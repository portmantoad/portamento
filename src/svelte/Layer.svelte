<!--
  <Layer fixed colStart={2} colEnd={9} x={0.2}>…</Layer>

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { LAYER_KEYS, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  export let colStart = undefined;
  export let colEnd = undefined;
  export let mColStart = undefined;
  export let mColEnd = undefined;
  export let x = undefined;
  export let y = undefined;
  export let fixed = false;
  export let overlap = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle({ colStart, colEnd, mColStart, mColEnd, x, y }, LAYER_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-layer {className}"
  class:pt-layer--fixed={fixed}
  class:pt-layer--overlap={overlap}
  style="{vars} {style}"
  {...$$restProps}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
