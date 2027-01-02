# Stage 37: the map corrected after dated photographs
Owner's request: collect real photos of Dushanbe and change everything in the map that disagrees with them; houses only from photos, trees and small details may be free. Sources: [PHOTO_SOURCES37.md](PHOTO_SOURCES37.md). `?photoStreets=0` shows the former streets, planting and lamps (houses and models stay new).

## Changed
| Place | Before | Now |
|---|---|---|
| Ikromi street | narrow, one lane each way | 15.5 m, four lanes, double solid line, grass verges, rows of old plane trees, tall fence with conifers |
| Tehron street | 6.7 m between kerbs | 10.2 m, yellow-black kerbs moved out, two-metre dashes, zebras lengthened |
| Tehron lamps | ordinary lamps | spiral masts of white tubes on gilded plinths, flag-coloured pillars between them |
| Square | empty edge | flower bed along Tehron, row of white candelabra |
| Rudaki | thin planting | plane trees at the kerbs, low fence and pergola on the median |
| Rudaki 42 | flat portico, guessed ornament | portico, capitals, rosettes, doors, attic relief and cornices after the photos; 83,668 triangles instead of 94,852 |
| House 793219316 | invented brown facade | red render, tall white window strips, white cornice, 12.6 m |
| House 1585898371 | invented brown facade | plain white volume, about 13.5 m, windows not visible in the photo |
| Nine small houses | invented brown facades | plain outline, see PHOTO_SOURCES37.md |
| Plane tree | leaves about 50 cm, black and white bark | leaves about 25 cm, olive grey-brown bark |

Heights and facade rhythm are read off perspective photos and are estimates, not a survey. The relief of the parliament frieze is a procedural likeness, not a copy of the sculpture. Tree positions in the rows are regular, not surveyed. Photos are from 2009 to January 2020; anything rebuilt later is not covered.

## How it works
- `scripts/assets/stage37/streets.py` (shapely >= 2.1) writes `public/geo/photo_streets_stage37.json`, an in-memory patch. `road-surfaces.json`, `local.json` and `street_details.json` stay byte-identical because other modules pin their hashes.
- `src/photoStreets.ts` applies the patch and holds the small objects; `src/main.ts` holds the house styles `outline` and `ikromiRed`.
- `scripts/assets/stage37/parliament.py <old glb> public/models/old_parliament.glb`; the input is the Stage 36 file (`git show e53f79f:public/models/old_parliament.glb`).
- `scripts/assets/build_base_lod.mjs` refreshes one model in `public/models/lod`.

## Checked (software WebGL, not a phone)
`tsc`, `vite build`, `qa/smoke_normal33.mjs`, `qa/smoke_touch33.mjs`, `qa/test_motion33.mjs`, the APK play test. Occluders rebuilt; 8 runs of random views compared with and without occlusion, deviations stored as `keep`. Submitted triangles per view, phone profile:

| View | `?photoStreets=0` | Stage 37 |
|---|---|---|
| Tehron | 267k | 362k |
| Square | 256k | 340k |
| Ikromi | 37k | 166k |
| Rudaki | 146k | 255k |
| Parliament | 113k | 113k |
| From a roof | 299k | 397k |
