// Type-checked with `npm run typecheck`. Valid usage must compile, and every
// line marked as an expected error must really be one, or tsc fails.
import { Layer, Section, Group, Row, Anim, anim, defineWidths } from "portamento/react";
import * as Svelte from "portamento/svelte";
import { initScrollFallback } from "portamento/fallback";
import { keepPlaceOnResize } from "portamento/anchor";
import { showMarkers } from "portamento/markers";
import { imageStrokes, packStrokes, strokeText, type Stroke } from "portamento/strokes";
import { inkFilter, text, TEXT_KEYS } from "portamento/text";
import { Text } from "portamento/react";
import { defineWidths as defineElementWidths, filmstrip, grain, grainVars } from "portamento/elements";
import { Filmstrip, Grain } from "portamento/react";

defineWidths({ phone: 700 });
defineElementWidths({ tablet: 1000 });

export const ok = (
  <Section timed progress fadeDuration="1.5s" triggerInset="25dvh" minHeight={{ xs: 400, xl: "120lvh" }} blend="multiply">
    <Layer pinned colStart={2} colEnd={9} alignX={0.2} alignY={{ xs: 0.8, xl: 0.3 }} overlap fade fadeDuration="2s" height="phone:60lvh phone:max(75lvh, 38rem)" data-x="1">
      <Anim as="h1" parallax={0.4} xStart="-30vw" opacityStart={0} range="entry" composition="replace">
        hi
      </Anim>
      <img alt="" {...anim({ parallax: 1.3, filterEnd: "blur(2px)" })} />
      <Anim opacityStart={0} opacityHold={1} opacityEnd={0} xHold="0px" filterHold="none" />
      <Anim xStart={{ xs: "-10vw", xl: "-30vw" }} parallax="xs:1 lg:1.4" scaleEnd={{ md: 0.8 }} />
      <Layer widthKeyframes="hero-cols" widthKeyframesFrom="320px" widthKeyframesTo="1440px" />
      <Layer colStart={1} colEnd={14} translateX="700:70% 700:0%" translateY="-2rem" rotate="xs:-4deg md:0deg" scale={0.9} />
      <Layer bleed colStart={1} colEnd={9} alignX={1} />
      <Layer overlap stretch colStart={{ phone: 1, 700.5: 2 }} height={400} />
      <Layer pinned sectionParallax={1.2} xStart="-10vw" range="entry" opacityStart={0} />
      <Layer bleed="700:1 700:0" colStart={1} colEnd={11} alignX={1} />
      <Anim opacityHold={0.8} inRange="cover 0% cover 20%" outRange="cover 30% cover 50%" inEase="ease-out" outEase="ease-in" />
    </Layer>
    <Group fade progress fullWidthBelow="900.02px" minHeight={{ xs: 300, xl: "80lvh" }} stackBelow="700px" />
    <Row rowGap={{ xs: "1rem", "2xl": "3rem" }} minHeight={300} flow>
      <Layer colStart={8} colEnd={13} alignY={0} />
      <Layer colStart={{ xs: 3, 900: 2 }} colEnd={7} alignX="xs:.5 xl:0" />
    </Row>
  </Section>
);

// @ts-expect-error pinned is a boolean
export const bad1 = <Layer pinned="yes" />;
// @ts-expect-error overlap is on or off; stackBelow on the group drops it into the flow
export const bad2 = <Layer overlap="desktop" />;
// @ts-expect-error old name: x was renamed to alignX
export const bad3 = <Layer x={0.2} />;
// @ts-expect-error not a blend mode
export const bad4 = <Group blend="sparkly" />;
// @ts-expect-error stackBelow is a CSS length string
export const bad7 = <Section stackBelow={700} />;
// @ts-expect-error rowGap is a CSS length string
export const bad6 = <Row rowGap={false} />;
// @ts-expect-error the -mobile options were replaced by width maps
export const bad8 = <Layer colStartMobile={3} />;
// @ts-expect-error layers animate with the same options as Anim, so typos fail
export const bad12 = <Layer xStrat="10vw" />;
// @ts-expect-error progress is a boolean
export const bad13 = <Section progress="yes" />;
// @ts-expect-error stretch is a boolean
export const bad9 = <Layer stretch="yes" />;
// @ts-expect-error sections run their own animations, so no width keyframes
export const bad10 = <Section widthKeyframes="hero" />;
// @ts-expect-error filters aren't numbers, so no width maps
export const bad11 = <Anim filterStart={{ xs: "blur(2px)" }} />;
// @ts-expect-error composition only takes add/replace/accumulate
export const bad5 = anim({ composition: "multiply" });

const rowProps: Svelte.RowProps = { rowGap: "1rem", fade: true };
const layerProps: Svelte.LayerProps = { pinned: true, colStart: { sm: 2, lg: 4 }, alignX: 0, blend: "screen", fade: true };
// @ts-expect-error old name: fixed was renamed to pinned
const badSvelte: Svelte.LayerProps = { fixed: true };
declare const node: HTMLElement;
Svelte.anim(node, { parallax: 0.4, opacityStart: 0 });

const stop: () => void = initScrollFallback({ rootMargin: "-25% 0px" });
const stopKeeping: () => void = keepPlaceOnResize();
const el: HTMLElement = document.createElement("pt-layer");
const row: HTMLElement = document.createElement("pt-row");
const ptAnim: HTMLElement = document.createElement("pt-anim");
export { rowProps, layerProps, badSvelte, stop, stopKeeping, el, row, ptAnim };

const stopMarkers: () => void = showMarkers({ root: document });
stopMarkers();
// @ts-expect-error root is a node, not a selector
showMarkers({ root: ".page" });

declare const painted: Stroke[];
const fromPack = packStrokes("strokes/inkwash/", { color: "#fd0" });
const fromImages = imageStrokes(["a.png", { src: "b.png", cap: 0.2 }]);
const unstroke: () => void = strokeText(document.body, { strokes: painted, reveal: "fade", avoid: 4 });
strokeText(document.body, { strokes: painted, reveal: false, clipText: false });
strokeText(document.body, { strokes: painted, padX: "auto", padY: 0.3, stagger: 2 });
strokeText(document.body, { strokes: painted, grid: "0.25rem" });
strokeText(document.body, { strokes: painted, grid: 4 });
// @ts-expect-error padY is touch or a number
strokeText(document.body, { strokes: painted, padY: "auto" });
unstroke();
// @ts-expect-error a reveal is wipe, fade or false
strokeText(document.body, { strokes: painted, reveal: "draw" });
// @ts-expect-error strokes are required
strokeText(document.body, {});
export { fromPack, fromImages };

const handle = text(document.body, { size: "lg", lines: "pen", reveal: "fade", stagger: 1.5, leading: "+2" });
handle.update({ size: "xl", lines: "pack:strokes/inkwash/" });
handle.update({ box: "paper", paper: "kraft", edge: "cut", pad: "lg" });
handle.update({ size: "5xl", ink: true });
handle.update({ lines: "tape", ink: 1.5 });
document.body.style.filter = inkFilter(18, 0.5);
// @ts-expect-error ink is on, off or a strength
handle.update({ ink: "heavy" });
// @ts-expect-error packs aren't boxes
handle.update({ box: "marker" });
handle.destroy();
// @ts-expect-error not a step of the scale
text(document.body, { size: "huge" });
const ptText: HTMLElement = document.createElement("pt-text");
const keys: readonly string[] = TEXT_KEYS;
const stopped = strokeText(document.body, { strokes: painted, before: async () => [] });
const settledP: Promise<void> = stopped.ready;
const reactText = <Text as="p" size="lg" lines="watercolor" color="#fd0" className="poem">a line</Text>;
export { ptText, keys, settledP, reactText };

const film = filmstrip(document.body, { src: "train.jpg", frames: 7, fps: 12, fit: "cover", focusX: 0.3 });
film.update({ src: "train.jpg", frames: 7, scrub: true, loops: 3 });
film.update({ src: "snow.jpg", frames: 5, shuffle: true });
film.update({ src: "snow.jpg", frames: 5, shuffle: 4 });
film.destroy();
// @ts-expect-error fit is contain or cover
filmstrip(document.body, { fit: "fill" });
const reactFilm = <Filmstrip src="train.jpg" frames={7} fps={10} className="train" />;
const filmEl: HTMLElement = document.createElement("pt-filmstrip");
export { reactFilm, filmEl };

const noise = grain(document.body, { strength: 0.5, fps: 12, size: 128, blend: "soft-light" });
noise.update({ src: "dust.webp", size: "8rem", local: true });
noise.destroy();
const noiseVars: Record<string, string> = grainVars({ fps: 8 });
// @ts-expect-error local is a switch
grain(document.body, { local: "yes" });
const reactGrain = <Grain strength={0.6} />;
const grainEl: HTMLElement = document.createElement("pt-grain");
export { noiseVars, reactGrain, grainEl };
