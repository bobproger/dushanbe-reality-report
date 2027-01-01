"""Compact implicit clay sculpting library for the hands, animal anatomy, and small forms."""

from geometry import *
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
import fast_simplification as simplifier


def smoothmin(a, b, k):
    if k == 0:
        return np.minimum(a, b)
    h = np.maximum(k - abs(a - b), 0.0)
    return np.minimum(a, b) - h * h * (0.25 / k)


class Clay:
    def __init__(self, lo, hi, cell=0.9):
        self.lo = np.array(lo, float)
        self.hi = np.array(hi, float)
        self.cell = cell
        self.shape = np.ceil((self.hi - self.lo) / cell).astype(int) + 1
        self.sdf = np.full(self.shape, cell * 25, dtype=np.float32)
        self.axes = [np.arange(s, dtype="f") * cell + l for s, l in zip(self.shape, self.lo.astype("f"))]

    def sample(self, lo, hi, k, fun, cut=False):
        d = self.cell
        margin = k + 2.6 * d
        start = np.maximum(0, np.floor((lo - margin - self.lo) / d).astype(int))
        stop = np.minimum(self.shape, np.ceil((hi + margin - self.lo) / d).astype(int) + 1)
        if np.any(start >= stop):
            return
        sl = tuple(slice(a, b) for a, b in zip(start, stop))
        x, y, z = [a[s] for a, s in zip(self.axes, sl)]
        v = fun(x[:, None, None], y[None, :, None], z[None, None, :])
        region = self.sdf[sl]
        if cut:
            region[:] = -smoothmin(-region, v, k)
        else:
            region[:] = smoothmin(region, v, k)

    def ell(self, c, r, k=1, rot=None, cut=False, p=2):
        c = np.array(c, "f")
        r = np.broadcast_to(np.array(r, "f"), (3,))
        dim = r if rot is None else np.abs(rot) @ r

        def fun(x, y, z):
            x = x - c[0]
            y = y - c[1]
            z = z - c[2]
            if rot is not None:
                m = np.asarray(rot, "f")
                x, y, z = [a * x + b * y + d * z for a, b, d in m.T]
            x = x / r[0]
            y = y / r[1]
            z = z / r[2]
            if p == 2:
                u = np.sqrt(x * x + y * y + z * z)
            else:
                u = (abs(x) ** p + abs(y) ** p + abs(z) ** p) ** (1 / p)
            return (u - 1) * np.min(r)

        self.sample(c - dim, c + dim, k, fun, cut)
        return self

    def line(self, path, k=1, cut=False, r=None, steps=None):
        path = cat(path, steps)
        if path.shape[1] == 3:
            path = np.column_stack([path, np.broadcast_to(r, (len(path),))])
        for u, v in zip(path[:-1], path[1:]):
            a = u[:3].astype("f")
            b = v[:3].astype("f")
            d = b - a
            d2 = d @ d
            ra, rb = np.float32(u[3]), np.float32(v[3])

            def fun(x, y, z):
                x = x - a[0]
                y = y - a[1]
                z = z - a[2]
                t = np.clip((d[0] * x + d[1] * y + d[2] * z) / max(d2, 0.00001), 0.0, 1.0)
                x = x - t * d[0]
                y = y - t * d[1]
                z = z - t * d[2]
                return np.sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * t)

            self.sample(np.minimum(a - ra, b - rb), np.maximum(a + ra, b + rb), k, fun, cut)
        return self

    def raw(self, target=None, smooth=0.56):
        sdf = gaussian_filter(self.sdf, smooth) if smooth > 0 else self.sdf
        v, f, n, _ = marching_cubes(sdf, level=0, allow_degenerate=False)
        v = v * self.cell + self.lo
        tri = v[f]
        if np.sum(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]) * (-n[f[:, 0]])) < 0:
            f = f[:, ::-1].copy()
        if target and len(f) > target:
            v, f = simplifier.simplify(v, f, target_count=int(target), agg=5.8)
        return v, f

    def emit(self, mat, target=None, smooth=0.56, c=1, uv=None, warp=None):
        v, f = self.raw(target, smooth)
        if warp is not None:
            v = warp(v)
        n = vnorms(v, f)
        if uv is None:
            # Three projections with smooth shared normals, no polar pinch on the haunches.
            axis = np.argmax(np.abs(n[f].mean(1)), axis=1)
            for i, (a, b) in enumerate([(2, 1), (0, 2), (0, 1)]):
                idx, rev = np.unique(f[axis == i].reshape(-1), return_inverse=True)
                p = v[idx]
                u = np.stack((p[:, a], -p[:, b]), 1)
                mesh(mat, p, rev.reshape(-1, 3), n[idx], u, c)
        else:
            mesh(mat, v, f, n, uv(v), c)
