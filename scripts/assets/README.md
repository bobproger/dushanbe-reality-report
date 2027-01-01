# Stage 34 offline asset steps
Not needed to run or build the app: results are committed under `public/`.

| Script | Result |
|---|---|
| `build_ktx2.py` (`KTX=<KTX-Software 4.4.2 dir>`) | `public/textures_ktx2/stage34` |
| `build_remote_lod.mjs` | `public/models/lod/remote34` far tiers of landmark models |
| `build_car_lod.mjs` | `public/gameplay/minibus_lod34.*` |
| `build_grunge.py` | `public/textures/stage34_grunge/grunge.png` |
| `vegetation_signals/` | trees, hedges, traffic lights |

`vegetation_signals/` documents how the third-party models were processed. Input GLBs are not redistributed; see the `LICENSES.md` files next to the results for sources. Set `STAGE34_WORK` to a work folder holding `work/mr/<sketchfab id>.glb` (after `mr.mjs`) and the KTX tool under `dl/ktx/`; extra npm packages: `@gltf-transform/core|extensions|functions`, `meshoptimizer`, `sharp`, `@dgreenheck/ez-tree`. Order: `mr.mjs`, `extex.mjs`, `bark_tex.py`, `leaf_tex.py`, `build_trees.mjs`, `bake.cjs` and `sprig.cjs` (need a dev server of that folder on port 5190), `atlas.py`, `shrub_tex.py`, `signal_tex.py`, `build_signals.mjs`, `finalize_trees.py`.

**After any change of tree, hedge, building or ground geometry** re-bake the phone shadow atlas: open `?quality=hybrid&frozenSun=1`, save `Dusti.frozenSun.exportAtlas()` to `public/geo/frozen_sun_stage34.r8` and put `Dusti.frozenSun.info().sourceFingerprint`, byte count and SHA-256 into `frozen_sun_stage34.json`. With a stale fingerprint the app simply shows no baked ground shadows.
