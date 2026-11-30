// Svelte Text and Surface components and actions (separate entrypoint so
// layout/motion bundles never pull in canvas/surface generators). Docs: README.md.
export { default as Text } from "./Text.svelte";
export { default as Surface } from "./Surface.svelte";
export { text, surface } from "../text-core.js";
export { BUILT_IN_PACKS, setPackBase } from "../packs.js";
export { inkFilter } from "../ink.js";
