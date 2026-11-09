<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { GROUP_KEYS, toStyle } from "../props.js";

  export let as = "div";
  export let stackBelow = undefined;
  export let fullWidthBelow = undefined;
  export let progress = false;
  export let minHeight = undefined;
  export let height = undefined;
  export let widthKeyframes = undefined;
  export let widthKeyframesFrom = undefined;
  export let widthKeyframesTo = undefined;
  export let blend = undefined;
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = { stackBelow, fullWidthBelow, minHeight, height, blend, widthKeyframes, widthKeyframesFrom, widthKeyframesTo };
  $: vars = toStyle(options, GROUP_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-group {className}"
  class:pt-fade={fade}
  class:pt-progress={progress}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
