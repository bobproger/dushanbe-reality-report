# V5.3 local draft / 30 Dec 2026

## Evidence and problem
Private review of fresh real Mapillary frames from 19 June 2026:
- https://www.mapillary.com/app/?pKey=1018512410563860, x≈−963.833m, z≈−1021.147m, east-facing. Both gold upper and white patterned lower side ribbons remain visibly ahead of the camera.
- https://www.mapillary.com/app/?pKey=1022501923563019, x≈−904.001m, z≈−1044.415m, west-facing. Gold/light crossing panels with spiral-decorated towers and floral lamps alongside the road. Camera GPS is about 18m off the mapped nearest lane, so compare using an estimated lateral alignment, not a measured pose.
- https://www.mapillary.com/app/?pKey=1917525635626677 and https://www.mapillary.com/app/?pKey=995759779730750 show a distinct adjacent eastern interchange, not edited in this correction.

The V5.2 actual runtime with estimated same-camera alignment showed no large ribbons in the eastward frame; the existing model only placed the ornaments in tile r00c00. The new observations support continued large ornament structures in tile r00c01 along mapped OSM bridge roads 23344844/23426297 and outer pedestrian ways 1044690085/830429624. No raw photographs included.

## Implementation
New optional `?version=5.3` keeps V5.2 ornament module and adds the adjacent segment in tile r00c01 only, with broad gold-colored crossover bands, contrasting light panel, six approximate spiral-decorated towers, floral lampposts. Anchors follow the mapped footway geometry and existing inferred bridge height, not guessed levels. Rendering batches near and far geometry, no road or tile coordinate changes. New dedicated muted warm-metal material uses existing material library and preserves previous versions. This is not an exact or engineering-validated reconstruction; tower count, spacing, shape, and height are illustrative estimates driven by photographs, and exact lattice pattern is not known. No geometry added to a distinct interchange merely on unsurveyed assumptions.

## Limitations
Source poses are not calibrated. Real photographs are driver height with dashboard/cars. Camera height uses modeled road deck plus 1.68m and lane-aligned x/z. Views reveal remaining missing urban backdrop outside AOI, generic asphalt and terrain, old assumed road grade (the real deck slope needs survey), no real traffic and imperfect material/ornament detail. The local draft is **not deployed**. Existing V5.1 website remains unchanged. No Android FPS asserted.

## Visual iteration and tests
First run introduced correct missing large forms, but a neutral metal scan test rendered too dark and lost the gold reference color. That material was rejected; verified final draft uses the prior licensed gold scan, reduced metalness, increased roughness and subdued vertex tints. The current before/after comparison is two actual native 1920×1080 WebGL2 pairs at identical aligned game cameras (four original frames), both passed, distinct SHA-256 and no page or request errors. Six CPU geometry checks passed, including road-center clearance (minimum 9.815m versus 6.05m modeled half-width), no tile duplication, grade anchoring to inferred walkway, input unchanged, version guard and far LOD. The near tile adds 7,000 triangles to the isolated build and far 3,208. This is not a measured photorealistic recreation, nor a physical clearance or Android benchmark.
