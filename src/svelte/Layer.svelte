<!--
  <Layer fixed colStart={2} colEnd={9} x={0.2} mY={0} minHeight="80lvh" blend="multiply">…</Layer>
  overlap: true, or "desktop" / "mobile" to overlap on one side of 900px only.

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { LAYER_KEYS, overlapClass, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  export let colStart = undefined;
  export let colEnd = undefined;
  export let mColStart = undefined;
  export let mColEnd = undefined;
  export let x = undefined;
  export let y = undefined;
  export let mX = undefined;
  export let mY = undefined;
  export let minHeight = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  export let fixed = false;
  /** @type {boolean | "desktop" | "mobile"} */
  export let overlap = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle(
    { colStart, colEnd, mColStart, mColEnd, x, y, mX, mY, minHeight, blend },
    LAYER_KEYS,
  );
</script>

<svelte:element
  this={as}
  class="pt-layer {overlapClass(overlap)} {className}"
  class:pt-layer--fixed={fixed}
  style="{vars} {style}"
  {...$$restProps}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
