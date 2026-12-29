# V5.1 — NW Ismoili Somoni/Huvaydulloev underpass

## Verified discrepancy and source

The genuine V5 runtime image v5-photo-underpass-1114098834 showed a thin floating railing, bright opening and no substantial concrete slab/support. Source geometry inspection identified two faults: a reversed underside winding (the visible asphalt top used an up-normal correction that the reversed underside did not) and only one of the two actual mapped east-west elevated carriageways being rendered elevated.

Reviewed actual historical photographic evidence, not generated images:
- [KartaView 1114098834](https://api.kartaview.org/2.0/photo/1114098834): 2020, original GPS 38.583967,68.774611, world x−1009.766,z−1084.274, azimuth 182.2°. View south into dark concrete underpass; tall regular rectangular blockwork wall at left/east, low decorative iron railing, broad slab, glazed side bays under deck at right/west.
- [KartaView 1111961594](https://api.kartaview.org/2.0/photo/1111961594): 2020 curved elevated ramp on mapped way 30684005.
- [Mapillary 1629469330579855](https://www.mapillary.com/app/?pKey=1629469330579855): June 19, 2019, x−1012.434,z−1099.356, heading 169.27°. Strong corroboration of long high gray retaining wall with ornate railing, dark concrete opening and glazed side frontage.
- [Mapillary 555723985413249](https://www.mapillary.com/app/?pKey=555723985413249): April 3, 2020, x−1010.584,z−940.157, heading 3.997°.
- [Mapillary 500844237630069](https://www.mapillary.com/app/?pKey=500844237630069): April 3, 2020, x−1021.341,z−889.884, heading 28.195°.
- [Mapillary 944694012945554](https://www.mapillary.com/app/?pKey=944694012945554) and [218587836442691](https://www.mapillary.com/app/?pKey=218587836442691): Sept 8, 2020, x−1018.536,z−898.262 and x−1018.533,z−918.744. Corroboration of the extended tall rectangular gray block retaining-wall type with decorative metal top rail. Reference pixels viewed privately; photos not distributed or projected onto the model. Applicable source terms KartaView/Mapillary CC BY-SA 4.0 in photographic registry. Historic reference dates do not establish exact present-day condition.

## Geometry correction

- Both actual main elevated OSM ways [1594890694](https://www.openstreetmap.org/way/1594890694) and [1597218394](https://www.openstreetmap.org/way/1597218394), tagged bridge=yes layer=1, are rendered as genuine elevated volumes. All original centerline coordinates remain. Nearby actual links/approaches 23344844, 23426297, 1597220715, 23350911, 1589493960, 1589493961, 30684005 and 30684027 taper continuously to ground instead of terminating as floating sections. Mapped adjacent footways 1044690085, 1044708827 and 830429624 receive suitable elevated profiles.
- Effective roadway width 12.1m is an inference from paired vector centerline spacing about 12.1–12.4m; the previous inferred 13.4m surfaces overlapped. Raw OSM records and immutable V5 delivery unchanged. This is not an independently surveyed lane width.
- Asphalt remains above the closed concrete structural prism. Each segment has six oriented faces: outward sides/end caps, upward top 2.2cm below asphalt to prevent z-fighting, and downward bottom. Dedicated real CC0 concrete/stone PBR material, double-sided, metric vertical UVs and shadow behavior. Main deck thickness .88m and requested clearance 4.85m are engineering-scale *visual estimates*, not official measured dimensions; independent audit reported approximate clearance 4.852–5.018m at four actual crossing coordinates relative to the processed DEM.
- Continuous side abutment sections hold both slabs without a central obstruction. Individual structural polygons are checked against both lower mapped carriageways 666188755 and 201618919 and other lower roads, paths and mapped buildings. Local east retaining wall approximates observed height and block course character with physical parapet detail; west photo-visible glazed side bays have framed glass planes, solid piers/plinth/back geometry. Localized reconstructed wall extent near the bridge is not a surveyed trace of the whole long southern retaining wall. Precise wall location/dimensions, commercial glazing details and ornamental motifs are inferred; no invented businesses.
- All new bridge changes are guarded by visualV51. Legacy V5 mode does not activate the new support or material geometry.

## Validation

Independent CPU audit docs/v51-bridge-regression.json passed all 8 checks on current module, including closed prism normals, finite mesh faces, mapped paired deck geometry, lower-road clearances, support footprint safety, connected approach and both pedestrian tapers, and V5/V5.1 version guard. Actual 105 checked support pieces (38 abutment/39 retaining/28 bays), zero map conflicts; 6,358 finite faces. TypeScript passed after final patch. Rendering on real browser/WebGL is separately verified by the final production QA capture; no Android hardware claim.
