<!--
  <Anim as="h1" parallax={0.4} xStart="-30vw" opacityStart={0}>…</Anim>

  Any element with scroll animation. Takes the .pt-anim options as props
  (the same ones `use:anim` takes); anything else passes through to the
  element. Use `use:anim` instead when you'd rather not add a component.

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { ANIM_KEYS, pick, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, ANIM_KEYS);
  $: vars = toStyle(options, ANIM_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-anim {className}"
  class:pt-fade={fade}
  style="{vars} {style}"
  {...rest}
>
  <slot />
</svelte:element>
