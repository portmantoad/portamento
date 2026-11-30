// React Text and Surface components (separate entrypoint so layout/motion
// bundles never pull in canvas/surface generators). Docs: README.md.
import { createElement, useEffect, useRef } from "react";
import { SURFACE_KEYS, TEXT_KEYS, surface, text } from "../text-core.js";
import { pick } from "../props.js";

export { text, surface } from "../text-core.js";
export { BUILT_IN_PACKS, setPackBase } from "../packs.js";
export { inkFilter } from "../ink.js";

function makeComponent(keys, mountFn) {
  return function Component({ as = "div", children, ...props }) {
    const [options, rest] = pick(props, keys);
    const ref = useRef(null);
    const handle = useRef(null);
    const key = JSON.stringify(options);
    const last = useRef(key);
    useEffect(() => {
      handle.current = mountFn(ref.current, options);
      return () => {
        handle.current.destroy();
        handle.current = null;
      };
    }, []);
    useEffect(() => {
      if (last.current === key) return;
      last.current = key;
      handle.current?.update(options);
    }, [key]);
    return createElement(as, { ...rest, ref }, children);
  };
}

export const Text = makeComponent(TEXT_KEYS, text);
export const Surface = makeComponent(SURFACE_KEYS, surface);
