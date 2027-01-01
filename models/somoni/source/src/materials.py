"""Seamless procedural PBR maps, in-memory only. Colours are authored in sRGB."""

import io
from functools import lru_cache
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from pathlib import Path

# albedo (sRGB), metallic, roughness, tile period, surface profile
MATS = {
    "Porphyry": ([177, 109, 93], 0.085, 0.46, 52, "grain"),
    "Rose": ([200, 158, 132], 0.07, 0.43, 56, "marble"),
    "Ivory": ([236, 220, 203], 0.035, 0.48, 76, "marble"),
    "Ashlar": ([201, 177, 151], 0.05, 0.5, 76, "marble"),
    "Grout": ([124, 91, 69], 0.135, 0.62, 52, "grain"),
    "Gold": ([250, 190, 79], 0.63, 0.37, 57, "gilt"),
    "Honey": ([193, 126, 43], 0.74, 0.37, 40, "gilt"),
    "GoldLeaf": ([255, 203, 91], 0.65, 0.34, 18, "gilt"),
    "Oxide": ([78, 63, 47], 0.52, 0.58, 46, "bronze"),
    "Basalt": ([114, 106, 91], 0.31, 0.5, 33, "grain"),
    "Bronze": ([149, 134, 116], 0.52, 0.51, 23, "bronze"),
    "Patina": ([125, 117, 102], 0.46, 0.59, 25, "bronze"),
    "Relief": ([165, 149, 132], 0.55, 0.44, 14, "bronze"),
    "Incised": ([73, 64, 52], 0.47, 0.53, 17, "bronze"),
}


def linear(col):
    x = np.array(col) / 255.0
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def jpeg(img, q):
    buf = io.BytesIO()
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(
        buf, format="JPEG", quality=q, subsampling=0
    )
    return buf.getvalue()


@lru_cache(None)
def maps(name):
    path = Path("work/tex")
    path.mkdir(parents=True, exist_ok=True)
    fn = [path / f"{name}-{k}.jpg" for k in range(3)]
    if all(x.exists() and x.stat().st_mtime > Path(__file__).stat().st_mtime for x in fn):
        return [x.read_bytes() for x in fn]
    size = {"grain": 1024, "marble": 1024, "gilt": 512, "bronze": 1024}[name]
    gen = np.random.default_rng(2718 + size + len(name))

    def f(g=0):
        a = gen.standard_normal((size, size)).astype("f")
        if g:
            a = gaussian_filter(a, g, mode="wrap")
        return a / np.std(a)

    def rgb(a, b, c):
        return np.stack([a, b, c], -1)

    if name == "grain":
        large = f(14)
        patch = f(2.8)
        b = f(1.15)
        coarse = f(0.55)
        fine = f()
        t = 208 + large * 6 + patch * 7 + b * 11 + coarse * 16 + fine * 10
        t += 17 * (b > 0.8) - 34 * (patch < -0.7) * (coarse < -0.5)
        col = rgb(t, t + patch * 4, t + patch * 5 + large * 4)
        height = coarse * 0.27 + fine * 0.22 + b * 0.5
        rough = -b * 0.045 - fine * 0.045
        amount = 0.27
    if name == "marble":
        large = f(41)
        mid = f(15)
        fine = f()
        w = large * 0.7 + mid * 0.3 + f(5) * 0.16 + f(2) * 0.055
        vein = np.exp(-abs(w) * 12)
        t = 225 + large * 4 + mid * 3 + fine * 7 + f(1.5) * 4 - 9 * vein
        col = rgb(t, t - w * 3, t - w * 6)
        height = fine * 0.5 + f(0.65) * 0.3 - vein * 0.6
        rough = fine * 0.024 + mid * 0.02
        amount = 0.085
    if name == "gilt":
        mottled = f(14)
        brushed = f((2, 0.65))
        t = 232 + mottled * 4 + f(4) * 3 + f() * 3 + brushed * 3
        col = rgb(t, t + 2 * mottled, t + 5 * mottled)
        height = f(2) * 0.32 + brushed * 0.04 + f() * 0.04 + f(24) * 5
        rough = mottled * 0.052 + brushed * 0.05
        amount = 0.125
    if name == "bronze":
        fine = f()
        streak = f((22, 1.6))
        grain = f(0.8)
        oxide = f(36) * 0.5 + f(12) * 0.45 + f(4) * 0.35 + streak * 0.2 + grain * 0.2
        cold = np.clip(oxide + 0.05, 0, 1.45)
        t = 204 + f(46) * 6 + f(9) * 7 + f(2) * 7 + streak * 7 + grain * 6 + fine * 6
        col = rgb(t - 20 * cold, t + 3 * cold, t + 17 * cold)
        rough = oxide * 0.08 + fine * 0.025 + streak * 0.045
        height = streak * 0.23 + f(4) * 0.54 + f(1.7) * 0.4 + grain * 0.3 + fine * 0.14 + f(17) * 1.6
        amount = 0.56
    # In glTF V points down, the positive normal-map Y axis points towards lower V.
    x = amount * (np.roll(height, 1, 1) - np.roll(height, -1, 1)) / 2
    y = amount * (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
    n = rgb(x, y, np.ones_like(x))
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    out = [
        jpeg(col, 90),
        jpeg(127.5 + 127.5 * n, 90),
        jpeg(rgb(np.ones_like(x) * 255, 213 + 180 * rough, np.ones_like(x) * 255), 79),
    ]
    for x, data in zip(fn, out):
        x.write_bytes(data)
    return out


if __name__ == "__main__":
    for k in ["grain", "marble", "bronze", "gilt"]:
        print(k, list(map(len, maps(k))))
