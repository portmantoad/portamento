<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { GROUP_KEYS, toStyle } from "../props.js";

  export let as = "div";
  export let stackBelow = undefined;
  export let minHeight = undefined;
  export let fluid = undefined;
  export let fluidFrom = undefined;
  export let fluidTo = undefined;
  export let blend = undefined;
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = { stackBelow, minHeight, blend, fluid, fluidFrom, fluidTo };
  $: vars = toStyle(options, GROUP_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-group {className}"
  class:pt-fade={fade}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
