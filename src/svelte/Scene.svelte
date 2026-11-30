<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { SCENE_KEYS, toStyle } from "../props.js";

  export let as = "section";
  export let triggered = false;
  export let clip = false;
  export let fadeDistance = undefined;
  export let fadeDuration = undefined;
  export let enterAt = undefined;
  export let exitAt = undefined;
  export let stackBelow = undefined;
  export let fullWidthBelow = undefined;
  export let progress = false;
  export let minHeight = undefined;
  export let height = undefined;
  export let blend = undefined;
  export let sceneFade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle(
    { fadeDistance, fadeDuration, enterAt, exitAt, stackBelow, fullWidthBelow, minHeight, height, blend },
    SCENE_KEYS,
  );
</script>

<svelte:element
  this={as}
  class="pt-scene {className}"
  class:pt-scene-fade={sceneFade}
  class:pt-scene--triggered={triggered}
  class:pt-scene--clip={clip}
  class:pt-progress={progress}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
