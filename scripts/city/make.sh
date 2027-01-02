#!/bin/sh
# make.sh WORKDIR PYTHON : plan -> geometry -> baking -> public/city  (textures: textures.py + ktx.sh, done separately)
set -e;cd "$(dirname "$0")/../..";D=$1;PY=${2:-python3};mkdir -p $D/out
$PY scripts/city/plan.py $D/plan.json
node --max-old-space-size=7000 scripts/city/build.mjs $D/plan.json $D/out 0 & a=$!;node --max-old-space-size=5000 scripts/city/build.mjs $D/plan.json $D/out 1 & b=$!;node scripts/city/build.mjs $D/plan.json $D/out 2 & c=$!;node scripts/city/props.mjs $D/out >/dev/null & e=$!
wait $a;wait $b;wait $c;wait $e
gcc -O3 -march=native -fopenmp -o $D/bake scripts/city/bake.c -lm;node scripts/city/bake.mjs $D;$D/bake $D
node scripts/city/assets.mjs $D public;$PY scripts/city/minimap.py $D/plan.json public/city/map.jpg
