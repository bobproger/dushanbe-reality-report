"""CPU COLMAP pass for the original uncropped frames. Run inside a writable reference directory."""
import os,sys
from pathlib import Path
import pycolmap as pc, json, sqlite3
from PIL import Image,ImageOps
base=Path(sys.argv[1] if len(sys.argv)>1 else '../sfm')
images=base/'frames'
sparse=base/'sparse'
db=base/'features.db'
images.mkdir(exist_ok=True,parents=True);sparse.mkdir(exist_ok=True)
frames=['wiki/%02d.jpg'%i for i in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,35,36,37,39,40,44,46,47,52,54,58,59,60,61,62,66)]+['travel/'+f+'.jpg' for f in ['pexels','adv']]
if len(sys.argv)>2:frames=json.loads(Path(sys.argv[2]).read_text())
keys={}
for frame in frames:
 try:
  path=images/frame.replace('/','_')
  if not path.exists():
   with Image.open(frame) as im:
    im=ImageOps.exif_transpose(im);im.thumbnail((2290,2290));im.convert('RGB').save(path,quality=95,exif=im.getexif())
  keys[path.name]=frame
 except Exception as e:print('Skipping',frame,e)
(base/'index.json').write_text(json.dumps(keys,indent=1))
pc.set_random_seed(2026)
e=pc.FeatureExtractionOptions();e.max_image_size=2200;e.num_threads=2;e.sift.max_num_features=6000
pc.extract_features(str(db),str(images),camera_model='SIMPLE_RADIAL',extraction_options=e,device=pc.Device.cpu)
m=pc.FeatureMatchingOptions();m.num_threads=2;m.sift.max_ratio=.78;m.guided_matching=False
pc.match_exhaustive(str(db),matching_options=m,device=pc.Device.cpu)
with sqlite3.connect(db) as con:
 ids=dict(con.execute('select image_id,name from images'))
 good=[(ids[p//2147483647],ids[p%2147483647],n) for p,n in con.execute('select pair_id,rows from two_view_geometries where rows>0 order by rows desc')]
 (base/'pairs.json').write_text(json.dumps(good,indent=1))
opts=pc.IncrementalPipelineOptions();opts.num_threads=2;opts.min_model_size=3;opts.min_num_matches=20
opts.mapper.init_min_num_inliers=50;opts.mapper.init_min_tri_angle=6;opts.random_seed=2026
models=pc.incremental_mapping(str(db),str(images),str(sparse),options=opts)
report={}
for k,model in models.items():
 model.export_PLY(str(sparse/('%02d.ply'%k)))
 report[k]={'registered':[im.name for im in model.images.values() if im.has_pose],'summary':model.summary()}
print(json.dumps(report,indent=1))
(base/'summary.json').write_text(json.dumps(report,indent=1))
