// Svelte components and actions for layout, scenes, animation, and filmstrips.
// For Text and Surface, import from "portamento/svelte/text". Docs: README.md.
import { ANIM_KEYS, animChannels, toVars } from "../props.js";

export { defineWidths } from "../props.js";
export { default as Layer } from "./Layer.svelte";
export { default as Scene } from "./Scene.svelte";
export { default as Frame } from "./Frame.svelte";
export { default as Row } from "./Row.svelte";
export { default as Grid } from "./Grid.svelte";
export { default as Anim } from "./Anim.svelte";
export { default as Filmstrip } from "./Filmstrip.svelte";
export { filmstrip } from "../filmstrip.js";

export function anim(node, options = {}) {
  let applied = [];

  function apply(next = {}) {
    for (const name of applied) node.style.removeProperty(name);
    applied = [];
    for (const [name, value] of Object.entries(toVars(next, ANIM_KEYS))) {
      node.style.setProperty(name, value);
      applied.push(name);
    }
    const channels = animChannels(next);
    if (channels) node.setAttribute("data-pt-channels", channels);
    else node.removeAttribute("data-pt-channels");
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
