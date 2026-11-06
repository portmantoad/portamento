<!--
  <Group>…</Group>

  Written in Svelte 4 syntax on purpose, so it works in Svelte 4 and 5.
-->
<script>
  /** @type {keyof HTMLElementTagNameMap} */
  export let as = "div";
  let className = "";
  export { className as class };
</script>

<svelte:element this={as} class="pt-group {className}" {...$$restProps}>
  <slot />
</svelte:element>
