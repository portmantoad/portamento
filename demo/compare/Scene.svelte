<script>
  import { Layer, Section, Group, anim } from "../../src/svelte/index.js";
</script>

<Section fadeDistance="20dvh" style="min-height: 150lvh">
  <Layer fixed colStart={2} colEnd={13} x={0} y={0.4}>
    <h1 data-t="title" use:anim={{ parallax: 0.4 }}>portamento</h1>
  </Layer>
  <Layer overlap colStart={7} colEnd={13} mColStart={3} x={1} y={0.7}>
    <p class="card" data-t="card" use:anim={{ parallax: 1.4 }}>Same scene, four ways.</p>
  </Layer>
</Section>

<Group style="min-height: 80lvh">
  <Layer colStart={2} colEnd={9} x={0.2} y={0.6} style="min-height: 80lvh">
    <p
      class="card"
      data-t="slide"
      use:anim={{ xStart: "-30vw", opacityStart: 0, range: "entry" }}
    >
      Slides and fades in.
    </p>
  </Layer>
  <Layer overlap colStart={4} colEnd={11} x={0.8} y={0.2}>
    <span class="tag" data-t="tag">x .8 / y .2</span>
  </Layer>
</Group>
<Section timed fadeDuration="1.2s" triggerInset="25dvh" style="min-height: 120lvh">
  <Layer fixed x={0.8} y={0.3} mY={0.8}>
    <span class="tag" data-t="timed">timed fade</span>
  </Layer>
  <Layer overlap="desktop" colStart={8} colEnd={13} y={0.2}>
    <p class="card" data-t="ovl">Overlaps on desktop only.</p>
  </Layer>
  <Layer colStart={2} colEnd={7} x={0} style="min-height: 100lvh">
    <p class="card" data-t="flow">In flow.</p>
  </Layer>
</Section>
<div style="height: 100lvh"></div>
