"""Optional, independent low-poly static collision model. All coordinates align to the game GLB."""

from geometry import *
from package_models import glb, DEST
from export import UNIT

M = "Collision"


def ramp(base, end):
    # base and end are tuples of (y, half-width, front, rear, chamfer)
    loops = []
    for y, w, front, back, k in (base, end):
        p = rect_chamfer(0, (front + back) / 2, 2 * w, front - back, k)
        loops.append(xyz(p[:, 0], y, p[:, 1]))
    low, high = loops
    for j in range(len(low)):
        quad(M, low[j - 1], high[j - 1], high[j], low[j])
    polygon(M, high, [0, 1, 0])
    polygon(M, low, [0, -1, 0])


def collisions():
    # A few ramps avoid forcing a walking controller to climb every granite riser.
    ramp((0, 576.98, 514, -445, 135), (54, 515, 451, -389, 117))
    ramp((54, 484, 417, -390, 111), (64, 468, 403, -376, 109))
    ramp((64, 401, 374, -379, 95), (87, 357, 341, -347, 79))
    slab(M, 0, 157, 483, 281, 87, 89, 28)
    for y, h, w, front, bk, k in [
        (54, 35, 475, 174, -382, 132),
        (89, 33, 437, 130, -349, 114),
        (122, 38, 392, 89, -318, 95),
    ]:
        slab(M, 0, (front + bk) / 2, w * 2, front - bk, y, y + h, k)
    block(M, -248, 248, 86, 171, -370, -265)
    block(M, -94, 94, 89, 180, 63, 218)
    block(M, -65, 65, 180, 202, 82, 188)
    block(M, -27, 27, 89, 101, 213, 249)
    block(M, -76, 76, 160, 182, -203, -113)
    # Monument and guardian envelopes.
    slab(M, 0, 129, 72, 66, 202, 443, 14)
    block(M, -51, -28, 361, 522, 130, 180)
    block(M, 26, 56, 335, 397, 129, 181)
    for s in (-1, 1):
        with at(s=(s, 1, 1)):
            block(M, 246, 340, 64, 131, 135, 304)
            slab(M, 293, 221, 68, 144, 131, 180, 10)
            slab(M, 293, 249, 60, 76, 180, 237, 12)
            with at([143, 0, 0]):
                ramp((89, 49, 201, 87, 1), (160, 49, 89, 85, 1))
            block(M, 192, 226, 89, 160, 89, 134)
            block(M, 212, 246, 89, 123, 130, 171)
            block(M, 107, 200, 160, 194, -238, -52)
            block(M, 112, 194, 194, 667, -228, -62)
            block(M, 203, 275, 160, 174, -210, -80)
            block(M, 202, 220, 174, 298, -189, -101)
            block(M, 204, 274, 298, 326, -207, -83)
            for x in [228, 257]:
                for z in [-190, -145, -100]:
                    cylinder(M, x, z, 174, 298, 7, k=8)
            for i in range(6):
                block(M, 57 + i * 9, 66 + i * 9, 456 - 49 * i, 667, -158 - 11 * i, -132 + 11 * i)
    t = np.linspace(0, pi, 29)
    ring = np.vstack(
        [np.c_[194 * cos(t), 666.5 + 194 * sin(t)], np.c_[56 * cos(t[::-1]), 666.5 + 56 * sin(t[::-1])]]
    )
    extrude(M, ring, -221, -69)
    cylinder(M, 0, -145, 854, 947.8, 54, 16)


def main():
    collisions()
    ((v, _, _, _, f),) = model.collect().values()
    v, idx = np.unique(np.round(v, 3), axis=0, return_inverse=True)
    v = (v / UNIT).astype("<f4")
    f = idx.ravel()[f].astype("<u2")
    area = length(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]))
    assert area.min() > 0 and len(v) < 65535
    vb, ib = v.tobytes(), f.tobytes()
    data = vb + ib + b"\0" * (-len(ib) % 4)
    doc = {
        "asset": {"version": "2.0", "generator": "Dushanbe / static collision"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "Somoni_Collision", "mesh": 0, "extras": {"type": "static-trimesh"}}],
        "meshes": [
            {"name": "Somoni_Collision", "primitives": [{"attributes": {"POSITION": 0}, "indices": 1}]}
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(v),
                "type": "VEC3",
                "min": v.min(0).tolist(),
                "max": v.max(0).tolist(),
            },
            {"bufferView": 1, "componentType": 5123, "count": f.size, "type": "SCALAR"},
        ],
        "buffers": [{}],
        "bufferViews": [
            {"buffer": 0, "byteLength": len(vb), "target": 34962},
            {"buffer": 0, "byteOffset": len(vb), "byteLength": len(ib), "target": 34963},
        ],
    }
    glb(doc, data, DEST / "Somoni-collider.glb")
    print("Collision mesh:", len(v), "vertices,", len(f), "triangles")


if __name__ == "__main__":
    main()
