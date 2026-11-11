<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { pick } from "../props.js";
  import { TEXT_KEYS, text } from "../text-core.js";

  export let as = "div";
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, TEXT_KEYS);
</script>

<svelte:element this={as} class={className} {style} use:text={options} {...rest}>
  <slot />
</svelte:element>
