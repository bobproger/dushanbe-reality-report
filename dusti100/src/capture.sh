#!/bin/bash
export PATH=/workspace/scratch/tools/usr/bin:$PATH
export VIEWPORT="$2"
xvfb-run -a -s '-screen 0 1200x780x24' blender --factory-startup -t 2 "$1" -P "$(dirname "$0")/viewport.py"
