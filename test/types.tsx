// Type-checked with `npm run typecheck`. Valid usage must compile, and every
// line marked as an expected error must really be one, or tsc fails.
import { Layer, Frame, Row, Anim, anim, Filmstrip, defineWidths } from "portamento/react";
import { Text, Surface } from "portamento/react/text";
import * as Svelte from "portamento/svelte";
import * as SvelteText from "portamento/svelte/text";
import { initFallback } from "portamento/fallback";
import { keepPlaceOnResize } from "portamento/anchor";
import { showMarkers } from "portamento/markers";
import { imageStrokes, packStrokes, strokeText, type Stroke } from "portamento/strokes";
import { inkFilter, text, surface, TEXT_KEYS, SURFACE_KEYS } from "portamento/text";
import { defineWidths as defineElementWidths, filmstrip } from "portamento/elements";
import {
  defineWidths as defineStandaloneWidths,
  initFallback as initStandaloneFallback,
  keepPlaceOnResize as keepStandalonePlace,
} from "portamento/standalone";

defineWidths({ phone: 700 });
defineElementWidths({ tablet: 1000 });
defineStandaloneWidths({ phone: 720 });
const stopStandalone: () => void = initStandaloneFallback();
const stopStandaloneAnchor: () => void = keepStandalonePlace();
export { stopStandalone, stopStandaloneAnchor };

export const ok = (
  <Frame triggered progress clip fadeDuration="1.5s" enterAt="25dvh" exitAt="25dvh" minHeight={{ xs: 400, xl: "120lvh" }} blend="multiply">
    <Layer pinned colStart={1} colEnd={8} alignX={0.2} alignY={{ xs: 0.8, xl: 0.3 }} overlap fade fadeDuration="2s" height="60lvh @phone:max(75lvh, 38rem)" data-x="1">
      <Anim as="h1" parallax={0.4} xFrom="-30vw" opacityFrom={0} range="entry" composition="replace">
        hi
      </Anim>
      <img alt="" {...anim({ parallax: 1.3, filterTo: "blur(2px)" })} />
      <Anim opacityFrom={0} opacityHold={1} opacityTo={0} xHold="0px" filterHold="none" />
      <Anim xFrom={{ xs: "-10vw", xl: "-30vw" }} parallax="xs:1 lg:1.4" scaleTo={{ md: 0.8 }} />
      <Layer cols="full" translateX="70% @700:0%" translateY="-2rem" rotate="xs:-4deg md:0deg" scale={0.9} />
      <Layer hang cols="left..8" alignX={1} />
      <Layer overlap stretch colStart={{ phone: [0, 1] }} height={400} />
      <Layer pinned drift={1.2} xFrom="-10vw" range="entry" opacityFrom={0} />
      <Layer hang="1 @700:0" cols="0..10" alignX={1} />
      <Anim opacityHold={0.8} enterRange="cover 0% cover 20%" exitRange="cover 30% cover 50%" enterEase="ease-out" exitEase="ease-in" />
    </Layer>
    <Frame scene progress fullWidthBelow={900} minHeight={{ xs: 300, xl: "80lvh" }} stackBelow="phone" />
    <Row rowGap={{ xs: "1rem", "2xl": "3rem" }} minHeight={300}>
      <Layer cols="7..12" alignY={0} />
      <Layer colStart={{ xs: 2, 900: 1 }} colEnd={6} alignX="xs:.5 xl:0" />
    </Row>
    <Row wrap rowGap="1.5rem" stackBelow={700}>
      <Layer cols="body" />
    </Row>
  </Frame>
);

// @ts-expect-error pinned is a boolean
export const bad1 = <Layer pinned="yes" />;
// @ts-expect-error overlap is boolean
export const bad2 = <Layer overlap="desktop" />;
// @ts-expect-error old name: bleed was renamed to hang
export const bad3 = <Layer bleed />;
// @ts-expect-error not a blend mode
export const bad4 = <Frame blend="sparkly" />;
// @ts-expect-error rowGap is a CSS length string
export const bad6 = <Row rowGap={false} />;
// @ts-expect-error old name: xStart was renamed to xFrom
export const bad7 = <Layer xStart="10vw" />;
// @ts-expect-error old name: sceneFade was simplified to fade
export const bad8 = <Layer sceneFade />;
// @ts-expect-error progress is a boolean
export const bad13 = <Frame progress="yes" />;
// @ts-expect-error stretch is a boolean
export const bad9 = <Layer stretch="yes" />;
// @ts-expect-error widthKeyframes was removed in favor of fluid stops
export const bad10 = <Layer widthKeyframes="hero" />;
// @ts-expect-error filters aren't numbers, so no fluid stops
export const bad11 = <Anim filterFrom={{ xs: "blur(2px)" }} />;
// @ts-expect-error composition only takes add/replace/accumulate
export const bad5 = anim({ composition: "multiply" });

const rowProps: Svelte.RowProps = { rowGap: "1rem", wrap: true, fade: true };
const layerProps: Svelte.LayerProps = { pinned: true, colStart: { sm: 1, lg: 3 }, alignX: 0, blend: "screen", fade: true };
// @ts-expect-error old name: timed was renamed to triggered
const badSvelte: Svelte.FrameProps = { timed: true };
declare const node: HTMLElement;
Svelte.anim(node, { parallax: 0.4, opacityFrom: 0 });
SvelteText.text(node, { size: "lg", strokes: "pen" });
SvelteText.surface(node, { kind: "paper:kraft", pad: "lg" });

const stop: () => void = initFallback({ rootMargin: "-25% 0px" });
const stopScrollRoot: () => void = initFallback({ root: document.body, scrollRoot: document.body });
const stopViewportRoot: () => void = initFallback({ root: document.body, scrollRoot: null });
// @ts-expect-error scrollRoot is an Element, Document, or null — not a selector
initFallback({ scrollRoot: ".pane" });
const stopKeeping: () => void = keepPlaceOnResize();
const el: HTMLElement = document.createElement("pt-layer");
const row: HTMLElement = document.createElement("pt-row");
const frame: HTMLElement = document.createElement("pt-frame");
const ptAnim: HTMLElement = document.createElement("pt-anim");
export { rowProps, layerProps, badSvelte, stop, stopScrollRoot, stopViewportRoot, stopKeeping, el, row, frame, ptAnim };

const stopMarkers: () => void = showMarkers({ root: document });
stopMarkers();
// @ts-expect-error root is a node, not a selector
showMarkers({ root: ".page" });

declare const painted: Stroke[];
const fromPack = packStrokes("strokes/inkwash/", { color: "#fd0" });
const fromImages = imageStrokes(["a.png", { src: "b.png", cap: 0.2 }]);
const unstroke: () => void = strokeText(document.body, { strokes: painted, reveal: "fade", avoid: 4 });
strokeText(document.body, { strokes: painted, reveal: false, clipText: false });
strokeText(document.body, { strokes: painted, overhangX: "auto", overhangY: 0.3, stagger: 2 });
strokeText(document.body, { strokes: painted, grid: "0.25rem" });
strokeText(document.body, { strokes: painted, grid: 4 });
// @ts-expect-error overhangY is touch or a number
strokeText(document.body, { strokes: painted, overhangY: "auto" });
unstroke();
// @ts-expect-error a reveal is wipe, fade or false
strokeText(document.body, { strokes: painted, reveal: "draw" });
// @ts-expect-error strokes are required
strokeText(document.body, {});
export { fromPack, fromImages };

const handle = text(document.body, { size: "lg", strokes: "pen", reveal: "fade", stagger: 1.5, leading: "+2" });
handle.update({ size: "xl", strokes: "pack:strokes/inkwash/" });
handle.update({ size: "5xl", ink: true });
handle.update({ strokes: "tape", ink: 1.5 });
handle.update({ strokes: "paper:newsprint", edge: "cut" });
document.body.style.filter = inkFilter(18, 0.5);
// @ts-expect-error ink is on, off or a strength
handle.update({ ink: "heavy" });
handle.destroy();

const surf = surface(document.body, { kind: "paper:kraft", edge: "cut", pad: "lg" });
surf.update({ kind: "tape", pad: "xl" });
// @ts-expect-error packs aren't block surfaces
surf.update({ kind: "marker" });
surf.destroy();

// @ts-expect-error not a step of the scale
text(document.body, { size: "huge" });
const ptText: HTMLElement = document.createElement("pt-text");
const ptSurface: HTMLElement = document.createElement("pt-surface");
const keys: readonly string[] = TEXT_KEYS;
const surfKeys: readonly string[] = SURFACE_KEYS;
const stopped = strokeText(document.body, { strokes: painted, before: async () => [] });
const settledP: Promise<void> = stopped.ready;
const reactText = <Text as="p" size="lg" strokes="watercolor" color="#fd0" className="poem">a line</Text>;
const reactSurface = <Surface kind="paper:kraft" pad="lg">a box</Surface>;
export { ptText, ptSurface, keys, surfKeys, settledP, reactText, reactSurface };

const film = filmstrip(document.body, { src: "train.jpg", frames: 7, fps: 12, fit: "cover", focusX: 0.3 });
film.update({ src: "train.jpg", frames: 24, columns: 6, scrub: true, loops: 3 });
film.update({ src: "snow.jpg", frames: 5, shuffle: true });
film.update({ src: "snow.jpg", frames: 5, shuffle: 4 });
film.destroy();
// @ts-expect-error fit is contain or cover
filmstrip(document.body, { fit: "fill" });
const reactFilm = <Filmstrip src="train.jpg" frames={7} fps={10} className="train" />;
const filmEl: HTMLElement = document.createElement("pt-filmstrip");
export { reactFilm, filmEl };
