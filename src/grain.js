// Grain: film grain over the page or an element (grain.css draws and moves
// it). This sets an element up for it from options: <pt-grain>, the Svelte
// action and component and the React component all use it. Docs: README.md (Grain).

/** The options grain takes (attributes are kebab-case). */
export const GRAIN_KEYS = ["src", "size", "fps", "strength", "blend", "local"];

const isOn = (v) => v != null && v !== false && v !== "false";
const bare = (v) => typeof v === "number" || /^-?[\d.]+$/.test(String(v).trim());

/** The custom properties for these options. */
export function grainVars(o = {}) {
  const vars = {};
  const has = (v) => v != null && v !== "" && v !== false;
  if (has(o.size)) vars["--pt-grain-size"] = bare(o.size) ? `${o.size}px` : String(o.size);
  if (has(o.fps)) vars["--pt-grain-fps"] = String(o.fps);
  if (has(o.strength)) vars["--pt-grain-strength"] = String(o.strength);
  if (has(o.blend)) vars["--pt-grain-blend"] = String(o.blend);
  if (has(o.src) && typeof document !== "undefined") {
    const url = new URL(o.src, document.baseURI).href;
    vars["--pt-grain-src"] = `url("${url.replace(/"/g, '\\"')}")`;
  }
  return vars;
}

/** Makes `node` grain. Returns `update(options)` and `destroy()`. */
export function grain(node, options = {}) {
  let set = [];
  const apply = (o = {}) => {
    for (const name of set) node.style.removeProperty(name);
    set = [];
    for (const [name, value] of Object.entries(grainVars(o))) {
      node.style.setProperty(name, value);
      set.push(name);
    }
    node.classList.add("pt-grain");
    node.classList.toggle("pt-grain--local", isOn(o.local)); // (a bare attribute is "": on)
  };
  apply(options);
  return {
    update: apply,
    destroy() {
      for (const name of set) node.style.removeProperty(name);
      node.classList.remove("pt-grain", "pt-grain--local");
    },
  };
}
