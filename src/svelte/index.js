// Svelte components and the anim action. Docs: README.md.
import { ANIM_KEYS, toVars } from "../props.js";

export { defineWidths } from "../props.js";
export { default as Layer } from "./Layer.svelte";
export { default as Section } from "./Section.svelte";
export { default as Group } from "./Group.svelte";
export { default as Row } from "./Row.svelte";
export { default as Anim } from "./Anim.svelte";
export { default as Text } from "./Text.svelte";
export { default as Filmstrip } from "./Filmstrip.svelte";
// use:filmstrip={{ src, frames: 7 }}: the same as <Filmstrip>, on any element
export { filmstrip } from "../filmstrip.js";
export { default as Grain } from "./Grain.svelte";
// use:grain={{ strength: 0.6 }}: the same as <Grain>, on any element
export { grain } from "../grain.js";
// use:text={{ size: "lg", lines: "pen" }}: the same as <Text>, on any element
export { text } from "../text-core.js";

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
