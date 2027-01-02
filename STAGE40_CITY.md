# Stage 40: the compact city
Requested by the owner: drop the 1:1 map, build an invented GTA-like city with recognisable places of Dushanbe as close to photographs as possible, movement to match, and high frame rates on weak phones. The former 1:1 square stays reachable as `old.html` in the web build and is not packed into the app.

**What is real and what is not.** 28 places are likenesses modelled after photographs (`PHOTO_SOURCES40.md`), not surveys: many heights and hidden sides are estimates. Streets, distances, the 468 ordinary houses and the river course are invented. The mountain skyline comes from real elevation data, placed closer than in reality. The Rohat teahouse is shown as it stood until 2025, when it was taken down. Screens show no portraits.

Optimizations with numbers and the list of "what if" cases: [ОПТИМИЗАЦИИ_И_ВОПРОСЫ.md](ОПТИМИЗАЦИИ_И_ВОПРОСЫ.md).

## Build the world
```sh
sh scripts/city/make.sh WORKDIR PYTHON        # plan -> geometry -> baking -> public/city, about 1.5 min
python scripts/city/textures.py WORKDIR/tex && sh scripts/city/ktx.sh WORKDIR/tex WORKDIR/ktx KTX   # only after texture changes
python scripts/city/hills.py TILES WORKDIR    # only for a new skyline
```
| File in scripts/city | Purpose |
|---|---|
| `plan.py` | streets, blocks, places, houses, trees, cars, lanes, pavements |
| `kit.mjs`, `parts.mjs`, `houses.mjs`, `lm_a…e.mjs` | building blocks, ordinary houses, the 28 places |
| `build.mjs`, `pack.mjs` | three levels of detail per 64 m cell, 20-byte vertices, meshopt |
| `bake.c` | walk grid, sun and sky maps, visibility lists, search for hanging walls |
| `assets.mjs` | arrival points, file table |

Restart the dev server after `assets.mjs`: it re-creates `public/city/c`.

## Checks
| Command | Answers |
|---|---|
| `python scripts/city/checks.py WORKDIR` | hanging walls, slits, reachability, trees and lamps in walls, lanes |
| `node scripts/city/walk_test.cjs [run,drive,bridges,traffic,people,arrive,load]` | movement, cars, draw calls in the real game code |
| `node scripts/city/pvs_test.cjs` | pictures with and without the visibility lists |
| `node scripts/android/play_test.cjs DIR/assets` | the files of the finished APK with real touch events |

Allowed by `checks.py`, looked at one by one: coaches above their wheels, bay windows of Rudaki 42, inclined columns of the stadium, parked planes.

## Options in the address
`q=low|mid|high`, `place=NAME`, `at=x,z,yaw`, `debug`, `clean`, `still`, `test`, `pvs=0`, `dpr=N`, `cars=0`, `people=0`, `trees=0`.

## Limits
No physical phone has been measured. Software Chromium says nothing about phone FPS; the draw calls and triangles do not depend on the machine. Traffic still has short overlaps (4 in 7 minutes with 113 cars). Interiors do not exist.
