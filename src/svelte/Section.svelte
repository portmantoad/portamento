<!--
  <Section timed fadeDuration="1.5s" triggerInset="25dvh">…</Section>

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  import { SECTION_KEYS, toStyle } from "../props.js";

  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "section";
  export let timed = false;
  export let fadeDistance = undefined;
  export let fadeDuration = undefined;
  export let triggerInset = undefined;
  export let minHeight = undefined;
  /** mix-blend-mode, e.g. "multiply" */
  export let blend = undefined;
  let className = "";
  export { className as class };
  export let style = "";

  $: vars = toStyle(
    { fadeDistance, fadeDuration, triggerInset, minHeight, blend },
    SECTION_KEYS,
  );
</script>

<svelte:element
  this={as}
  class="pt-section {className}"
  class:pt-section--timed={timed}
  style="{vars} {style}"
  {...$$restProps}
>
  <slot />
</svelte:element>
