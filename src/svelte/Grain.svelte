<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { GRAIN_KEYS, grain } from "../grain.js";
  import { pick } from "../props.js";

  export let as = "div";
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, GRAIN_KEYS);
</script>

<svelte:element this={as} class={className} {style} aria-hidden="true" use:grain={options} {...rest} />
