import sys, os, time, gc
from pathlib import Path
from importlib import import_module
import argparse
from geometry import *
from export import *
import pickle

parser = argparse.ArgumentParser(description="Build Somoni GLB")
parser.add_argument("pieces", nargs="*", default=["steps", "portal", "regalia", "statue", "lions"])
parser.add_argument("--ao", type=int, default=0)
parser.add_argument("-o", "--out", default="work/test.glb")
parser.add_argument("--flat", action="store_true")
parser.add_argument("--cache", action="store_true")
parser.add_argument("--only", action="store_true")
args = parser.parse_args()
Path("work").mkdir(exist_ok=True)
Path(args.out).parent.mkdir(parents=True, exist_ok=True)
t0 = time.time()
parts = {}
for name in args.pieces:
    cache = Path("work/" + name + ".pickle")
    if (
        args.cache
        and cache.exists()
        and cache.stat().st_mtime
        > max(
            Path("src/" + x + ".py").stat().st_mtime
            for x in (
                ["geometry", name]
                + (
                    ["sculpt", "arms", "body", "robe", "cloak", "sceptre", "portrait", "regalia"]
                    if name == "statue"
                    else ["sculpt"]
                    if name == "lions"
                    else []
                )
            )
        )
    ):
        p = pickle.loads(cache.read_bytes())
    else:
        import_module(name).build()
        p = model.collect()
        model.clear()
        if args.cache:
            cache.write_bytes(pickle.dumps(p, 5))
    parts.update(p)
    print(
        name,
        sum(len(v[-1]) for v in p.values()),
        "triangles,",
        round(time.time() - t0, 2),
        "s",
        flush=True,
    )
if args.only:
    sys.exit()
if args.ao:
    occlusion(parts, args.ao)
write_glb(parts, args.out, not args.flat)
print("Time", round(time.time() - t0, 2), "s")
