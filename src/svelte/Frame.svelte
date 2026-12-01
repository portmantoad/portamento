<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { FRAME_KEYS, toStyle } from "../props.js";

  export let as = "section";
  export let scene = false;
  export let triggered = false;
  export let clip = false;
  export let progress = false;
  export let fadeDistance = undefined;
  export let fadeDuration = undefined;
  export let enterAt = undefined;
  export let exitAt = undefined;
  export let stackBelow = undefined;
  export let fullWidthBelow = undefined;
  export let minHeight = undefined;
  export let height = undefined;
  export let blend = undefined;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = {
    fadeDistance, fadeDuration, enterAt, exitAt,
    stackBelow, fullWidthBelow, minHeight, height, blend,
  };
  $: vars = toStyle(options, FRAME_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-frame {className}"
  class:pt-frame--scene={scene}
  class:pt-frame--triggered={triggered}
  class:pt-frame--clip={clip}
  class:pt-progress={progress}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
