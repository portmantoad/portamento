<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { SECTION_KEYS, toStyle } from "../props.js";

  export let as = "section";
  export let timed = false;
  export let fadeDistance = undefined;
  export let fadeDuration = undefined;
  export let triggerInset = undefined;
  export let stackBelow = undefined;
  export let minHeight = undefined;
  export let blend = undefined;
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle(
    { fadeDistance, fadeDuration, triggerInset, stackBelow, minHeight, blend },
    SECTION_KEYS,
  );
</script>

<svelte:element
  this={as}
  class="pt-section {className}"
  class:pt-fade={fade}
  class:pt-section--timed={timed}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
