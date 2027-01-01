#!/bin/sh
set -eu
mkdir -p deliver/renders
python viewer/capture.py front back --width 1280 --height 960 --target deliver/renders/Game- --file deliver/Somoni-game.glb --shadow 2048 --js '()=>{const s=v.sun; s.position.set(-19,72,44);s.intensity=2.0;s.shadow.intensity=.55;s.color.setHex(0xfff9f1);v.renderer.toneMappingExposure=1.1;v.scene.environmentIntensity=1.26;v.hemi.intensity=.61;}'
python viewer/capture.py high side --width 1280 --height 960 --target deliver/renders/Game- --file deliver/Somoni-game.glb --shadow 2048
python viewer/capture.py front high back --file deliver/Somoni-HD.glb --width 1600 --height 1200 --shadow 3584 --target deliver/renders/HD-
python viewer/capture.py detail 'bust=[56,384,572,0,420,129,103]' 'mantle=[24,274,-1540,0,355,129,350]' --target deliver/renders/HD- --file deliver/Somoni-HD.glb --width 848 --height 1224 --shadow 2048 --js '()=>{let sh=v.sun.shadow; Object.assign(sh.camera,{left:-11,right:11,top:11,bottom:-11});sh.camera.updateProjectionMatrix();sh.bias=-.000024;sh.normalBias=.006}'
python viewer/capture.py 'statue=[0,5,1498,0,155,0,325]' --target deliver/renders/HD- --file deliver/Somoni-statue.glb --width 816 --height 1196 --shadow 2048 --js '()=>{const s=v.sun;s.target.position.set(0,7,0);s.position.set(-36,64,45);Object.assign(s.shadow.camera,{left:-9,right:9,top:9,bottom:-9});s.shadow.camera.updateProjectionMatrix();s.shadow.bias=-.00003;s.shadow.normalBias=.006;}'
python viewer/capture.py lion crown arch --target deliver/renders/HD- --file deliver/Somoni-HD.glb --width 1200 --height 1000 --shadow 3072
