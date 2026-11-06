<!--
  <Section fadeDistance="20dvh">…</Section>

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { SECTION_KEYS, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "section";
  export let fadeDistance = undefined;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle({ fadeDistance }, SECTION_KEYS);
</script>

<svelte:element
  this={as}
  class="pt-section {className}"
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
