#!/bin/sh
# run.sh OUT.jpg LOD COLS WxH view...   view = name:px,py,pz,tx,ty,tz,fov
S=${SCRATCH:-/tmp/claude-0/s/533818093921/scratchpad};D=$(dirname $0);O=$1;L=$2;C=$3;W=${4%x*};H=${4#*x};shift 4
N=$(for v in "$@";do echo ${v%%:*};done|sort -u);node $D/export.mjs $S/city/m$L $L $N || exit 1
$D/../../../node_modules/.bin/esbuild $D/lab.ts --bundle --format=esm --outfile=$S/city/lab.js --log-level=error || exit 1
NODE_PATH=$(npm root -g) MODELS=$S/city/m$L TEX=$S/city/ktx LAB=$S/city/lab.js node $D/lab.cjs $O $W $H $C "$@"
