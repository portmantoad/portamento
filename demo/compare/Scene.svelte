<script>
  import { Layer, Section, Group, Row, Anim, anim } from "../../src/svelte/index.js";
</script>

<Section fadeDistance="20dvh" minHeight="150lvh">
  <Layer pinned colStart={2} colEnd={13} alignX={0} alignY={0.4}>
    <h1 data-t="title" use:anim={{ parallax: 0.4 }}>portamento</h1>
  </Layer>
  <Layer overlap colStart={{ xs: 3, xl: 7 }} colEnd={13} alignX={1} alignY={0.7}>
    <Anim as="p" class="card" data-t="card" parallax={1.4}>Same scene, four ways.</Anim>
  </Layer>
</Section>

<Group minHeight="80lvh">
  <Layer colStart={2} colEnd={9} alignX={0.2} alignY={0.6} minHeight="80lvh">
    <p
      class="card"
      data-t="slide"
      use:anim={{ xStart: "-30vw", opacityStart: 0, range: "entry" }}
    >
      Slides and fades in.
    </p>
  </Layer>
  <Layer overlap colStart={4} colEnd={11} alignX={0.8} alignY={0.2} blend="difference">
    <span class="tag" data-t="tag">x .8 / y .2</span>
  </Layer>
</Group>
<Layer colStart={2} colEnd={13} minHeight="60lvh">
  <Anim as="p" class="card" data-t="inout" xStart="-20vw" xHold="0px" xEnd="20vw" opacityStart={0} opacityHold={1} opacityEnd={0}>
    In, hold, out.
  </Anim>
  <Anim as="p" class="card" data-t="inout2" xStart="-20vw" xHold="0px" xEnd="20vw"
    opacityStart={0} opacityHold={0.8} opacityEnd={0.2}
    inRange="cover 0% cover 20%" outRange="cover 30% cover 50%">
    Custom in and out.
  </Anim>
</Layer>

<Section timed fadeDuration="1.2s" triggerInset="25dvh" stackBelow="900.02px" style="min-height: 120lvh">
  <Layer pinned alignX={0.8} alignY={{ xs: 0.8, xl: 0.3 }}>
    <span class="tag" data-t="timed">timed fade</span>
  </Layer>
  <Layer overlap colStart={8} colEnd={13} alignY={0.2}>
    <p class="card" data-t="ovl">Overlaps on desktop only.</p>
  </Layer>
  <Layer fade colStart={2} colEnd={7} alignX={0} style="min-height: 100lvh">
    <p class="card" data-t="flow">In flow.</p>
  </Layer>
</Section>
<Row rowGap="1.5rem">
  <Layer colStart={8} colEnd={13} alignY={0}>
    <div class="figure" data-t="fig"></div>
  </Layer>
  <Layer colStart={2} colEnd={7} alignX={0}>
    <p class="card" data-t="beside">Beside the image on desktop, below it on mobile.</p>
  </Layer>
</Row>
<Group stackBelow="1100px">
  <Layer overlap colStart={7} colEnd={13} alignY={0}>
    <div class="figure" data-t="cimg"></div>
  </Layer>
  <Layer alignX={0.25} minHeight="60lvh">
    <p class="card" data-t="ctxt">Overlaps the image on wide screens, stacks below 1100px.</p>
  </Layer>
</Group>
<div style="height: 100lvh"></div>
