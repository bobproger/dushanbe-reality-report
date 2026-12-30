# V5.4 photo-led local draft — central Communications complex, 30 Dec 2026

## Evidence
Six private real Mapillary views, 23 April 2026, around the central intersection:
[2197233991025417](https://www.mapillary.com/app/?pKey=2197233991025417),
[1851906415448753](https://www.mapillary.com/app/?pKey=1851906415448753),
[2022514638615365](https://www.mapillary.com/app/?pKey=2022514638615365),
[1584256505986069](https://www.mapillary.com/app/?pKey=1584256505986069),
[4270139466534575](https://www.mapillary.com/app/?pKey=4270139466534575),
[2167979970639672](https://www.mapillary.com/app/?pKey=2167979970639672).
The first three were previously broadly screened in V5.3 and now separately opened; the latter three are new V5.4 photos individually inspected. No source pixels published.
The matching OSM central three tower parts 1069549958, 1069549959, 1069549960 and podium 1069827450 were already included. A [2015 project announcement](https://asiaplus.news/en/2015/04/18/rahmon-attends-groundbreaking-ceremony-construction-of-communication-services-complex/) identifies the communications complex and planned tower arrangement, but is **not** a completed-building height survey.

Street photographs show the tapered/chamfered tower silhouettes, pale broad stone strips, blue reflective glazing with narrow horizontal divisions, visible vent openings near the crowns, a lower pale podium with central clustered arches, contrasting metal screens and gold-toned round ornament. Existing V5.3 low-detail runtime had broad opaque-looking navy panels, missing visual glazing division and crown vents, dark-heavy podium and empty black-looking side apertures. Three actual baseline WebGL captures demonstrated the discrepancies (not fully calibrated camera matches).

## Correction
Optional query `?version=5.4`, preserving V5.3/V5.2 and published V5.1.
- Corrected light stone palette, broader vertical strips, increasingly reflective blue-gray glazing and explicit reuse of actual existing licensed filtered HDRI environment for target materials only. Three.js otherwise overrides per-material environment intensity with the scene setting; this reuse adds no new texture.
- Far LOD now retains actual geometric horizontal divisions, narrow spandrels, material variation, and roof vent rhythm; these were absent as visible detail when the tower occupied much of the frame.
- Podium light stone base, cornices and pilasters, glazed arch pane divisions, approximate diamond screens at two bays, and small round gold-toned medallion. The photograph does not provide exact lattice pattern or emblem details; these are explicitly approximations. No invented reproductions of lettering, banners or portraits.
- OSM footprint, height estimates, building object positions, three tower arrangement, prior skybridges, and unrelated objects are unchanged. No measured height correction from the planning-era report; no hidden interior details added.
- Existing V5.3/V5.2 bridges remain optional in the local draft. Current website remains V5.1.

## Quality process and limits
First render improved crown and glass divisions but remained overly dark; second pass explicitly reused the existing HDRI for those materials and corrected roughness/reflectance. Third added the visible lattice openings and arched glazing frame divisions. Current output is still not photorealistic, especially street surface, vegetation and surrounding buildings; sunny simulated atmosphere differs from clouded reference. Camera matches use source GPS + headings and an estimated upward pitch; lens, precise height, and road grade are not calibrated. Three real 1920×1080 before/after pairs are captured, with identical in-game positions/orientations. Actual photo heights and widths remain estimates and original geodata is preserved. Tests are software WebGL/CPU, not a phone performance claim.

Final CPU audit: 7/7 checks pass, all geographic positions and building counts retained, geometry of unrelated buildings unchanged, far LOD target buildings remain at 8–9 draw calls each (isolated building/LOD geometry; not total application). Disabled V5.4 architecture is byte-equivalent to original V5.3 architecture geometry across all 845 LOD meshes, SHA-256 4b536ea57ca945584bc85a8f397dc45de551f34b8f69287399c0b04feb390852. Runtime old-version V5.3 gate test passed. Because asynchronous LOD preparation can differ between captures, pixel hashes of independently booted V5.3 frames are not claimed identical, although individual target geometry is byte-identical when V5.4 is disabled. All three before/after same-camera pairs: native Full HD, different verified image SHA, no page/HTTP errors; camera calibration remains estimated. V5.4 remains a local draft, not deployed.
