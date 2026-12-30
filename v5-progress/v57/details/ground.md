# V5.7 — local surface refinement at southern Rudaki

## Verified photographs and mismatch

Three actual Mapillary photographs, all taken on April 23, 2026:
- [1302720251831759](https://www.mapillary.com/app/?pKey=1302720251831759) x=277.663,z=340.131, heading=139.060°, road 592240468, 10:32:46 UTC.
- [1624228485461011](https://www.mapillary.com/app/?pKey=1624228485461011) x=298.234,z=364.340, heading=139.203°, same road, 10:32:49 UTC.
- [1645530820086189](https://www.mapillary.com/app/?pKey=1645530820086189) x=323.012,z=394.136, heading=139.380°, same road, 10:32:52 UTC.

The photographs show uneven living olive/green turf, local taller grass at borders, earth and root wear around mature trees, and ordinary weathered masonry curb. V5.6 has unnaturally pale mint turf and streak-stretched vertical curb texture. Photo images were inspected privately, not included in textures, exports or public reports; the verified photographic metadata/CC BY-SA 4.0 licence is already in photo-geometric-comparison.csv. No new external image searches/downloads were performed for this surface iteration.

Indicative image-space measurement (not calibrated physical albedo): green-like pixels in a manually bounded lawn region; original picture crop x<120, y185–242 of 480x360 source thumbnail, rendered local left lawn crop x<800,y520–825 of 1920x1080, green ratios G>=1.025R and G>=1.08B (1.10B for source), G>35. Source exposure, lens, shadow and crops differ, so the medians support correcting a strong discrepancy rather than asserting a numerical photorealism score.

| Source ID | Photo median RGB | V5.6 rendered median RGB | V5.7 pilot median RGB before final bounded blue correction |
|---|---:|---:|---:|
| 1302720251831759 | 120/133/75 | 155/170/136 | 106/120/100 |
| 1624228485461011 | 114/123/91 | 155/170/137 | 134/145/119 |
| 1645530820086189 | 96/106/83 | 157/172/138 | 124/136/111 |

Three pilot full-app actual WebGL2 screenshots passed 1920x1080 capture and showed clear tone improvement, although residual gray-blue and tiny dark tuft silhouettes remained. Final patch reduced blue component further, added small leaf ambient and sparse taller clumps; same geometry/LOD caps. Pilot screenshots retained separately, not final colour validation.

## Implemented and provenance

- Version-guarded src/v57-ground.ts; src/v4-ground.ts optional fourth parameter surface57 (false by default). V5.6 source backup docs/v56-ground-locked-source.ts. Main integration supplied by the root. No v3-geometry.ts, original OSM alignment, elevations, building geometry, original asset bytes, or map extent changed in this task.
- Local physical turf colour correction feathered around actual photographed corridor x261–379,z324–432; no arbitrary citywide recolouring. PBR sampled from existing licensed metric scans: [leafy_grass](https://polyhaven.com/a/leafy_grass) Charlotte Baglioni CC0, [stadium_limestone_gravel_floor](https://polyhaven.com/a/stadium_limestone_gravel_floor) Dimitrios Savva CC0. Multi-scale bounded spatial patch variation, roughness/normal detail and a shared 256x256 one-channel root-wear texture matched to active scene tree stems. Exact individual root/soil patches are representative, not surveyed photographs.
- Actual turf placement derived from the already-generated near-tile grass mesh triangles (including mapped OSM grass area 1561506564); barycentric surface heights with projected road, walk, curb, paving, water, roof and worn-road triangle exclusions. Physical grass stems excluded from obstacles/root centers and sampled with a small edge buffer; individual leaf overhang is natural. Instanced real licensed [grass_bermuda_01](https://polyhaven.com/a/grass_bermuda_01) by Rico Cilliers CC0, existing grassTuft_lod2.glb (107 triangles, source height .1497m), short representative maintained blades around .065–.167m. No particle decal substituted for near leaves. One shared instanced mesh, no new per-tile grass draw-call explosion. LOW/MEDIUM/HIGH/ULTRA caps 180/660/1050/1500, ranges 8/14/18/22m. CPU tile indexing releases on unload and far aerial views use zero micrograss.
- Existing curb vertical UV degeneration fixed at material level with world-space actual surface normal projection (horizontal XZ vs vertical tangent/height), preserving actual raised curb geometry and existing painted vertex colors. Real [concrete_floor_worn_02](https://polyhaven.com/a/concrete_floor_worn_02), Dimitrios Savva CC0, existing base/normal/ORM scan and actual 2m repeat scale retained. Normal tangent-frame, roughness, metallic, AO all use corrected metric UV.

## Validation

- Final TypeScript noEmit PASS. Locked SHA256 src/v57-ground.ts 1961ffa3cb37a694940ea9c01cc0ef1ce876bb9bf59746ef76f635b3647a59b0; src/v4-ground.ts 9aa0a964010462fea82073f98b5346fbb0628e42f541c44bfd2b132e15b12292.
- Node actual source-tile sampler audit docs/v57-ground-cpu-audit.json: six tile meshes built, four indexed within local region, 40 representative tree stems, zero geographical mutations, zero center/edge sample conflicts, exact mesh-height error=0, deterministic repeat, zero active tiles after disposal. Medium actual candidate counts 228/660/660, LOW 27/157/124 at three original reference locations, aerial zero.
- Actual full-app pilot 3/3 native FHD frames in docs/screenshots-v57-surface-test, zero reported JavaScript/asset/HTTP/external requests/errors, three unique hashes, actual one loaded grass mesh. Software SwiftShader, not mobile FPS. Pilot frames prior to final blue correction.
- Final technical close inspection requested by root: docs/v57-ground-close-poses.json, two repeatable low camera positions at actual mapped grass 1561506564/Rudaki road 592240468. These are intentionally technical views and NOT the source photograph camera poses. Paired V5.6/V5.7 outputs under docs/v57-ground-close-v56 and docs/v57-ground-close-v57. Final matched pose and actual frame hashes are recorded independently after capture. The result remains a partial visual improvement, not surveyed or indistinguishable from a real photograph; dense exact blade distribution, tree shadow calibration and complete close-scale city reconstruction are still limited.

### Final technical close result

- 4/4 original 1920×1080 WebGL2 PNG captures PASS and all distinct SHA-256 bytes independently verified. Two exact paired XYZ, yaw, pitch, vertical FOV 53°, camera-ground height and profile checks PASS. Camera A [301.45, -0.24022612918630648, 361.66], yaw −0.8552113335, pitch −0.26, height .64m; B [304.20, -0.38930274343832155, 359.52], yaw 2.16, pitch −0.34, height .43m. Mapped grass OSM 1561506564 and road 592240468; these low viewpoints are deliberately technical, not source-photo lenses.
- Runtime MEDIUM both 660 instances active V5.7, +1 draw each (468→469 / 371→372), +70,620 triangles each (107×660). Zero JS and failed-request errors on all four captured frames. No timing claim for physical mobile hardware.
- Inspected paired visual contact: grassy regions are darker, varied, less flat, visible short three-dimensional clumps and localized earth near trunks; curb side no longer stretches vertical UV stripe (B). The short grass proxy remains sparse and dark-spiky rather than fully natural continuous turf, so no claim of complete recreation.
- Exact frame checksums and stats: docs/v57-ground-close-audit.json. Comparative image using solely actual app captures: docs/v57-ground-close-comparison.jpg. Original PNG folders docs/v57-ground-close-v56 and docs/v57-ground-close-v57. Source code remains LOCKED at the hashes above.
