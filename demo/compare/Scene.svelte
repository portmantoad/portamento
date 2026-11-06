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
<div style="height: 100lvh"></div>
