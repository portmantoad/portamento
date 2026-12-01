// React components for layout, frames, animation, and filmstrips.
// For Text and Surface, import from "portamento/react/text". Docs: README.md.
import { createElement, useEffect, useRef } from "react";
import { FILMSTRIP_KEYS, filmstrip } from "../filmstrip.js";
import {
  ANIM_KEYS,
  FRAME_KEYS,
  LAYER_ANIM_KEYS,
  LAYER_KEYS,
  ROW_KEYS,
  animChannels,
  checkLayerConflicts,
  hasMappedCols,
  observeSlowLayer,
  overlapClass,
  pick,
  slowParallaxMode,
  staticTransforms,
  toReactStyle,
} from "../props.js";

export { defineWidths } from "../props.js";

const cx = (...names) => names.filter(Boolean).join(" ");

export function Layer({
  as = "div",
  pinned = false,
  stretch = false,
  hang = false,
  snap = false,
  overlap = false,
  fade = false,
  className,
  style,
  children,
  ...props
}) {
  const [options, others] = pick({ ...props, hang }, LAYER_KEYS);
  const [animOptions, rest] = pick(others, LAYER_ANIM_KEYS);
  checkLayerConflicts({ ...options, ...animOptions });
  const animated = Object.values(animOptions).some((value) => value != null && value !== false);
  const channels = animated ? animChannels(animOptions) : undefined;
  const staticTf = staticTransforms(options);
  const mappedCols = hasMappedCols(options);
  const slowMode = slowParallaxMode(animOptions.parallax, pinned);
  const slowParallax = slowMode != null;
  const ref = useRef(null);
  useEffect(() => (slowParallax && ref.current ? observeSlowLayer(ref.current) : undefined), [slowParallax]);
  return createElement(
    as,
    {
      ...rest,
      ref,
      "data-pt-channels": channels,
      "data-pt-static": staticTf,
      "data-pt-mapped-cols": mappedCols ? "" : undefined,
      "data-pt-slow-parallax": slowMode ?? undefined,
      className: cx(
        "pt-layer",
        pinned && "pt-layer--pinned",
        hang === true && "pt-layer--hang",
        snap && "pt-layer--snap",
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

export function Frame({
  as = "section",
  scene = false,
  triggered = false,
  clip = false,
  progress = false,
  className,
  style,
  children,
  ...props
}) {
  const [options, rest] = pick(props, FRAME_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx(
        "pt-frame",
        scene && "pt-frame--scene",
        triggered && "pt-frame--triggered",
        clip && "pt-frame--clip",
        progress && "pt-progress",
        className,
      ),
      style: { ...toReactStyle(options, FRAME_KEYS), ...style },
    },
    children,
  );
}

export function Row({ as = "div", wrap = false, fade = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, ROW_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx("pt-row", wrap && "pt-row--wrap", fade && "pt-fade", className),
      style: { ...toReactStyle(options, ROW_KEYS), ...style },
    },
    children,
  );
}

export function Anim({ as = "div", fade = false, className, style, ...props }) {
  const [options, rest] = pick(props, ANIM_KEYS);
  return createElement(as, {
    ...rest,
    "data-pt-channels": animChannels(options),
    className: cx("pt-anim", fade && "pt-fade", className),
    style: { ...toReactStyle(options, ANIM_KEYS), ...style },
  });
}

export function anim(options) {
  const channels = animChannels(options);
  return {
    className: "pt-anim",
    ...(channels ? { "data-pt-channels": channels } : {}),
    style: toReactStyle(options, ANIM_KEYS),
  };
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
    if (last.current === key) return;
    last.current = key;
    handle.current?.update(options);
  }, [key]);
  return createElement(as, { ...rest, ref });
}
