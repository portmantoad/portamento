// React components for layout, scenes, animation, and filmstrips.
// For Text and Surface, import from "portamento/react/text". Docs: README.md.
import { createElement, useEffect, useRef } from "react";
import { FILMSTRIP_KEYS, filmstrip } from "../filmstrip.js";
import {
  ANIM_KEYS,
  FRAME_KEYS,
  GRID_KEYS,
  LAYER_ANIM_KEYS,
  LAYER_KEYS,
  ROW_KEYS,
  SCENE_KEYS,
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
  overlap = false,
  sceneFade = false,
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
      "data-pt-width-keyframes": options.widthKeyframes ? "" : undefined,
      "data-pt-slow-parallax": slowMode ?? undefined,
      className: cx(
        "pt-layer",
        pinned && "pt-layer--pinned",
        hang === true && "pt-layer--hang",
        stretch && "pt-layer--stretch",
        animated && "pt-anim",
        overlapClass(overlap),
        sceneFade && "pt-scene-fade",
        className,
      ),
      style: { ...toReactStyle(options, LAYER_KEYS), ...toReactStyle(animOptions, LAYER_ANIM_KEYS), ...style },
    },
    createElement("div", { className: "pt-layer__inner" }, children),
  );
}

export function Scene({
  as = "section",
  triggered = false,
  clip = false,
  sceneFade = false,
  progress = false,
  className,
  style,
  ...props
}) {
  const [options, rest] = pick(props, SCENE_KEYS);
  return createElement(as, {
    ...rest,
    className: cx(
      "pt-scene",
      triggered && "pt-scene--triggered",
      clip && "pt-scene--clip",
      sceneFade && "pt-scene-fade",
      progress && "pt-progress",
      className,
    ),
    style: { ...toReactStyle(options, SCENE_KEYS), ...style },
  });
}

export function Frame({ as = "div", clip = false, sceneFade = false, progress = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, FRAME_KEYS);
  return createElement(
    as,
    {
      ...rest,
      "data-pt-width-keyframes": options.widthKeyframes ? "" : undefined,
      className: cx("pt-frame", clip && "pt-frame--clip", sceneFade && "pt-scene-fade", progress && "pt-progress", className),
      style: { ...toReactStyle(options, FRAME_KEYS), ...style },
    },
    children,
  );
}

export function Row({ as = "div", sceneFade = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, ROW_KEYS);
  return createElement(
    as,
    {
      ...rest,
      "data-pt-width-keyframes": options.widthKeyframes ? "" : undefined,
      className: cx("pt-row", sceneFade && "pt-scene-fade", className),
      style: { ...toReactStyle(options, ROW_KEYS), ...style },
    },
    children,
  );
}

export function Grid({ as = "div", sceneFade = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, GRID_KEYS);
  return createElement(
    as,
    {
      ...rest,
      "data-pt-width-keyframes": options.widthKeyframes ? "" : undefined,
      className: cx("pt-grid", sceneFade && "pt-scene-fade", className),
      style: { ...toReactStyle(options, GRID_KEYS), ...style },
    },
    children,
  );
}

export function Anim({ as = "div", sceneFade = false, className, style, ...props }) {
  const [options, rest] = pick(props, ANIM_KEYS);
  return createElement(as, {
    ...rest,
    "data-pt-channels": animChannels(options),
    className: cx("pt-anim", sceneFade && "pt-scene-fade", className),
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
