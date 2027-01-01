"""glTF 2.0, binary, no non-core dependencies. Vertex colour stores soft ray-traced contact shading."""

from geometry import *
from materials import MATS, maps, linear
from pathlib import Path
import json, struct, os, time

UNIT = 22.0


def occlusion(parts, samples=12, seed=47):
    import embreex.rtcore_scene as er
    from embreex.mesh_construction import TriangleMesh

    scene = er.EmbreeScene()
    ref = [TriangleMesh(scene, v, f) for v, n, u, c, f in parts.values()]
    rng = np.random.default_rng(seed)
    for (group, mat), (v, n, u, c, f) in parts.items():
        sculpt = group.startswith(("Statue", "Lion"))
        bias = 0.057 if sculpt else 0.16
        D = [3.6, 14, 64] if sculpt else [6, 33, 115]
        for i in range(0, len(v), 48000):
            sl = slice(i, i + 48000)
            w = n[sl]
            pos = v[sl] + bias * w
            total = np.zeros(len(w))
            # cosine-weighted, stratified directions
            t = np.zeros_like(w)
            t[:, 0] = 1
            t[np.abs(w[:, 0]) > 0.91] = [0, 0, 1]
            t = unit(np.cross(t, w))
            b = np.cross(w, t)
            ang = rng.random((len(w), 1), dtype="f") * (2 * pi)
            for it in range(samples):
                a = ang + np.float32(it * 2.399963)
                rr = (it + 0.5) / samples
                direc = (
                    np.float32(np.sqrt(rr)) * (t * cos(a) + b * sin(a)) + np.float32(np.sqrt(1 - rr)) * w
                )
                dist = scene.run(pos, direc, query="DISTANCE")
                total += (
                    0.38 * np.clip(1 - dist / D[0], 0, 1)
                    + 0.37 * np.clip(1 - dist / D[1], 0, 1)
                    + 0.25 * np.clip(1 - dist / D[2], 0, 1)
                )
            a = np.clip(total / samples, 0, 1)
            if not sculpt:
                a *= 0.17 if mat == "Ivory" else 0.28 if mat == "Gold" else 0.58
                if group.startswith("Plaza"):
                    a = np.where(w[:, 1] > 0.987, 1.29 * a, a)
            elif mat == "Relief":
                a *= 0.78
            c[sl] *= (0.155 + 0.845 * np.maximum(0, 1 - a) ** 1.8)[:, None]
    return parts


def write_glb(parts, path, texture=True):
    doc = dict(
        asset=dict(version="2.0", generator="Somoni / parametric reconstruction"),
        scene=0,
        scenes=[dict(name="Dushanbe", nodes=[0])],
        nodes=[
            dict(
                name="Ismoil Somoni",
                children=[],
                extras=dict(
                    units="m", front="+Z", source="Photographic reconstruction", approximate=True
                ),
            )
        ],
        meshes=[],
        materials=[],
        accessors=[],
        bufferViews=[],
        buffers=[],
    )
    data = bytearray()

    def put(kind, obj):
        a = doc.setdefault(kind, [])
        a.append(obj)
        return len(a) - 1

    def view(blob, target=None):
        o = dict(buffer=0, byteLength=len(blob), byteOffset=len(data))
        if target:
            o["target"] = target
        data.extend(blob)
        data.extend(b"\0" * (-len(data) % 4))
        return put("bufferViews", o)

    def field(a, kind=None, normalized=False):
        if not a.dtype.isnative:
            raise RuntimeError("Requires little-endian")
        typ = {
            "float32": 5126,
            "uint8": 5121,
            "uint16": 5123,
            "uint32": 5125,
            "int8": 5120,
            "int16": 5122,
        }[str(a.dtype)]
        ac = dict(
            bufferView=view(a.tobytes(), 34963 if a.ndim == 1 else 34962),
            componentType=typ,
            count=len(a),
            type="SCALAR" if a.ndim == 1 else "VEC" + str(a.shape[1]),
        )
        if kind == "POSITION":
            ac.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        if normalized:
            ac["normalized"] = True
        return put("accessors", ac)

    textures = {}
    mats = {}
    groups = defaultdict(list)
    for (group, mat), (v, n, u, c, f) in parts.items():
        rgb, metal, rough, tile, profile = MATS[mat]
        if mat not in mats:
            albedo = linear(rgb)
            pbr = dict(
                baseColorFactor=albedo.tolist() + [1.0], metallicFactor=metal, roughnessFactor=rough
            )
            matinfo = dict(name=mat, pbrMetallicRoughness=pbr)
            if texture:
                if profile not in textures:
                    textures[profile] = [
                        put(
                            "textures",
                            dict(
                                source=put(
                                    "images",
                                    dict(
                                        name=profile + "_" + role,
                                        bufferView=view(raw),
                                        mimeType="image/jpeg",
                                    ),
                                )
                            ),
                        )
                        for role, raw in zip(["colour", "normal", "metallicRoughness"], maps(profile))
                    ]
                color, normal, mr = textures[profile]
                ratio = {"gilt": 1.18, "bronze": 1.48, "grain": 1.48, "marble": 1.25}[profile]
                pbr.update(
                    baseColorFactor=np.minimum(1, albedo * ratio).tolist() + [1.0],
                    baseColorTexture=dict(index=color),
                    metallicRoughnessTexture=dict(index=mr),
                    roughnessFactor=rough * 1.2,
                )
                matinfo["normalTexture"] = dict(index=normal, scale=1.0)
            mats[mat] = put("materials", matinfo)
        assert all(np.all(np.isfinite(a)) for a in [v, n, u, c])
        idx = f.reshape(-1).astype("uint32" if len(v) > 65534 else "uint16")
        color = np.full((len(v), 4), 255, dtype="uint8")
        color[:, :3] = np.clip(np.round(c * 255), 0, 255).astype("uint8")
        attrs = dict(
            POSITION=field((v / UNIT).astype("f"), "POSITION"),
            NORMAL=field(n.astype("f")),
            TEXCOORD_0=field((u / tile).astype("f")),
            COLOR_0=field(color, normalized=True),
        )
        groups[group].append(dict(attributes=attrs, indices=field(idx), material=mats[mat]))
    for group, prims in groups.items():
        mesh = put("meshes", dict(name=group, primitives=prims))
        name = group.split(".")[0]
        p = next((i for i, a in enumerate(doc["nodes"]) if a["name"] == name), None)
        if p is None:
            p = put("nodes", dict(name=name, children=[]))
            doc["nodes"][0]["children"].append(p)
        doc["nodes"][p]["children"].append(put("nodes", dict(name=group, mesh=mesh)))
    doc["buffers"].append(dict(byteLength=len(data)))
    j = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    j += b" " * (-len(j) % 4)
    with open(path, "wb") as out:
        out.write(struct.pack("<4s4I", b"glTF", 2, 28 + len(j) + len(data), len(j), 0x4E4F534A))
        out.write(j)
        out.write(struct.pack("<2I", len(data), 0x004E4942))
        out.write(data)
    print(path, round(os.stat(path).st_size / 1e6, 2), "MB", len(parts), "parts")
