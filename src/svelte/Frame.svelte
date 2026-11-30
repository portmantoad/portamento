<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { FRAME_KEYS, toStyle } from "../props.js";

  export let as = "div";
  export let clip = false;
  export let stackBelow = undefined;
  export let fullWidthBelow = undefined;
  export let progress = false;
  export let minHeight = undefined;
  export let height = undefined;
  export let widthKeyframes = undefined;
  export let widthKeyframesFrom = undefined;
  export let widthKeyframesTo = undefined;
  export let blend = undefined;
  export let sceneFade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = { stackBelow, fullWidthBelow, minHeight, height, blend, widthKeyframes, widthKeyframesFrom, widthKeyframesTo };
  $: vars = toStyle(options, FRAME_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-frame {className}"
  class:pt-scene-fade={sceneFade}
  class:pt-frame--clip={clip}
  class:pt-progress={progress}
  data-pt-width-keyframes={widthKeyframes ? "" : undefined}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
