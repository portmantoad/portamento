<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { ROW_KEYS, toStyle } from "../props.js";

  export let as = "div";
  export let rowGap = undefined;
  export let stackBelow = undefined;
  export let fullWidthBelow = undefined;
  export let height = undefined;
  export let minHeight = undefined;
  export let fluid = undefined;
  export let fluidFrom = undefined;
  export let fluidTo = undefined;
  export let blend = undefined;
  export let fade = false;
  export let flow = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = { rowGap, stackBelow, fullWidthBelow, minHeight, height, blend, fluid, fluidFrom, fluidTo };
  $: vars = toStyle(options, ROW_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-row {className}"
  class:pt-fade={fade}
  class:pt-row--flow={flow}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
