<!-- Svelte 4 syntax on purpose, so it works in Svelte 4 and 5. -->
<script>
  import { FILMSTRIP_KEYS, filmstrip } from "../filmstrip.js";
  import { pick } from "../props.js";

  export let as = "div";
  let className = "";
  export { className as class };
  export let style = "";

  $: [options, rest] = pick($$restProps, FILMSTRIP_KEYS);
</script>

<svelte:element this={as} class={className} {style} use:filmstrip={options} {...rest} />
