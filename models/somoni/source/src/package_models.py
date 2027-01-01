"""Delivery builds. Everything loads with the stock Three GLTFLoader, no plugins or requests."""

import io, json, math, struct, subprocess, sys, os
from pathlib import Path
from PIL import Image
from export import write_glb, occlusion, UNIT
import pickle
import numpy as np

WORK = Path("work")
DEST = Path("deliver")
DEST.mkdir(exist_ok=True)


def read(path):
    data = Path(path).read_bytes()
    js = struct.unpack_from("<I", data, 12)[0]
    o = json.loads(data[20 : 20 + js])
    return o, data[28 + js :]


def glb(doc, data, path):
    doc["buffers"][0]["byteLength"] = len(data)
    j = json.dumps(doc, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    Path(path).write_bytes(
        struct.pack("<4s4I", b"glTF", 2, 28 + len(j) + len(data), len(j), 0x4E4F534A)
        + j
        + struct.pack("<2I", len(data), 0x004E4942)
        + data
    )


def texture_lod(path, edge):
    doc, data = read(path)
    ids = {u["bufferView"]: u.get("name", "") for u in doc["images"]}
    out = bytearray()
    for i, view in enumerate(doc["bufferViews"]):
        off = view.get("byteOffset", 0)
        raw = data[off : off + view["byteLength"]]
        if i in ids:
            im = Image.open(io.BytesIO(raw))
            if max(im.size) > edge:
                # downsample the procedural material maps, preserving the tile period
                img = im.resize((edge, edge), resample=Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                img.save(buf, "JPEG", quality=91 if edge >= 512 else 81, subsampling=0)
                raw = buf.getvalue()
        view.update(byteOffset=len(out), byteLength=len(raw))
        out.extend(raw)
        out.extend(b"\0" * (-len(out) % 4))
    output = WORK / f"source-{edge}.glb"
    glb(doc, out, output)
    return output


def optimize(src, name, opts):
    report = WORK / (name + ".json")
    dest = DEST / (name + ".glb")
    subprocess.run(
        ["node_modules/.bin/gltfpack", "-i", str(src), "-o", str(dest), "-r", str(report), *opts.split()],
        check=True,
    )
    doc, data = read(dest)
    # Stable names for editors. gltfpack retains node names, strips mesh names by default.
    for n in doc["nodes"]:
        if "mesh" in n:
            doc["meshes"][n["mesh"]]["name"] = n.get("name", name)
    doc["asset"]["generator"] = "Dushanbe / procedural reconstruction + gltfpack 1.3"
    if not doc["nodes"][0].get("name"):
        doc["nodes"][0]["name"] = name
    glb(doc, data, dest)
    r = json.loads(report.read_text())["render"]
    r["bytes"] = dest.stat().st_size
    print(name, r, flush=True)
    return r


def main():
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else WORK / "raw.glb"
    models = {}
    full = "-kn -km -ke -gt -noq"
    lod = "-gt -vp 16 -vt 16 -vn 16 -sp -slb -ke"
    models["Somoni-HD"] = optimize(src, "Somoni-HD", full)
    models["Somoni-game"] = optimize(texture_lod(src, 512), "Somoni-game", lod + " -si 0.206 -se 0.0016")
    models["Somoni-far"] = optimize(
        texture_lod(src, 256), "Somoni-far", "-si 0.058 -se 0.007 -sp -vp 16 -vt 16 -vn 16 -gt -ke"
    )
    p = pickle.loads((WORK / "statue.pickle").read_bytes())
    mn = min(v[:, 1].min() for v, *_ in p.values())
    for v, *_ in p.values():
        v -= np.array([0, mn, 129.0])
    occlusion(p, 36)
    write_glb(p, WORK / "figure.glb")
    models["Somoni-statue"] = optimize(WORK / "figure.glb", "Somoni-statue", full)
    (DEST / "models.json").write_text(json.dumps(models, indent=2) + "\n")


if __name__ == "__main__":
    main()
