<!--
  <Group minHeight="80lvh">…</Group>

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { GROUP_KEYS, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  /** below this viewport width, overlap layers drop into the flow, e.g. "700px" */
  export let stackBelow = undefined;
  export let minHeight = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  /** follow the in-view state (like .pt-fade) */
  export let fade = false;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle({ stackBelow, minHeight, blend }, GROUP_KEYS);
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
