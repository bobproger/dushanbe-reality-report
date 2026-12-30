# V5.12 — photographed north-square spherical stone bollards

## Scope and source confidence

This is a deliberately bounded local correction to the preceding V5.11 map, not a claim to reconstruct the entire northern square. The 2026 street images show many pale grey, finely speckled spherical stone/mineral bollards with a very low circular flared foot at the eastern edge of the road. The row sits on pale hard paving. Neither individual bollard OSM nodes, construction material specification, measured diameters, nor calibrated source camera intrinsics were available. The existing V5.11 runtime screenshot at the same approximate source camera had no spheres and the adjacent hardscape was tan. The type is strongly corroborated; locations, actual number, intervals, exact shape, material composition and pavement dimensions remain estimates.

The prior GIS and photo study `docs/v511-road-width-bollard-evidence.json` specifies 15 conservative locations along OSM way [661943994](https://www.openstreetmap.org/way/661943994) (explicit 8 m width), each 5.15 m east of the axis, spacing 2.60 m and a 0.40 m study clearance disk. This correction copies those exact 15 centers, from X/Z [48.87252, −989.94405] to [49.26801, −1026.34405], and **does not extend them beyond that bound**. The terminal near the crossing is uncertain; the moving-camera parallax estimate is conditional rather than a surveyed position.

Five cached photographic references were individually **re-viewed**; their local thumbnail hashes match the previous study's SHA-256 values. They were previously counted, so this implementation adds **zero** newly decoded/screened individual photographs.

| Photo (Mapillary reference only) | UTC date | Local camera X/Z | Observation |
| --- | --- | --- | --- |
| [1758867871954214](https://www.mapillary.com/app/?pKey=1758867871954214) | 2026-06-19 | 42.975, −996.4182 | Pale round balls, short feet, paving on right. |
| [1419810033250462](https://www.mapillary.com/app/?pKey=1419810033250462) | 2026-06-19 | 42.9749, −1021.5551 | Terminal group still apparent. |
| [988103587337202](https://www.mapillary.com/app/?pKey=988103587337202) | 2026-06-19 | 42.9748, −1029.9340 | Last apparent sphere beside grass transition. |
| [27626193227011356](https://www.mapillary.com/app/?pKey=27626193227011356) | 2026-06-19 | 42.5078, −954.5234 | Larger frontal context and row morphology. |
| [995827730066678](https://www.mapillary.com/app/?pKey=995827730066678) | 2026-04-23 | 40.1707, −961.0403 | Same morphology on earlier 2026 date. |

The references are used as evidence only. No street-image pixels, provider downloads, transient URLs, credentials, or new external assets are in the correction. Mapillary's original image license is CC BY-SA 4.0 as recorded by the source study; OSM data is ODbL. Existing material sources reused from the project asset ledger: Poly Haven [concrete_floor_03](https://polyhaven.com/a/concrete_floor_03) (CC0), the existing `concrete` and derived `plazaGray` scanned PBR map sets. The aggregate scan is chosen to avoid tile seams on a sphere and is locally desaturated/lightened to represent pale speckled mineral; the actual stone/concrete formulation is not verified.

## Real implementation

`src/v512-square-bollards.ts` exports `extendV512SquareBollards(base, floor, mats)`. It is activated by the V5.12-specific version gate only. V5.11/older callback routes and source geography remain unchanged.

- Actual rounded sphere mesh (0.65 m estimated diameter, 0.712 m overall height) plus slightly darker, very low chamfered circular base. Base intersects sphere rather than having a visible gap. Footing is embedded against the sampled terrain. No billboard, flat photo or copied sculpture asset.
- Real physically based existing normal/roughness and aggregate texture, neutral local colour correction, nonmetallic and matte, metric UVs, subtle stable colour variation per object, no change to global lighting.
- One shared instanced sphere-and-foot mesh per owned tile. Near LOD 32 radial / 20 vertical sphere subdivisions; far 16 / 10. The underlying circular base and spherical silhouette are retained in far view.
- Narrow local pale paving band supporting this row only: approximately 37.30 × 2.30 m, existing sampled terrain plus 4–16 mm relief. Near LOD has 6–7 mm joint gaps and individual pale paving slab tops with darker mortar beneath; far uses continuous cheaper subdivisions. Width, lengths and relief are inferred context, not actual surveyed construction. The band stays outside the lane, raised curb and separate footpath; far remainder of the huge square is not changed. No large step is introduced at patch boundaries, but the bounded change produces an approximate material transition and is not the full original square paving.
- Tile owner is only r00c07. Existing streaming, frustum culling and disposal manage it; per-tile instance buffers are separate, shared geometry and materials dispose with the street enhancer. A narrow inferred-trunk mask avoids a new prop conflict in the paved support area. No mapped tree point is suppressed.
- Existing OSM road/tag/footprint/terrain files are read-only; no proposed lamp, new crossing, sign, car, crowd, or larger plaza patch is introduced.

The exact camera for the primary raw-GPS approximate comparison is the already established `v512-1758867871954214` in `docs/v512-camera-poses.json`: X 42.975, Z −996.4182, height 1.68 m, yaw −6.160238902473894 rad, pitch 0, vertical FOV 53°. The technical close secondary pose is `v512-north-close` (X45.4/Z−1004.6, height 1.68 m, yaw −π/2, pitch −0.13, FOV53). The primary is not calibrated against the source lens/car camera, and the close diagnostic is not a source-photo view.

## Actual CPU QA

`node tests/v512-bollard-audit.mjs` and `./node_modules/.bin/tsc --noEmit` passed (see numerical machine report `docs/v512-bollards-audit.json`). Source SHA-256 `3055e3a4e9bf9eb81149f4ff94d4a03bb962f61051ad3f4a9ebd956a47eb19a6`:

| Metric | Near | Far |
| --- | ---: | ---: |
| Instanced objects | 15 | 15 |
| Added draws (excluding shared shadows) | 2 | 2 |
| Added triangles | 27,920 | 8,772 |
| Tile-owned geometry/instance buffer bytes | 98,900 | 13,548 |
| Shared sphere/base geometry bytes | 57,216 | 19,912 |
| Invalid/nonfinite, degenerate or bad-normal output | 0 | 0 |
| Minimum support clearance from road edge | 0.0700009 m | 0.0674715 m |

The maximum placement error from float32 instance transforms is 1.78 micrometres. Footing bottoms are 1.59–5.41 cm below the sampled support surface, and paving elevations are 4–16 mm above the sampled terrain (±sub-mm numerical roundoff). Actual near study disk clearances: road 0.750 m, footpath 4.872 m, building 33.947 m, water 19.399 m, mapped tree/barrier/signal/crossing controls 6.625 m. No mapped object overlaps the bounded support and no parked-car candidate exists in that tile. Far lacks footpaths/mapped points by existing LOD design, not a removed source feature. 382 unrelated tile/LOD callback invocations delegate unchanged; direct repeat builds use the same shared geometry and separate instance matrices. The existing near and overview tile JSON bytes have their SHA-256 recorded, and direct callback invocation does not modify them.

Rendering with the integrated runtime is the separate matched-camera QA (parent run). CPU verification alone does not prove matching source image appearance or mobile performance. Remaining differences include much of the real square pavement, its planting and mast, the real surrounding building façades, traffic and visible street life, exact terrain/curb elevations and uncertainties of the inferred row ends. It is a limited local improvement, not final photorealism, an engineering/safety survey or an Android 30 FPS claim.
