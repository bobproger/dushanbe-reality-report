# V5.5 — Rudaki / Dusti junction road markings, local draft (30 Dec 2026)

## Evidence
Actual frames dated 23 April 2026:
[4270139466534575](https://www.mapillary.com/app/?pKey=4270139466534575),
[1851906415448753](https://www.mapillary.com/app/?pKey=1851906415448753),
[2167979970639672](https://www.mapillary.com/app/?pKey=2167979970639672),
[2022514638615365](https://www.mapillary.com/app/?pKey=2022514638615365),
[1730908071230133](https://www.mapillary.com/app/?pKey=1730908071230133),
[2144027636450005](https://www.mapillary.com/app/?pKey=2144027636450005).
Several positions looking south show a wide white diagonal painted channelization area on the left of the travel path, and alternating dashes in the travel lanes. The north-facing photo 2144027636450005 independently shows the painted separation from the other approach. The V5.4 actual rendering showed largely unmarked asphalt at these positions and interrupted lane markings from short individual OSM way segments. Historical frame [859735297960137](https://www.mapillary.com/app/?pKey=859735297960137) shows a separate older roadway with matte asphalt, double centerline and directional arrows; date 23 May 2020, not evidence of the current central junction paint plan.

## Change
V5.5 option `?version=5.5` adds the two approximate segments of white painted channelization and 12 lane-guide segments. Existing source OSM coordinates, terrain, asphalt extent, road surfaces and buildings unchanged. OSM centerline paths and the actual existing asphalt triangles constrain the placement. The input data explicitly does not survey full road widths or paint; source camera lens, pitch and height are unknown, so this is visually supported **approximation**, not a faithful engineering road plan. The central connector is left clear; old paint is excluded from new polygons.

- 32 candidate diagonal bars in two separated segments, 12 lane-guide segments; 55.19 m² total added paint, 485 triangles in one batched mesh.
- Geometry clipped to actual source asphalt triangles and aligned to their affine terrain interpolation. No overlap with prior paint or outside existing asphalt. New nonmetallic matte paint uses the existing licensed asphalt normal scan without new texture copies.
- Actual previous centerline widths are inferred; minimum channelization strip distance from mapped roadway centerline 2.1967 m and connector 2.1967 m, guide distance 1.615 m from approach centerline. These are software geometric constraints, not traffic engineering or actual road dimensions.
- Existing CC0 Poly Haven asphalt textures remain at physical scale: [Clean asphalt](https://polyhaven.com/a/clean_asphalt), [Asphalt 03](https://polyhaven.com/a/asphalt_03), and [Asphalt 04](https://polyhaven.com/a/asphalt_04). In V5.5 modestly raise anisotropic filtering for road textures on LOW from 2 to available 4, without new texture uploads. No claim that microscopic road detail was copied from a street photo.

## Verified actual runtime
8 CPU terrain/geometry validations in `v55-rudaki-markings-audit.json`; 8 CPU actual mesh validations in `v55-runtime-audit.json`, finite vertices, upward normals, terrain offset, source scan reuse, unchanged city data. Vite + TypeScript built. Three same-camera native 1920×1080 WebGL before/after pairs at source GPS and approximate heading/pitch, plus a technical 45cm asphalt comparison, all capture checks pass. Initial fast capture lacked multisampling and showed subpixel stripe aliasing. Rechecked normal anti-aliased launch of both versions; distant lines smoother, all four pairs pass. Images are actual runtime render, software GPU compatibility only, no Android performance claim.

General realism is insufficient: building backdrop, landscaping, ground relief and paint exact layout/edge wear remain approximate. This only corrects the visible missing type of markings and guide line continuity. The existing public V5.1 remains the default; V5.5 is a local cumulative draft, not a deployed final version.

## Source provider stop
Official Mapillary metadata API returned HTTP 503 at 00:33 UTC after 215 new successful decodes in this run. The script set its stop flag and finished without retries; KartaView was already paused following repeated 503. Do not bypass, reset/clear stop flags, or restart bulk without verified official service recovery and authorization/public limits. Review the sources' official availability at a later scheduled run. Preserve delivered counts as decoded file hashes, not proof of individually reviewed images.
