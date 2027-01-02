# Stage 34, 35, 37 and 38 offline asset steps
Not needed to run or build the app: results are committed under `public/`.

| Script | Result |
|---|---|
| `build_ktx2.py` (`KTX=<KTX-Software 4.4.2 dir>`) | `public/textures_ktx2/stage34` |
| `build_remote_lod.mjs` | `public/models/lod/remote34` far tiers of landmark models |
| `build_base_lod.mjs <osm id> <glb>` | one model in `public/models/lod` |
| `stage37/streets.py`, `stage37/parliament.py` | `public/geo/photo_streets_stage37.json`, `public/models/old_parliament.glb` |
| `stage38/build_parliament.py`, `build_library.py <any glb> <out.glb>` | `public/models/new_parliament.glb`, `national_library.glb` |
| `stage38/build_telecom.py <any glb> public/models` | `public/models/telecom_*.glb` |
| `stage38/rudaki42.py <stage37 glb> <out.glb>` | `public/models/old_parliament.glb`; input `git show 9130f54:public/models/old_parliament.glb` |
| `stage38/square_textures.py` | `public/textures/square_*`, `park_*`, `forecourt_slab` |
| `build_car_lod.mjs` | `public/gameplay/minibus_lod34.*` (body tiers, 4 wheel levels) |
| `build_clusters.mjs`, then `build_clusters.mjs merge` (models that were not rebuilt keep their entry) | `public/models/clusters35` cluster levels of the landmark models |
| `build_clusters.mjs car` | `public/gameplay/minibus_clusters35.*` |
| `build_occluders.cjs <preview url>` | `public/geo/occluders_stage35.json` solids for the occlusion buffer |
| `verify_occluders.cjs <preview url> seed seconds out.json`, then `verify_occluders.cjs merge out.json` | random views with and without occlusion; differing cells are stored as `keep` |
| `build_grunge.py` | `public/textures/stage34_grunge/grunge.png` |
| `vegetation_signals/` | trees, hedges, traffic lights |

Stage 35 order: clusters, then occluders, then verify and merge. Rebuilding the occluders drops the `keep` cells. The `.cjs` scripts need Playwright and a running `npm run preview`.

`vegetation_signals/` documents how the third-party models were processed. Input GLBs are not redistributed; see the `LICENSES.md` files next to the results for sources. Set `STAGE34_WORK` to a work folder holding `work/mr/<sketchfab id>.glb` (after `mr.mjs`) and the KTX tool under `dl/ktx/`; extra npm packages: `@gltf-transform/core|extensions|functions`, `meshoptimizer`, `sharp`, `@dgreenheck/ez-tree`. Order: `mr.mjs`, `extex.mjs`, `bark_tex.py`, `leaf_tex.py`, `build_trees.mjs`, `bake.cjs` and `sprig.cjs` (need a dev server of that folder on port 5190), `atlas.py`, `shrub_tex.py`, `signal_tex.py`, `build_signals.mjs`, `finalize_trees.py`.

**After any change of tree, hedge, building or ground geometry** re-bake the phone shadow atlas: open `?quality=hybrid&frozenSun=1`, save `Dusti.frozenSun.exportAtlas()` to `public/geo/frozen_sun_stage34.r8` and put `Dusti.frozenSun.info().sourceFingerprint`, byte count and SHA-256 into `frozen_sun_stage34.json`. With a stale fingerprint the app simply shows no baked ground shadows.
