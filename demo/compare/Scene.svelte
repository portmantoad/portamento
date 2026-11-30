<script>
  import { Layer, Scene, Frame, Row, Anim, anim } from "../../src/svelte/index.js";
</script>

<Scene fadeDistance="20dvh" minHeight="150lvh">
  <Layer pinned cols="body" alignX={0} alignY={0.4}>
    <h1 data-t="title" use:anim={{ parallax: 0.4 }}>portamento</h1>
  </Layer>
  <Layer overlap colStart={{ xs: 2, xl: 6 }} colEnd={12} alignX={1} alignY={0.7}>
    <Anim as="p" class="card" data-t="card" parallax={1.4}>Same scene, four ways.</Anim>
  </Layer>
</Scene>

<Frame minHeight="80lvh">
  <Layer cols="1..8" alignX={0.2} alignY={0.6} minHeight="80lvh">
    <p
      class="card"
      data-t="slide"
      use:anim={{ xFrom: "-30vw", opacityFrom: 0, range: "entry" }}
    >
      Slides and fades in.
    </p>
  </Layer>
  <Layer overlap cols="3..10" alignX={0.8} alignY={0.2} blend="difference">
    <span class="tag" data-t="tag">x .8 / y .2</span>
  </Layer>
</Frame>
<Layer cols="body" minHeight="60lvh">
  <Anim as="p" class="card" data-t="inout" xFrom="-20vw" xHold="0px" xTo="20vw" opacityFrom={0} opacityHold={1} opacityTo={0}>
    In, hold, out.
  </Anim>
  <Anim as="p" class="card" data-t="inout2" xFrom="-20vw" xHold="0px" xTo="20vw"
    opacityFrom={0} opacityHold={0.8} opacityTo={0.2}
    enterRange="cover 0% cover 20%" exitRange="cover 30% cover 50%">
    Custom in and out.
  </Anim>
</Layer>

<Scene triggered fadeDuration="1.2s" enterAt="25dvh" exitAt="25dvh" stackBelow={900} style="min-height: 120lvh">
  <Layer pinned alignX={0.8} alignY={{ xs: 0.8, xl: 0.3 }}>
    <span class="tag" data-t="timed">triggered fade</span>
  </Layer>
  <Layer overlap cols="7..12" alignY={0.2}>
    <p class="card" data-t="ovl">Overlaps on desktop only.</p>
  </Layer>
  <Layer sceneFade cols="1..6" alignX={0} style="min-height: 100lvh">
    <p class="card" data-t="flow">In flow.</p>
  </Layer>
</Scene>
<Row rowGap="1.5rem">
  <Layer cols="7..12" alignY={0}>
    <div class="figure" data-t="fig"></div>
  </Layer>
  <Layer cols="1..6" alignX={0}>
    <p class="card" data-t="beside">Beside the image on desktop, below it on mobile.</p>
  </Layer>
</Row>
<Frame stackBelow={1100}>
  <Layer overlap cols="6..12" alignY={0}>
    <div class="figure" data-t="cimg"></div>
  </Layer>
  <Layer alignX={0.25} minHeight="60lvh">
    <p class="card" data-t="ctxt">Overlaps the image on wide screens, stacks below 1100px.</p>
  </Layer>
</Frame>
<div style="height: 100lvh"></div>
