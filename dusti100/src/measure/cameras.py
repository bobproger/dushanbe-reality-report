"""Instantiate the calibrated cropped pinhole cameras in Blender. Reference TIFF/JPEG files stay outside .blend."""
import bpy,json
from pathlib import Path
from mathutils import Matrix
def cameras(path):
    frames=json.loads(Path(path).read_text())
    collection=bpy.data.collections.new('Survey | solved cameras')
    bpy.context.scene.collection.children.link(collection)
    for key,c in frames.items():
        data=bpy.data.cameras.new('Lens '+key)
        obj=bpy.data.objects.new('REF '+key,data)
        collection.objects.link(obj)
        width,height=c['size'];cx,cy=c['principal']
        data.sensor_fit='HORIZONTAL';data.sensor_width=36.
        data.lens=c['f_px']*36/width
        data.clip_start=.025;data.clip_end=2000.
        data.shift_x=(width*.5-cx)/width;data.shift_y=(cy-height*.5)/width
        data.display_size=.9
        obj.rotation_euler=(Matrix(c['R']).transposed()@Matrix.Diagonal((1,-1,-1))).to_euler()
        obj.location=c['origin']
        obj['source']=c['source'];obj['dimensions']=c['size'];obj['reprojection_median_px']=c['median_error_px']
    return frames
def select(key,scale=1):
    scene=bpy.context.scene
    scene.camera=bpy.data.objects['REF '+key]
    w,h=scene.camera['dimensions']
    scene.render.resolution_x=round(w*scale);scene.render.resolution_y=round(h*scale)
    scene.render.resolution_percentage=100
def crop(source,name,x,y,w,h,scale=1):
    """A calibrated off-axis subframe, with the optical centre retained."""
    ref=bpy.data.objects['REF '+source]
    obj=ref.copy();obj.data=ref.data.copy()
    obj.name='REF '+name;obj.data.name='Lens '+name
    ref.users_collection[0].objects.link(obj)
    W,H=ref['dimensions'];cx=W*(.5-ref.data.shift_x);cy=H*.5+ref.data.shift_y*W
    obj.data.lens=ref.data.lens*W/w
    obj.data.shift_x=.5-(cx-x)/w;obj.data.shift_y=(cy-y-.5*h)/w
    obj['dimensions']=[round(w*scale),round(h*scale)]
    obj['source_crop']=[float(x),float(y),float(w),float(h)]
    return obj
