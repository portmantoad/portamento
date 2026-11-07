import { ANIM_KEYS, toVars } from "../props.js";

export { default as Layer } from "./Layer.svelte";
export { default as Section } from "./Section.svelte";
export { default as Group } from "./Group.svelte";
export { default as Row } from "./Row.svelte";
export { default as Anim } from "./Anim.svelte";

/**
 * Svelte action: `<h1 use:anim={{ parallax: 0.4, xStart: "-30vw" }}>`
 *
 * Adds the `pt-anim` class and sets the matching `--pt-*` properties.
 * Updates when the options change and cleans up on destroy.
 *
 * @param {HTMLElement} node
 * @param {Record<string, string | number | null | undefined>} [options]
 */
export function anim(node, options = {}) {
  let applied = [];

  function apply(next = {}) {
    for (const name of applied) node.style.removeProperty(name);
    applied = [];
    for (const [name, value] of Object.entries(toVars(next, ANIM_KEYS))) {
      node.style.setProperty(name, value);
      applied.push(name);
    }
  }

  node.classList.add("pt-anim");
  apply(options);

  return {
    update: apply,
    destroy() {
      apply({});
      node.classList.remove("pt-anim");
    },
  };
}
