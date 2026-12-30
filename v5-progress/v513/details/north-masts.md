# V5.13 — bounded photographed north Rudaki supports and suspended lines

## Evidence and scope

The existing GIS/photographic study in `docs/v512-next-geo-evidence.json` identified a bounded segment of north Rudaki / OSM [643299334](https://www.openstreetmap.org/way/643299334), tile r01c07, south of the junction approaching the V5.12 bollard square. Photographs from June 19, 2026 show plain pale round tapered utility masts, slim curved paired road luminaires and multiple transverse/parallel overhead suspension wires. The visible right roadside green strip is independently handled by the V5.13 verge/vegetation work. The pole type and presence of overhead wiring are well supported; the exact individual poles, position, height, wiring route, hardware dimensions, west anchors, electrical purpose and date-specific condition are **not surveyed**. This is an approximate visual reconstruction without engineering or operating-utility claims.

Four previously decoded/verified cached images were re-viewed, showing:
- [1059565250062575](https://www.mapillary.com/app/?pKey=1059565250062575), 2026-06-19 12:48:46 UTC, X40.1711/Z−891.2151: close light-gray plain tapered round mast, farther curved slender light arm, cross lines and paired longitudinal wires.
- [1948961739121927](https://www.mapillary.com/app/?pKey=1948961739121927), 2026-06-19 12:48:42 UTC, X40.1712/Z−864.6814: two narrow bent arms at different heights, mesh/wire supports overhead behind trees.
- [27422485277413916](https://www.mapillary.com/app/?pKey=27422485277413916), 2026-06-19 12:48:45 UTC, X40.1711/Z−884.2326: near plain cylindrical pole and two visible upper cross-wire mounts; parallel overhead contact-like lines; grass and pale walkway.
- [1690507938923485](https://www.mapillary.com/app/?pKey=1690507938923485), 2026-06-19 12:48:41 UTC, X40.1712/Z−859.0953: same general plain pale masts and narrow curved arms, overhead pair in moving sequence.

All four cached thumbnail SHA-256 values exactly match the earlier source evidence. No new provider requests, original/thumbnail downloads or newly counted individual frame reviews were made for this implementation. Source IDs, hashes, dates and public canonical references are in `docs/v513-mast-reference-reuse.json`; raw reference image pixels are not bundled. Images remain reference-only (Mapillary CC BY-SA 4.0 as recorded in the earlier study). OSM geography is ODbL. The existing CC0 Poly Haven concrete_floor_03 scan is reused for pale concrete-like mineral with a local neutral colour normalization, its normal and roughness maps remain; all other material colours/shapes are authored here.

## Implemented geometry

`src/v513-north-masts.ts` exports `extendV513NorthMasts(base,floor,mats)`. It is a V5.13-specific wrapper; all prior versions retain their old callbacks and source geography.

- Exactly the study's 8 representative physical pole locations: four eastern locations (three fitted light arms and one plain support), four western inferred suspension anchors. Their z stations are −834, −863, −896, −923 m. All within owner tile r01c07, away from the northern junction and V5.12 sphere row. The western mounts are inferred from the visible suspension topology and GIS space, not directly geolocated poles.
- Tapered light-gray mineral cylindrical supports with slight cap bevel and buried feet, heights 7.7/8.2 m and maximum body radius 0.215 m. Thin two curved/slim metal arms, flattened bevelled heads and non-emissive frosted lower lenses reproduce the observed form on three of the east supports. No emblem, banners, pole electrical specification or unsupported ornament is invented.
- Four bounded cross-suspension stations, each two shallow-sag transverse wires physically connected at pole strap/clamp locations. One representative paired longitudinal contact-like line only above the mapped east carriageway, offset ±0.38 m from the actual centerline, with six connected sections (three for each line), eight vertical hangers, and clamps. Endpoints terminate at the first/fourth suspension supports; the real unknown network outside the 89 m scope is not drawn. The renderer samples actual composite terrain and generated asphalt level; the complete wire network is omitted if site/mount/height checks are invalid. Not a real electrical diagram or official utility inventory.
- Real cylindrical cable meshes near; merged into one tile-local batch and disappear in far LOD since millimetre-scale cables are subpixel. Masts/arms use shared instanced meshes near and far; far omits lens geometry and simplifies radial subdivisions. No new shadows from wires; actual pole/arm shadows obey existing near renderer.
- Only inferred candidate trees directly conflicting within 1 m of the mast footprint are blocked; mapped tree locations remain untouched. The eight separately proposed trees in the GIS study have no collision with the network using a deliberately conservative crown-radius estimate (0.46× tree height). Individual unrelated generated canopy shape/branch positioning is not surveyed or exhaustive.
- No optional road drain/grille, street furniture, ornate hanging banners, new lamps beyond the studied four stations, roadside signs or vehicles were added. Broader surrounding façades, lanes and real traffic remain outside this correction.

## CPU geometry and collision audit

`./node_modules/.bin/tsc --noEmit` and `node tests/v513-mast-audit.mjs` both passed. Source SHA-256: `ead383065b2aa4dbb29e0dce9a0111cc7ca272ea991b09595e5aa32ccde93174`. Full result `docs/v513-mast-audit.json` verifies actual emitted Three.js geometry, instance matrices, actual immutable OSM near/far tile data and globally triangulated terrain.

| Metric | Near | Far |
|---|---:|---:|
| Mast instances | 8 | 8 |
| Added batches/draws excluding shadow passes | 5 | 3 |
| Added triangles | 15,984 | 2,952 |
| Added tile-owned geometry/instance buffer bytes | 609,280 | 704 |
| Invalid vertices, degenerate triangles, bad normals | 0 | 0 |
| Maximum XY placement error | 1.876 μm | 1.876 μm |
| Highest buried foot relative to ground | −0.0536 m | −0.0536 m |

CPU sampled 3,528 points along the exact emitted wire polyline segments:
- Minimum cross-cable clearance above generated asphalt, including cable radius: 6.651 m.
- Minimum longitudinal cable clearance above generated asphalt, including radius: 5.542 m; nominal anchor target is 5.65 m, shallow sag 3.5 cm and DEM/interpolation variation alter intervening clearance.
- Minimum mount distance to top of physical pole: 0.350 m. Both upper/lower cross supports terminate on masts; all paired longitudinal sections meet matching hanger endpoints; hangers join actual segmented cross wire to within 1 mm.
- Minimum conservative crown estimate distance to proposed trees: 4.945 m. Minimum building footprint margin: 10.231 m.
- Minimum 0.31 m study disk clearances: road 1.140 m, mapped path 3.651 m, building 9.931 m, water/fountain 19.874 m, mapped control point 31.501 m.
- 382 unrelated tile/LOD invocations return delegated output unchanged. Rebuilding the owned tile shares geometry and uses separate instance matrices, source tile objects remain unchanged, and disposal leaves shared source material maps untouched.
- Guard deliberately tested with an impossible raised terrain case: entire wire network omitted, no dangling or partial lines.

These clearances are renderer-space checks, not electrical design, legal traffic clearance or survey certification. Real source-camera lens parameters and optical height are uncalibrated. For matched browser renders use the previously studied raw-GPS primary camera X40.1711/Z−891.2151, yaw −6.181546682896943 equivalent +0.1016386 rad, 1.68 m camera height, pitch0, vertical FOV53; the corroborating camera X40.1711/Z−884.2326 heading353.8296047° sees the closest plain mast more fully. The source photo's true mast position/size and lens are not measured, so before/after matching proves application change, not calibrated source registration. Genuine native browser screenshots and any measured application performance are the parent integration QA, separate from CPU geometry proof. No phone FPS claim.
