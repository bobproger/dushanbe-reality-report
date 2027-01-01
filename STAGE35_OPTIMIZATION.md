# Stage 35: cluster LOD, software occlusion, dynamic resolution, on-device measurement

Geography, coordinates, the monument, the minibus and the character are unchanged; every source GLB stays byte-identical. All parts below work in the phone tier (`drive=1&quality=hybrid&perfCull=1`) and each has an opt-out flag for A/B checks.

## Triangles per frame
HYBRID, 1230 x 540 raster (what the phone draws in motion), eye 1.7 m above ground, 40 m grid x 8 headings over the whole map = 1,352 views. Raw numbers: `qa/stage35/triangle_scan.json`.

| | Stage 34 | Stage 35 | |
|---|---:|---:|---:|
| Heaviest view | 853,191 | **467,923** | -45 % |
| 95 % of views stay below | 610,409 | **371,900** | -39 % |
| Median view | 252,307 | **141,025** | -44 % |
| Draw calls, heaviest view | 328 | 308 | |

A standing camera draws up to 1874 x 822 pixels with finer detail levels: max 560,227, median 158,445.

Ground: 164,127 to 80,803 triangles, 367,633 to 95,148 vertices. Data sent to the GPU per moved frame: median 1,151,552 to 31,736 bytes.

## Techniques
| Technique | Known from | Here | Turn off |
|---|---|---|---|
| Cluster LOD: octree cells, each with its own level chosen by projected error (1 px), walls facing away skipped by normal cones | Nanite, NanoMesh | `src/clusterModels.ts`, `public/models/clusters35` | `clusters=0` |
| The same for the moving minibus, millimetre levels; wheels have 4 levels | | `src/carLod.ts` | `carClusters=0`, `carLod=0` |
| Software occlusion: closed solids inside buildings are rasterised on the CPU into a small depth buffer; several buildings together can hide an object | Unreal, Frostbite | `src/rasterOcclusion.ts` | `rasterOcclusion=0` |
| Multi-draw: visible index ranges in one call, static buffers, no re-upload | GPU-driven renderers | `src/drawRanges.ts` | `multiDraw=0` |
| Ground welded, simplified and cut into cells | | `src/groundClusters.ts` | `groundClusters=0` |
| LOD and culling per instance: lamps, flower beds, fountain jets, lawn patches | | `src/instanceLod.ts`, `src/grassTufts.ts` | `instanceLod=0`, `grassLod=0` |
| Dynamic resolution with an edge-aware Catmull-Rom upscaler; full resolution at rest when the phone can afford it | Most mobile engines | `src/adaptiveResolution.ts`, `src/rasterPipeline.ts` | `upscale=0`; fixed: `renderRatio=`, `outRatio=` |
| MSAA 4x with alpha-to-coverage leaves (cheap on tile-based GPUs) | Arm guidance | `src/main.ts` | `hybridAA=0` |
| Opaque canvas: no blend with the page, no page colour shining through leaf edges | | `src/main.ts` | with `quality` |
| Tree LOD switches dissolve over .35 s instead of over a distance, so a standing camera never shows a half-dissolved tree | | `src/realTrees.ts` | - |

Tried and not used: a higher small-part threshold for the far library (only 4-7 % fewer triangles, visible on the cornices). Not done: baked-texture far models, vertex attribute quantization.

## Tecno Spark 20 Pro (Helio G99, Mali-G57 MC2)
Published measurements, not ours:

| Test | Load per frame | Result |
|---|---|---|
| 3DMark Sling Shot Extreme, graphics test 1 | 320,000 triangles, 620,000 vertices, 33.6 M pixels | 17-22 FPS |
| 3DMark Sling Shot Extreme, graphics test 2 | 220,000 triangles, 427,000 vertices, 35.1 M pixels | 12 FPS |
| 3DMark Wild Life | | about 7 FPS |

Sources: [UL phone page](https://benchmarks.ul.com/hardware/phone/Tecno+Spark+20+Pro+review), [UL technical guide](https://s3.amazonaws.com/download-aws.futuremark.com/3dmark-android-technical-guide.pdf). The test with fewer triangles is the slower one: shading pixels limits this GPU before triangles do. Nobody publishes a triangle limit for it, so the app measures it.

**No physical phone has been measured yet.** `?bench=1` (or `Dusti.bench()`) runs on the device: triangle limit of the GPU, six views in six variants with single techniques switched off, and two 15 s flights, now against the former way. Add `&hybridAA=0` for a short pass without MSAA.

## Checks
- `qa/smoke_normal33.mjs`, `qa/smoke_touch33.mjs`, `qa/test_motion33.mjs` pass; reports are in `qa/stage35/`.
- Picture with the occlusion buffer against the picture without it, 306 random views: 303 identical, 3 differ in at most 6 pixels; the responsible cell is now always drawn.
- Sun shadow atlas of Stage 34 is still a verified cache hit.
- Former path (`clusters=0`) against the current one, five street views, `capture=1`: mean difference 0.13-0.66 of 255, 0.1-1.8 % of pixels differ visibly, mostly finer window grids and the far arch. Far flower beds stay within 3.7 of 255 of the original meshes' mean colour.
- `qa/stage35/before_after.jpg`: real captures. Left is the Stage 34 phone raster, right the Stage 35 view at rest. In motion the raster is smaller and enlarged.

## Known limits
- Checks ran in software WebGL. Triangle, call and byte counts transfer to a phone, milliseconds do not.
- Detail levels are visual approximations of the authored models, not survey data.
- Cluster files add about 36 MB to the repository.

Derived files keep the licences of their source models. `meshoptimizer` (MIT) is now a runtime dependency. Build steps: `scripts/assets/README.md`.
