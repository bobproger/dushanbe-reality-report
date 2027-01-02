# Душанбе: compact city
A GTA-like walk and drive through an invented compact city with 28 recognisable places of Dushanbe: Dusti square with the Somoni monument, the 165 m flagpole, the National Library and Museum, Istiqlol, Kohi Navruz, the cathedral mosque, the station, the airport and more. Three.js and TypeScript, runs in a browser and as an offline Android app.

- What was built, how, and what is invented: [STAGE40_CITY.md](STAGE40_CITY.md)
- 20 optimizations and "what if" cases (Russian): [ОПТИМИЗАЦИИ_И_ВОПРОСЫ.md](ОПТИМИЗАЦИИ_И_ВОПРОСЫ.md)
- Photographs looked at: [PHOTO_SOURCES40.md](PHOTO_SOURCES40.md); authors and licences: [public/city/CREDITS.md](public/city/CREDITS.md)

```sh
npm ci
npm run dev        # http://localhost:5173/
ANDROID_HOME=<Android SDK> node scripts/android/build.mjs   # the app, about 86 MB, see android/README.md
```
Phone: left thumb walks or steers, right thumb looks; buttons for run, jump, getting into a car. Keyboard: WASD, Shift, Space, F for a car, M for the map, Esc for the menu.

# The former 1:1 map of Dusti square (`/old.html`)
Playable Three.js / TypeScript reconstruction study of a 500 × 500 m section of central Dushanbe. This repository snapshot is the complete current verified web application's source and runtime assets, not an Android APK or Unity project. Geographic origin latitude 38.57393, longitude 68.78536; 1 unit = 1 m, X east, Y up, Z south. Core map unchanged from Stage31. App uses independently licensed GIS data and authored building geometry, **not** original 2GIS mesh/vector exports or a survey-grade copy.

## Stage 34
Realistic trees, hedges and lawn, ready-made traffic lights, weathered PBR ground, GPU-compressed textures and far LODs: see [STAGE34_REALISM.md](STAGE34_REALISM.md) for flags, measurements and limits.

## Stage 35
Cluster LOD, software occlusion culling, dynamic resolution with an upscaler, 4x MSAA and an on-device benchmark (`?bench=1`): 45 % fewer triangles in the heaviest view. Flags, numbers and limits: [STAGE35_OPTIMIZATION.md](STAGE35_OPTIMIZATION.md).

## Stage 37
Streets, lamps, planting and houses corrected after dated photographs: [STAGE37_PHOTO_MATCH.md](STAGE37_PHOTO_MATCH.md), sources: [PHOTO_SOURCES37.md](PHOTO_SOURCES37.md).

## Stage 38
New parliament, National Library with its park, telecom towers, Rudaki 42 and the square rebuilt after photographs of 2018-2026: [STAGE38_PHOTO_REBUILD.md](STAGE38_PHOTO_REBUILD.md).

## Run
Node.js 20.19+ or 22.12+ recommended (Vite 7).
```sh
npm ci
npm run dev
```
Open `http://localhost:5173/old.html?drive=1&quality=hybrid&perfCull=1` (add `&car=1` for the minibus); fallback `?drive=1&quality=low&perfCull=1`; remove drive=1 for scene-only survey camera. `npm run build` makes static dist with root-relative asset URLs; run `npm run preview` or serve dist via HTTP (not file://). All runtime maps/models/audio are bundled locally; initial npm dependency installation needs a package registry.

## Controls and behavior
See [STAGE33_CONTROLS.md](STAGE33_CONTROLS.md) for mobile and keyboard operation. Starts walking near driver door; analog touch joystick, independent right-side camera look, sprint, enter/exit while stopped, vehicle steering/throttle, brake/handbrake, approximate cabin camera, real recorded sound (button user gesture required). Graphics LOW/FAST/HYBRID/HYBRID+/HIGH/ULTRA, diagnostics and adaptive resolution. No physical phone FPS result: HYBRID targets 30 FPS, does not guarantee it.

## Source and evidence
- `src/` TypeScript scene, physics/movement, controls, rendering/optimization modules.
- `public/geo/` mapped and derived geographic support/roads/vegetation/water/terrain data. OSM attribution © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright . SRTM via OpenTopoData; coarse historic elevation, local inferred grades. No proprietary 2GIS files.
- `public/models/` authored GLB landmarks, LOD sidecars, model ID/transform manifest. Ordinary buildings are approximate. User-provided monument was protected through all later material and gameplay stages.
- `public/textures/` CC0 scans and derivatives (Poly Haven, ambientCG), individual manifests/source hashes; HDRI generic sky not actual Dushanbe sky photo. Raw reference photos not included. See per-resource licenses and provenance.
- `public/gameplay/` user-provided derivative minibus and avatar GLBs; adapted CC0 Quaternius/KinemIQ game animations; audio real recordings with per-file source/license credits. Proprietary rights retained by relevant owners; publication does not grant third parties a general license to personal model assets.
- `qa/` exact final controlled input tests, actual runtime captures and report, offline geometry tests. No true mobile-device benchmark. `STAGE33_CONTROL_BUILD_MANIFEST.json` is the verified complete dist SHA256 table, not a duplicate dist.
- New render ROI/performance experiments are not incorporated in this snapshot.

## Known limitations
Not finished production driving physics: simple kinematic vehicle and approximate collisions, mapped road footprint checks, doors remain welded, cabin camera approximate, glass partly transparent via material mask; no usable real door/steering-wheel hand animation, no city traffic. Six authored game motion clips retargeted to supplied character; Unity Editor Humanoid import not verified. Audio is real but from similar vehicles and environments, not field-recorded at this site. Some structures and vegetation are inferred; exact dimensions/material conditions not surveyed. Rendering was tested in software Chromium; real Tecno Spark 20 Pro FPS and thermal behavior remain untested. See QA report.

### Next work for Claude
1. Measure actual FPS, frame time, CPU, GPU, memory and thermal behavior on Tecno Spark 20 Pro and other representative hardware. Keep the verified HYBRID fallback and original map/model assets. Never promise ULTRA on weak hardware. 
2. Address real visual weaknesses through audited photo-reference geometry and licensed scan materials; prefer targeted texture/geometry work to unsupported claims of photorealism. Preserve metric coordinates and height provenance.
3. Improve vehicle mechanics, camera, physical grounding and collision fidelity; a proper vehicle rig, suspension, scripted door/hands and credible driver animation are future work requiring separately validated assets.
4. Optional experimental ROI + remote Somoni120 study (not shipped): software scene at spawn 870,106 submitted triangles versus current 912,084 (−4.6%); six edge pixels differed; finish timing 22.6 versus 17.7 ms on software renderer. This was not a reliable performance gain and is deliberately excluded from default runtime. Revisit only with matched image/physical GPU measurements and fail-open guard, not by silently replacing protected monument geometry.

## Additional renderer research (not active)
[Optional ROI QA and same-camera native ULTRA comparison](qa/optional_hybrid_roi/README.md).
Stable HYBRID submitted 912,084 triangles vs 1,880,856 native ULTRA at the same spawn (software WebGL2). The optional refinement submitted 870,106 (53.7% below native ULTRA; only 4.6% below stable HYBRID); it did not establish sustained speed or phone FPS. Keep stable controls and HYBRID as baseline; use experimental scripts only after independent route/device testing.
