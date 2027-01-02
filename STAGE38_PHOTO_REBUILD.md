# Stage 38: landmarks and square rebuilt after photographs of 2018-2026
Continues [Stage 37](STAGE37_PHOTO_MATCH.md): newer photos were found (YouTube preview frames, posts of Telegram news channels), so everything that had changed since January 2020 was corrected. Where photos disagree, the newest one wins. Sources with dates: [PHOTO_SOURCES37.md](PHOTO_SOURCES37.md).

## Changed
| Place | Before | Now |
|---|---|---|
| New parliament (1375030279) | part of a generic block | whole visible part: white granite, portico, carved frieze, star lattice, blue mosaic dome, park with pools, trees and lamps |
| National Library (528417503) | flat front, wrong bays | concave front, portal, corner turrets and lanterns, three flights, blue cascades, terrace |
| Park before the library | plain paths | promenade with chevron paving, raised salvia beds, globe lamps, benches, bins, thujas and spruces |
| Telecom complex, Rudaki 57 (1069549958/959/960, 1069827450) | glass boxes | blue curtain wall between light bands, bridges, perforated screens, rounded portal with dome, arched shop windows, gilded inscription |
| Rudaki 42 (528417507) | corner blocks guessed | corner blocks, links and the wing along the avenue |
| Dusti square | plain slabs | diagonal grey and rose granite, begonia and salvia beds, clock tower |

The LED screen of the telecom complex stays dark on purpose.

## Limits
Heights, bays and depths come from camera fits on perspective photos and are estimates, not a survey; the 70 m of the parliament is the published figure. Sides that no photo shows repeat the visible ones (towers) or stay plain (library rear, podium rear). Houses without any photo keep the plain outline listed in PHOTO_SOURCES37.md. All textures are drawn by the scripts, no pixel of a photo is used. Only the 500 x 500 m map is covered, not the whole city.

## How to rebuild
Scripts in `scripts/assets/stage38/` (see [scripts/assets/README.md](scripts/assets/README.md)). The first argument of each `build_*.py` is any GLB, only its container is reused. Street, park and planting data: `scripts/assets/stage37/streets.py`. Then run remote and base LOD, clusters, KTX2, occluders, verify and merge, and the shadow bake, in that order.

## Checked (software WebGL, not a phone)
`tsc`, `vite build`, `qa/smoke_normal33.mjs` 7/7, `qa/smoke_touch33.mjs` 17/17, `qa/test_motion33.mjs`, play test of the 1.2 APK 12/12. Occluders rebuilt (28 solids, 202 boxes); 4 runs, 615 random views, compared with and without occlusion: 8 differed, 11 cells were added to `keep`, and 4 differences of at most 23 pixels could not be assigned to a cell. Submitted triangles per view, phone profile:

| View | Stage 37 | Stage 38 |
|---|---|---|
| Tehron | 362k | 390k |
| Square | 340k | 377k |
| Ikromi | 166k | 166k |
| Rudaki | 255k | 256k |
| Parliament | 113k | 116k |
| From a roof | 397k | 344k |

No physical phone has been measured.
