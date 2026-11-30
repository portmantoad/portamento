<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { pick } from "../props.js";
  import { SURFACE_KEYS, surface } from "../text-core.js";

  export let as = "div";
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, SURFACE_KEYS);
</script>

<svelte:element this={as} class={className} {style} use:surface={options} {...rest}>
  <slot />
</svelte:element>
