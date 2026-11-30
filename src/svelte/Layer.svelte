<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import {
    LAYER_ANIM_KEYS, LAYER_KEYS,
    animChannels, checkLayerConflicts, hasMappedCols, observeSlowLayer, overlapClass, pick, slowParallaxMode, staticTransforms, toStyle,
  } from "../props.js";

  export let as = "div";
  export let cols = undefined;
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
  export let hang = false;
  export let overlap = false;
  export let sceneFade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: options = {
    cols, colStart, colEnd, alignX, alignY, translateX, translateY, rotate, scale, hang,
    fadeDuration, widthKeyframes, widthKeyframesFrom, widthKeyframesTo,
    minHeight, height, blend,
  };
  $: [animOptions, rest] = pick($$restProps, LAYER_ANIM_KEYS);
  $: checkLayerConflicts({ ...options, ...animOptions });
  $: animated = Object.values(animOptions).some((value) => value != null && value !== false);
  $: channels = animated ? animChannels(animOptions) : undefined;
  $: staticTf = staticTransforms(options);
  $: mappedCols = hasMappedCols(options);
  $: slowMode = slowParallaxMode(animOptions.parallax, pinned);
  $: slowParallax = slowMode != null;
  $: vars = toStyle(options, LAYER_KEYS) + " " + toStyle(animOptions, LAYER_ANIM_KEYS);

  function slowSlot(node, active) {
    let stop = active ? observeSlowLayer(node) : null;
    return {
      update(next) {
        if (next && !stop) stop = observeSlowLayer(node);
        else if (!next && stop) { stop(); stop = null; }
      },
      destroy() { stop?.(); },
    };
  }
</script>

<svelte:element
  this={as}
  use:slowSlot={slowParallax}
  class="pt-layer {overlapClass(overlap)} {className}"
  class:pt-layer--pinned={pinned}
  class:pt-layer--hang={hang === true}
  class:pt-layer--stretch={stretch}
  class:pt-scene-fade={sceneFade}
  class:pt-anim={animated}
  data-pt-channels={channels}
  data-pt-static={staticTf}
  data-pt-mapped-cols={mappedCols ? "" : undefined}
  data-pt-width-keyframes={widthKeyframes ? "" : undefined}
  data-pt-slow-parallax={slowMode ?? undefined}
  style="{vars} {style}"
  {...rest}
>
  <div class="pt-layer__inner"><slot /></div>
</svelte:element>
