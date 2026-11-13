// React components. Docs: README.md.
import { createElement, useEffect, useRef } from "react";
import { TEXT_KEYS, text } from "../text-core.js";
import { FILMSTRIP_KEYS, filmstrip } from "../filmstrip.js";
import { GRAIN_KEYS, grain } from "../grain.js";
import {
  ANIM_KEYS,
  GROUP_KEYS,
  LAYER_ANIM_KEYS,
  LAYER_KEYS,
  ROW_KEYS,
  SECTION_KEYS,
  overlapClass,
  pick,
  toReactStyle,
} from "../props.js";

export { defineWidths } from "../props.js";

const cx = (...names) => names.filter(Boolean).join(" ");

export function Layer({
  as = "div",
  pinned = false,
  stretch = false,
  bleed = false,
  overlap = false,
  fade = false,
  className,
  style,
  children,
  ...props
}) {
  const [options, others] = pick({ ...props, bleed }, LAYER_KEYS);
  // animation options (xStart, parallax, …) animate the layer itself
  const [animOptions, rest] = pick(others, LAYER_ANIM_KEYS);
  const animated = Object.values(animOptions).some((value) => value != null && value !== false);
  return createElement(
    as,
    {
      ...rest,
      className: cx(
        "pt-layer",
        pinned && "pt-layer--pinned",
        bleed === true && "pt-layer--bleed",
        stretch && "pt-layer--stretch",
        animated && "pt-anim",
        overlapClass(overlap),
        fade && "pt-fade",
        className,
      ),
      style: { ...toReactStyle(options, LAYER_KEYS), ...toReactStyle(animOptions, LAYER_ANIM_KEYS), ...style },
    },
    createElement("div", { className: "pt-layer__inner" }, children),
  );
}

export function Section({
  as = "section",
  timed = false,
  fade = false,
  progress = false,
  className,
  style,
  ...props
}) {
  const [options, rest] = pick(props, SECTION_KEYS);
  return createElement(as, {
    ...rest,
    className: cx(
      "pt-section",
      timed && "pt-section--timed",
      fade && "pt-fade",
      progress && "pt-progress",
      className,
    ),
    style: { ...toReactStyle(options, SECTION_KEYS), ...style },
  });
}

export function Group({ as = "div", fade = false, progress = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, GROUP_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx("pt-group", fade && "pt-fade", progress && "pt-progress", className),
      style: { ...toReactStyle(options, GROUP_KEYS), ...style },
    },
    children,
  );
}

export function Row({ as = "div", fade = false, flow = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, ROW_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx("pt-row", fade && "pt-fade", flow && "pt-row--flow", className),
      style: { ...toReactStyle(options, ROW_KEYS), ...style },
    },
    children,
  );
}

export function Anim({ as = "div", fade = false, className, style, ...props }) {
  const [options, rest] = pick(props, ANIM_KEYS);
  return createElement(as, {
    ...rest,
    className: cx("pt-anim", fade && "pt-fade", className),
    style: { ...toReactStyle(options, ANIM_KEYS), ...style },
  });
}

export function anim(options) {
  return { className: "pt-anim", style: toReactStyle(options, ANIM_KEYS) };
}

// Text on the type scale, with strokes behind its lines: text() on the
// element once it's in the page, updated when the options change.
export function Text({ as = "div", children, ...props }) {
  const [options, rest] = pick(props, TEXT_KEYS);
  const ref = useRef(null);
  const handle = useRef(null);
  const key = JSON.stringify(options);
  const last = useRef(key);
  useEffect(() => {
    handle.current = text(ref.current, options);
    return () => {
      handle.current.destroy();
      handle.current = null;
    };
  }, []);
  useEffect(() => {
    if (last.current === key) return; // set up with these already
    last.current = key;
    handle.current?.update(options);
  }, [key]);
  return createElement(as, { ...rest, ref }, children);
}

/** A short animation from one image of stacked frames (see <pt-filmstrip>). */
export function Filmstrip({ as = "div", ...props }) {
  const [options, rest] = pick(props, FILMSTRIP_KEYS);
  const ref = useRef(null);
  const handle = useRef(null);
  const key = JSON.stringify(options);
  const last = useRef(key);
  useEffect(() => {
    handle.current = filmstrip(ref.current, options);
    return () => {
      handle.current.destroy();
      handle.current = null;
    };
  }, []);
  useEffect(() => {
    if (last.current === key) return; // set up with these already
    last.current = key;
    handle.current?.update(options);
  }, [key]);
  return createElement(as, { ...rest, ref });
}

/** Film grain over the page, or with `local` its positioned parent (see <pt-grain>). */
export function Grain({ as = "div", ...props }) {
  const [options, rest] = pick(props, GRAIN_KEYS);
  const ref = useRef(null);
  const handle = useRef(null);
  const key = JSON.stringify(options);
  const last = useRef(key);
  useEffect(() => {
    handle.current = grain(ref.current, options);
    return () => {
      handle.current.destroy();
      handle.current = null;
    };
  }, []);
  useEffect(() => {
    if (last.current === key) return; // set up with these already
    last.current = key;
    handle.current?.update(options);
  }, [key]);
  return createElement(as, { "aria-hidden": true, ...rest, ref });
}
