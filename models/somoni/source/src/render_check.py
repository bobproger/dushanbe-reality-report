from pathlib import Path
import bpy, sys

s = bpy.context.scene
m = [o for o in s.objects if o.type == "MESH"]
images = [i for i in bpy.data.images if i.source == "FILE"]
print(
    "Checked",
    len(m),
    "meshes",
    sum(len(o.data.polygons) for o in m),
    "triangles",
    len(images),
    "textures",
    flush=True,
)
assert len(m) == 16 and len(images) == 12 and all(i.packed_file for i in images)
assert s.camera and len(bpy.data.cameras) == 7
if "--" in sys.argv:
    preset, w, h, spp = sys.argv[sys.argv.index("--") + 1 :]
    s.camera = next(o for o in s.objects if o.type == "CAMERA" and preset in o.name)
    s.cycles.samples = int(spp)
    s.cycles.adaptive_threshold = 0.031
    s.cycles.adaptive_min_samples = 10
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 3
    s.render.resolution_x = int(w)
    s.render.resolution_y = int(h)
    s.render.filepath = str((Path("deliver/renders") / ("Cycles-" + preset + ".png")).resolve())
    bpy.ops.render.render(write_still=True)
