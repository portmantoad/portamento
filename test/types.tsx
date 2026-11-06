// Type-checked with `npm run typecheck`. Valid usage must compile, and every
// line marked as an expected error must really be one, or tsc fails.
import { Layer, Section, Group, Anim, anim } from "portamento/react";
import * as Svelte from "portamento/svelte";
import { initScrollFallback } from "portamento/fallback";
import "portamento/elements";

export const ok = (
  <Section timed fadeDuration="1.5s" triggerInset="25dvh" minHeight={400} blend="multiply">
    <Layer pinned colStart={2} colEnd={9} alignX={0.2} alignYMobile={0.8} overlap="desktop" fade data-x="1">
      <Anim as="h1" parallax={0.4} xStart="-30vw" opacityStart={0} range="entry" composition="replace">
        hi
      </Anim>
      <img alt="" {...anim({ parallax: 1.3, filterEnd: "blur(2px)" })} />
    </Layer>
    <Group fade minHeight="80lvh" />
  </Section>
);

// @ts-expect-error pinned is a boolean
export const bad1 = <Layer pinned="yes" />;
// @ts-expect-error overlap only accepts true/false/"desktop"/"mobile"
export const bad2 = <Layer overlap="tablet" />;
// @ts-expect-error old name: x was renamed to alignX
export const bad3 = <Layer x={0.2} />;
// @ts-expect-error not a blend mode
export const bad4 = <Group blend="sparkly" />;
// @ts-expect-error composition only takes add/replace/accumulate
export const bad5 = anim({ composition: "multiply" });

const layerProps: Svelte.LayerProps = { pinned: true, colStartMobile: 3, alignX: 0, blend: "screen", fade: true };
// @ts-expect-error old name: fixed was renamed to pinned
const badSvelte: Svelte.LayerProps = { fixed: true };
declare const node: HTMLElement;
Svelte.anim(node, { parallax: 0.4, opacityStart: 0 });

const stop: () => void = initScrollFallback({ rootMargin: "-25% 0px" });
const el: HTMLElement = document.createElement("pt-layer");
export { layerProps, badSvelte, stop, el };
