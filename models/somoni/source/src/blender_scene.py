"""blender --background --factory-startup -P src/blender_scene.py [-- CameraName Width Samples]"""

from pathlib import Path
import os, math, sys
import bpy
from mathutils import Vector

D = Path("deliver").resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Ismoil Somoni · Dushanbe"
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
scene.render.engine = "CYCLES"
scene.render.resolution_percentage = 100
scene.render.resolution_x = 1920
scene.render.resolution_y = 1440
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.use_file_extension = True
scene.cycles.samples = 36
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.cycles.sample_clamp_indirect = 4
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.027
scene.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
scene.cycles.filter_width = 1.18
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.view_settings.exposure = 0
bpy.ops.import_scene.gltf(
    filepath=str(D / "Somoni-HD.glb"),
    import_pack_images=True,
    merge_vertices=False,
    import_shading="NORMALS",
)
parts = [x for x in bpy.data.objects if x.type == "MESH"]
assert len(parts) >= 16
print("OBJECTS", [(v.name, len(v.data.polygons)) for v in parts], flush=True)
print("TEXTURES", [(v.name, v.size[0], bool(v.packed_file)) for v in bpy.data.images], flush=True)
studio = bpy.data.collections.new("Studio · cameras and lighting")
scene.collection.children.link(studio)


def aim(o, focus):
    o.rotation_euler = (Vector(focus) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(name, kind, pos, power, color, size, focus=(0, 0, 16)):
    lamp = bpy.data.lights.new(name, kind)
    lamp.energy = power
    lamp.color = color
    if kind == "SUN":
        lamp.angle = math.radians(size)
    else:
        lamp.shape = "DISK"
        lamp.size = size
    o = bpy.data.objects.new(name, lamp)
    studio.objects.link(o)
    o.location = pos
    aim(o, focus)
    return o


light("Key · afternoon", "SUN", (-40, -40, 68), 2.02, (1, 0.943, 0.873), 17)
light("Sky panel", "AREA", (-15, -24, 46), 11500, (0.90, 0.961, 1.0), 30)
light("Fill · limestone", "AREA", (36, -31, 33), 8500, (1, 0.93, 0.79), 26)
light("Rim", "AREA", (4, 25, 41), 12500, (0.9, 0.96, 1), 23)
world = bpy.data.worlds.new("Neutral daylight")
world.use_nodes = True
nodes = world.node_tree.nodes
links = world.node_tree.links
bg = nodes.get("Background")
bg.inputs[0].default_value = (0.67, 0.728, 0.812, 1)
bg.inputs[1].default_value = 0.72
# Camera rays see a clean white field. Indirect light remains neutral.
path = nodes.new("ShaderNodeLightPath")
path.location = (-720, -140)
mix = nodes.new("ShaderNodeMixShader")
mix.location = (150, 0)
white = nodes.new("ShaderNodeBackground")
white.location = (-190, -220)
white.inputs[0].default_value = (1, 1, 1, 1)
white.inputs[1].default_value = 12
links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
links.new(bg.outputs[0], mix.inputs[1])
links.new(white.outputs[0], mix.inputs[2])
out = nodes.get("World Output")
out.location = (380, 0)
links.new(mix.outputs[0], out.inputs["Surface"])
scene.world = world


def camera(name, src, dst, H):
    def loc(pos):
        return Vector((pos[0], -pos[2], pos[1])) / 22.0

    l = bpy.data.cameras.new(name)
    l.sensor_fit = "VERTICAL"
    l.sensor_height = 24.0
    o = bpy.data.objects.new(name, l)
    studio.objects.link(o)
    o.location = loc(src)
    aim(o, loc(dst))
    l.lens = 24.0 * 22.0 * (o.location - loc(dst)).length / H
    l.clip_start = 0.05
    l.clip_end = 1300
    l.display_size = 0.72
    return o


cameras = {
    "Facade": camera("01 Facade", (0, 40, 10000), (0, 467, 0), 962),
    "Plaza": camera("02 Plaza", (-1130, 919, 2190), (0, 330, 0), 1374),
    "Reverse": camera("03 Reverse", (0, 700, -9870), (0, 466, 0), 1027),
    "Statue": camera("04 Statue", (0, 196, 2390), (0, 355, 129), 331),
    "Lion": camera("05 Guardian", (-155, 204, 496), (-293, 183, 232), 149),
    "Portrait": camera("06 Portrait", (92, 389, 451), (0, 428, 129), 83),
    "Arch": camera("07 Gold soffit", (-102, 273, 917), (0, 668, -145), 606),
}
scene.camera = cameras["Facade"]
for ob in bpy.data.objects:
    if ob.type == "EMPTY":
        ob.empty_display_size = 0.46
    ob.select_set(False)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            s = area.spaces.active
            s.overlay.show_floor = False
            s.overlay.show_extras = False
            s.clip_end = 1400
            s.shading.color_type = "MATERIAL"
            s.shading.show_cavity = True
            s.region_3d.view_perspective = "CAMERA"
            s.region_3d.view_camera_zoom = 0
scene.render.filepath = "//Ismoil-Somoni.png"
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(D / "Somoni.blend"), compress=True)
if "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1 :]
    if args:
        key = args[0]
        w = int(args[1])
        n = int(args[2])
        scene.camera = cameras[key]
        scene.render.resolution_x = w
        scene.render.resolution_y = round(w * (1.5 if key == "Statue" else 0.75))
        scene.cycles.samples = n
        scene.render.filepath = str(D / "renders" / ("Cycles-" + key + ".png"))
        bpy.ops.render.render(write_still=True)
