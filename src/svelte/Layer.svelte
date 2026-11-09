<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { LAYER_ANIM_KEYS, LAYER_KEYS, overlapClass, pick, toStyle } from "../props.js";

  export let as = "div";
  export let colStart = undefined;
  export let colEnd = undefined;
  export let alignX = undefined;
  export let alignY = undefined;
  export let translateX = undefined;
  export let translateY = undefined;
  export let rotate = undefined;
  export let scale = undefined;
  export let widthKeyframes = undefined;
  export let widthKeyframesFrom = undefined;
  export let widthKeyframesTo = undefined;
  export let fadeDuration = undefined;
  export let minHeight = undefined;
  export let height = undefined;
  export let blend = undefined;
  export let pinned = false;
  export let stretch = false;
  export let bleed = false;
  export let overlap = false;
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = {
    colStart, colEnd, alignX, alignY, translateX, translateY, rotate, scale, bleed,
    fadeDuration, widthKeyframes, widthKeyframesFrom, widthKeyframesTo,
    minHeight, height, blend,
  };
  // animation options (xStart, parallax, …) animate the layer itself
  $: [animOptions, rest] = pick($$restProps, LAYER_ANIM_KEYS);
  $: animated = Object.values(animOptions).some((value) => value != null && value !== false);
  $: vars = toStyle(options, LAYER_KEYS) + " " + toStyle(animOptions, LAYER_ANIM_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-layer {overlapClass(overlap)} {className}"
  class:pt-layer--pinned={pinned}
  class:pt-layer--bleed={bleed === true}
  class:pt-layer--stretch={stretch}
  class:pt-fade={fade}
  class:pt-anim={animated}
  style="{vars} {style}"
  {...rest}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
