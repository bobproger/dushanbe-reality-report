# V5.10 final locked smoke: strict outcome and legacy route caveat

Raw report `docs/v510-final-regression.json` (SHA256
`f59e9b28b679fb72b17f4767d1253599421b723b0fd60570be750e91715b9c45`),
candidate `index-BHKryUSz.js` SHA256
`9f638aa5a344207e7eeb5377cb13a1e468943b7e8face4f25f0473fa9d6e34d7`.

**15/16 strict assertions passed.** The one strict count mismatch is
retained as false in the raw report. It is not a failed launch, visual
regression or a changed legacy version gate. No rerun has been represented.

- Preserved 5,000,000 m², 192 tiles, all 384 near/overview geodata files,
  1,219/1,219 other static paths (416,849,008 bytes), exact source hashes.
- Explicit V5.10 string, 5.9 and default 5.1 all launch on actual WebGL2
  LOW 544×306 internal. All nine actual runtime frames nonblank; active
  tile bounds and no pending/errors verified. No errors JS/console/HTTP/
  outgoing network; 12 intentionally aborted stale tile requests in V5.10.
- Actual combined south draw reduction controlled within the exact same
  scene: 1,244→1,054 calls, 1,924,440 triangles unchanged. 380 original
  submitted billboard matrices and all other draw submissions exactly
  identical. Shadow 197 calls /733,948 tris unchanged. Actual PNG exact.
  This validates the isolated V5.10 pool result on the final combined binary.
- Actual Tehron crossing node 4747731181: 10 painted marks, 96 triangles,
  16.8280278 m² painted. OSM approach 1595889008: four marks, 99 triangles,
  5.3134 m² painted, zero prior-paint overlap/failures in that tile build.
- Civic OSM 1092558959 near tile r01c07 has 4 actually present visible
  specialized batches (9,134 stone; 17,426 trim; 3,375 glass; 1,890 frame
  triangles). Preserved V5.9 arc has five visible specialized batches.
  V5.9 ramp remains visible at intended pose with 3,171 triangles /8
  representative treads; cypress loaded and 11 local SW candidates active.

## The strict legacy north comparison

The default V5.1 north gate matched the preceding locked capture's image
SHA256 and all compared geometry telemetry exactly. V5.9's first arc pose
also matched image SHA256 and all compared geometry telemetry exactly.
V5.9 north **image SHA256 also exactly matches**, but renderer counters
differ by a small amount:

| Requested same north camera | Previous V5.9 report | Combined V5.10 bundle, explicit V5.9 | Change |
|---|---:|---:|---:|
| Draw calls | 186 | 190 | +4 |
| Submitted tris | 357,740 | 358,722 | +982 |
| Loaded outer batches | 231 | 235 | +4 |
| Loaded outer triangles | 337,797 | 338,779 | +982 |
| Near tiles | 7 | 7 | 0 |
| Far tiles | 9 | 10 | +1 |
| Total active tiles | 16 | 17 | +1 |

The route histories are **not identical**: earlier 5.9 north was reached
after ramp, while this run reached north directly from arc.
`V3Streamer.update` retains a previously active tile in the far band
(`d < f + (old ? 80 : 0)`), specifically to avoid repeated load/unload.
The observed difference exactly matches an extra loaded far tile's
aggregate outer geometry; both captures show the same pixels, close
tile count and version-gated absence of the new V5.10 art/pool. This is
consistent with the existing hysteresis and insufficient evidence of a
legacy regression. Exact retained tile ID was not exposed by runtime
telemetry, therefore not asserted.

The raw all-strict-pass flag remains false. Do not claim 16/16. All
functional gates, optimization proof, geometry preservation, visible
image matching and local network checks passed; only exact route-dependent
legacy north counters differ.

Rapid teleport bounce retirement 7→104, active16, peak22, pending0.
First and returned south counts differ with LOD/hysteresis history; not
a memory plateau claim or measured long-term device test.

All measurements were on ANGLE SwiftShader software. Physical Android,
sustained FPS, thermal throttling and real GPU timing remain untested.
