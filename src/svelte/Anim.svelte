<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { ANIM_KEYS, animChannels, pick, toStyle } from "../props.js";

  export let as = "div";
  export let sceneFade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, ANIM_KEYS);
  $: channels = animChannels(options);
  $: vars = toStyle(options, ANIM_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-anim {className}"
  class:pt-scene-fade={sceneFade}
  data-pt-channels={channels}
  style="{vars} {style}"
  {...rest}
>
  <slot />
</svelte:element>
