# Stage 34: realistic vegetation, ready-made traffic lights, PBR wear, phone optimization

Geography, coordinates, the monument, the minibus and the character are unchanged. New parts are layered over Stage 33 and every one has an opt-out flag.

## What is new
| Part | Implementation | Turn off |
|---|---|---|
| Trees (396 mapped positions + context) | six species from ready-made models; full mesh, reduced mesh, 12-view impostors with normals; `src/realTrees.ts` | `realTrees=0` |
| Hedges, shrubs | baked photorealistic bush clusters, two LODs; `src/realShrubs.ts` | with `realTrees=0` |
| Traffic lights | 7 OSM signals + 4 pedestrian heads from ready-made models, working 50 s cycle; `src/realSignals.ts` | `realSignals=0`, `signalCycle=0` freezes phases |
| Ground | cracked asphalt scan, stains, scuffs, foot-traffic grime in world space; tiling no longer visible | `surfaceWear=0` |
| Lawn | real blade triangles around the camera only; `src/grassTufts.ts` | `grass3d=0` |
| Wind | vertex sway of leaves and grass | `treeWind=0` |

## Optimization
| Technique | Where | Turn off |
|---|---|---|
| GPU-compressed textures (ASTC / ETC2 / BC from KTX2), 297 source maps | `src/ktx2Textures.ts` | `ktx2=0` |
| Far tiers of landmark buildings chosen by projected error (max 1.15 px) | `src/remoteLod.ts` | `remoteLod=0` |
| Minibus tiers from 1.2 m and 3.5 m; the cab view keeps the original mesh | `src/carLod.ts` | `carLod=0` |
| Only what is in the field of view is submitted: per-instance frustum and occlusion tests for trees, hedges, signals, lawn cells and 9 m model chunks | several | `perfCull=0` for static chunks |
| One cheap foliage shader, opaque crown cores, outer leaves first: fewer leaf pixels shaded twice | `src/foliageShader.ts` | - |
| Baked sun shadows, atlas raised from 1024 to 2048 | `public/geo/frozen_sun_stage34.*` | `frozenSun=0` |

## Measured
HYBRID, 1280 x 720, same camera, Stage 33 commit b00afb2 against Stage 34. Software WebGL (SwiftShader): triangle and memory numbers transfer to a phone, milliseconds do **not**.

| View | Triangles before | after |
|---|---:|---:|
| Rudaki avenue | 339,910 | 215,810 (-37 %) |
| Street by the towers | 757,966 | 403,629 (-47 %) |
| Junction | 738,217 | 477,455 (-35 %) |
| Park promenade | 830,251 | 481,703 (-42 %) |
| Somoni monument | 548,379 | 491,313 (-10 %) |
| Plaza behind the monument | 646,833 | 428,065 (-34 %) |
| Whole map from above | 949,760 | 455,196 (-52 %) |

Texture memory of the driving scene (full mip chains, as submitted to the GPU): 629 MB before, 153 MB after.

Software-renderer frame time is roughly unchanged: equal on the plaza, +4 % on the street, +12 % on the lawn and up to about +20 % on the avenue next to dense spruces, because the new ground and foliage shade more detail per pixel. The gain is in geometry, memory and bandwidth. **No physical phone was measured**; do that before promising an FPS figure.

## Checks
`qa/smoke_normal33.mjs`, `qa/smoke_touch33.mjs` and `qa/test_motion33.mjs` pass (the last one needs `node --experimental-transform-types`). Reports and a before/after sheet of real renderer captures: `qa/stage34/`. Shadow atlas: verified cache hit in LOW, HYBRID, HYBRID+ and driving mode.

## Known limits
- Species, signal hardware, signal timing and wear placement are illustrative, not surveyed.
- Download is still heavy (about 175 MB for the HYBRID scene): the original GLBs are kept byte-identical and still carry their embedded textures.
- HIGH / ULTRA keep original textures and full building meshes on desktop; on touch devices they use compressed twins.

Licences: `public/models/trees/LICENSES.md`, `public/models/signals/LICENSES.md`, `public/textures/stage34_*/manifest.json`. Asset build steps: `scripts/assets/README.md`.
