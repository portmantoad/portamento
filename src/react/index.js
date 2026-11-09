/**
 * Optional React components. Plain JS with createElement, no build step.
 *
 *   <Section>
 *     <Layer pinned colStart={2} colEnd={9} alignX={0.2}>
 *       <Anim as="h1" parallax={0.4}>…</Anim>
 *     </Layer>
 *   </Section>
 *
 * Refs pass through to the DOM element (React 19 passes `ref` as a prop).
 *
 * Columns, alignment, minHeight and rowGap take width maps, values per
 * viewport width: `colStart={{ xs: 2, 900: 3, xl: 5 }}`. Those components
 * render a small <style> with the generated keyframes inside the element.
 */
import { createElement } from "react";
import {
  ANIM_KEYS,
  GROUP_KEYS,
  LAYER_KEYS,
  ROW_KEYS,
  SECTION_KEYS,
  overlapClass,
  pick,
  toReactStyle,
  widthMapStyles,
} from "../props.js";

const cx = (...names) => names.filter(Boolean).join(" ");

// The <style> holding an element's width-map keyframes, if it has any.
// A <style> doesn't render a box, so it's safe inside layers and rows.
function keyframesFor(options, keys) {
  const { css } = widthMapStyles(options, keys);
  return css ? createElement("style", { key: "pt-fluid" }, css) : null;
}

export function Layer({
  as = "div",
  pinned = false,
  overlap = false,
  fade = false,
  className,
  style,
  children,
  ...props
}) {
  const [options, rest] = pick(props, LAYER_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx(
        "pt-layer",
        pinned && "pt-layer--pinned",
        overlapClass(overlap),
        fade && "pt-fade",
        className,
      ),
      style: { ...toReactStyle(options, LAYER_KEYS), ...style },
    },
    keyframesFor(options, LAYER_KEYS),
    createElement("div", { className: "pt-layer__inner" }, children),
  );
}

export function Section({
  as = "section",
  timed = false,
  fade = false,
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
      className,
    ),
    style: { ...toReactStyle(options, SECTION_KEYS), ...style },
  });
}

export function Group({ as = "div", fade = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, GROUP_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx("pt-group", fade && "pt-fade", className),
      style: { ...toReactStyle(options, GROUP_KEYS), ...style },
    },
    keyframesFor(options, GROUP_KEYS),
    ...[children].flat(),
  );
}

export function Row({ as = "div", fade = false, className, style, children, ...props }) {
  const [options, rest] = pick(props, ROW_KEYS);
  return createElement(
    as,
    {
      ...rest,
      className: cx("pt-row", fade && "pt-fade", className),
      style: { ...toReactStyle(options, ROW_KEYS), ...style },
    },
    keyframesFor(options, ROW_KEYS),
    ...[children].flat(),
  );
}

/**
 * Any element with scroll animation:
 * `<Anim as="p" xStart="-30vw" opacityStart={0} range="entry">`
 */
export function Anim({ as = "div", fade = false, className, style, ...props }) {
  const [options, rest] = pick(props, ANIM_KEYS);
  return createElement(as, {
    ...rest,
    className: cx("pt-anim", fade && "pt-fade", className),
    style: { ...toReactStyle(options, ANIM_KEYS), ...style },
  });
}

/**
 * For when you'd rather not add a wrapper component:
 * `<img {...anim({ parallax: 1.3 })} />`. Merge your own className and style
 * yourself if you have them.
 */
export function anim(options) {
  return { className: "pt-anim", style: toReactStyle(options, ANIM_KEYS) };
}
