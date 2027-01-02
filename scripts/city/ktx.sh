#!/bin/sh
# ktx.sh TEXDIR OUTDIR KTX : 34+ layers -> two KTX2 texture arrays (Basis, transcoded to ASTC/ETC2 on the phone)
set -e;T=$1;O=$2;K=$3;mkdir -p $O;n=$(ls $T/a_*.png|wc -l)
$K create --format R8G8B8_SRGB --assign-tf srgb --assign-primaries bt709 --assign-texcoord-origin top-left --convert-texcoord-origin bottom-left --layers $n --generate-mipmap --encode basis-lz --clevel 2 --qlevel 200 $T/a_*.png $O/albedo.ktx2 &
$K create --format R8G8B8_UNORM --assign-tf linear --assign-texcoord-origin top-left --convert-texcoord-origin bottom-left --layers $n --generate-mipmap --encode uastc --uastc-quality 1 --uastc-rdo --uastc-rdo-l 1.2 --zstd 18 $T/n_*.png $O/normal.ktx2 &
wait;ls -la $O
