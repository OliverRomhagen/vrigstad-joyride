# The ink pass

A plan for drawing the game's ink outlines in one pass over the whole screen, instead of as lines on every mesh ([#1027](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1027)). From the `threejs-specialist` and `technical-artist` agents, checked against the code and three r187.

## Why

Today the toon style gives every inked mesh its own set of edge lines, as a child object (`addInk` in `src/game/render/toon-style.ts`). A pedestrian is about 7 draws, and an instanced or batched mesh can't carry lines at all, so a posed, armed crowd would be about 1,000 draws. One pass over the screen draws every outline at once, and the meshes underneath can then be instanced.

## What players see

The first pass matches today's look, so the only change is cheaper ink and crowds that can be instanced:

- **Who gets lines:** what is flagged for ink today (`INK_FLAG`: cars, people, props, houses). Never the sky, water, glass, splats, glows, blob shadows, terrain, roads or trees.
- **Creases and open edges,** the same ones as today's lines: where two faces meet at more than 34° (`INK_CREASE_DEG`), and the edges only one face has, such as a trunk lid's or a tail lamp's slats. They are found once per mesh, as the lines are, and baked into it (below), not guessed from the picture.
- **Silhouettes,** where the depth jumps, which is new: a round shape gets an outline for the first time (the one question below).
- **Weight and colour:** about 1 device pixel at every pixel ratio (a little more at 1×), `INK_COLOR` at 0.67 opacity, put through the same tone mapping as today's line material, so it matches.
- **Distance:** small things' lines fade out between 50 and 60 m (30 and 40 m on a touch screen) instead of popping off at 60 m, houses' lines keep showing, and every line fades into the fog.

A bolder comic ink ([#502](https://github.com/OliverRomhagen/vrigstad-joyride/issues/502)) is a later lab on the same pass, not this one.

## How it's built

The first full-screen pass in TSL, so this is the shape later ones (#502's ink, #503's retro style) copy:

- **One module,** `src/game/render/ink-pass.ts`, built on three's `RenderPipeline` (`PostProcessing` is its deprecated name). It renders the scene once with `pass(scene, camera)` into two targets at once (`mrt`): the colour and an ink mask, which holds how much of each pixel an ink edge covers. A small TSL function adds the silhouettes from depth and mixes the ink over the colour. It returns `{ render, dispose }`.
- **The edges are baked into each mesh.** The toon style finds a mesh's ink edges as the lines do (`forEachInkEdge` in `src/game/render/ink-edges.ts`, EdgesGeometry's test) and stores them in its geometry the first time it's drawn: an `inkEdge` attribute, four bytes a corner, whose blend across a triangle is the distance to its nearest ink edge, so the scene pass draws the line inside the triangle in screen pixels. The geometry is changed in place, made non-indexed, so whatever shares or frees it keeps doing so. An earlier try found creases from a normal target, which missed every crease that a smooth-shaded model's shared normals hide (the Volvo's trunk lid and rear panel) and every flush piece (its tail lamps), and needed FXAA against the steps; the bake replaced it, the normal target, a dark-surface gate and FXAA. It costs about 5 MB more vertex memory over the whole village at Torget: the house chunks were non-indexed already (12.8 → 14.2 MB), the cars and people double (3.6 → 7.3 MB).
- **One pipeline per page, owned by the toon style.** `ToonStyle` already wraps each frame's render; it calls the pipeline instead. The pipeline and the pass's targets are freed only when the camera changes, which the game never does; turning Outlines off keeps the pass, since three keeps each mesh's state per pass until the mesh itself is freed. The toon style has no `dispose()` of its own, as it lives as long as the page. A later pass chains onto the same pipeline rather than adding its own.
- **Not three's ready-made nodes:** `SobelOperatorNode` reads colour, so it would ink every light band; `OutlineNode` outlines picked objects with a blur; `ToonOutlinePassNode` draws every mesh twice, which saves nothing.
- **Which objects get ink** comes from the existing walk in `ToonStyle`, which stamps each mesh's ink flag into the mask target instead of adding lines.
- **First a lab,** `?lab=ink-pass` (it first needed the `webgpu` lab too), until WebGPU became everyone's renderer ([#876](https://github.com/OliverRomhagen/vrigstad-joyride/issues/876)). It then graduated: the game draws its ink this way on both of the WebGPU renderer's backends, WebGPU and WebGL 2. A start that fails is tried again on the WebGL 2 backend, not on a plain `WebGLRenderer`, which nothing makes since [#2365](https://github.com/OliverRomhagen/vrigstad-joyride/pull/2365); the per-mesh lines are left only for a `ToonStyle` made without the pass, as the unit tests make it.
- **Sizing is free:** the pass follows the drawing buffer's size and pixel ratio by itself.

## Risks, to prove first

1. **Glass, glows and splats** would overwrite the mask under them and cut holes in lines, as the extra target doesn't blend by default. Those materials need to leave the targets as they are. The first spike proves this works on both backends.
2. **Antialiasing:** when this was planned, the WebGPU lab turned multisampling on at every pixel ratio (`webgpu-renderer.ts`), and the pass would then have multisampled every target, four times the memory. Pass the samples from `wantsMsaa`, as the WebGL game does, and check that a multisampled depth can be read on both backends. On a GPU emulated in software (CI's SwiftShader) the pass isn't multisampled at all: there it made the start about 4 s slower ([#1213](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1213)).
3. **A phone's memory bandwidth:** about 9 MB of targets at a phone's 1.5× (more with multisampling), against the draws it saves. Budget: no more frame time than today's lines. Measure today's lines on and off first, then the pass, on a real GPU (AGENTS.md, Tests), with `?gpu=webgl2` too. If phones can't afford it, a touch tier draws only silhouettes from depth.

## In steps

1. **The spike** (this PR's first commits): the pass drawing silhouettes from depth, with the per-mesh lines off, transparent things proven, at Torget. Measured against today's lines. Its creases first came from a normal target; they now come from the edges baked into each mesh (How it's built).
2. **The look rules:** the distance fade and fog (thin parts are later, under Not covered). The dark-surface gate went with the normal target, as the baked edges draw only real creases.
3. **Judged side by side:** today's lines, the pass and `?outlines=off`, at 1280 px and 390 px, at noon, late afternoon and night, at Torget, a person close up, a row of houses and a thin prop.

## Not covered

- Instancing the crowd ([#859](https://github.com/OliverRomhagen/vrigstad-joyride/issues/859)): this makes it possible, it doesn't do it.
- A page with no WebGPU renderer: where it can't start on WebGPU or, tried again, on its WebGL 2 backend, the page can't draw at all, so no fallback keeps today's lines.
- Lines on terrain and trees, and the bold style: later, with #502.
- Fading creases on thin many-sided parts (hoses, legs, aerials): left for when the drafted weapons go into the game, which have them; the game today draws the same lines on its few cylinders as the per-mesh lines do.
- The sun's streaks as a step of the pipeline: they're drawn today in a small pass of their own and blended over the inked frame, which works; a later full-screen effect is a step on the same pipeline.
