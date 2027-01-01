"""Right-handed Y-up mesh tools. Coordinates in 1/22 m. The plaza faces +Z."""

from collections import defaultdict
from contextlib import contextmanager
from functools import lru_cache
import math
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
import mapbox_earcut

pi = np.pi
sin, cos = np.sin, np.cos
v3 = lambda *a: np.array(a, dtype=float)


def length(x, axis=-1):
    return np.sqrt((x * x).sum(axis))


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-12)


def spow(a, p):
    return np.sign(a) * np.abs(a) ** p


def rx(a):
    return np.array([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]])


def ry(a):
    return np.array([[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]])


def rz(a):
    return np.array([[cos(a), -sin(a), 0], [sin(a), cos(a), 0], [0, 0, 1]])


def xyz(x, y, z):
    return np.stack(np.broadcast_arrays(x, y, z), -1)


def shade(c):
    c = np.asarray(c, dtype=float)
    if c.ndim == 0:
        return np.full(3, c)
    return c


def vnorms(v, f, weighted=True):
    t = v[f]
    an = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    if not weighted:
        an = unit(an)
    # weighted by the area of each incident triangle
    return unit(
        np.stack([sum(np.bincount(col, weights=n, minlength=len(v)) for col in f.T) for n in an.T], 1)
    )


class Model:
    def __init__(self):
        self.data = defaultdict(list)
        self.group = "root"
        self.t = v3(0, 0, 0)
        self.mat = np.eye(3)
        self.norm = self.mat
        self.flipped = False
        self.color = 1.0

    def append(self, material, v, f, n=None, uv=None, c=1):
        v = np.asarray(v, dtype=float).reshape(-1, 3)
        f = np.asarray(f, dtype=np.int32).reshape(-1, 3)
        if not len(f):
            return
        if n is None:
            n = vnorms(v, f)
        n = np.asarray(n).reshape(-1, 3)
        if uv is None:
            uv = v @ np.array([[1, 0], [0, -1], [-0.45, 0.51]])
        else:
            uv = np.asarray(uv).reshape(-1, 2)
        c = np.asarray(c)
        if c.ndim < 2:
            c = np.broadcast_to(c, v.shape)
        elif c.size == len(v):
            c = np.broadcast_to(c.reshape(-1, 1), v.shape)
        else:
            c = c.reshape(-1, 3)
        self.data[self.group, material].append(
            (
                (v @ self.mat.T + self.t).astype("f"),
                (n @ self.norm.T).astype("f"),
                uv.astype("f"),
                (c * self.color).astype("f"),
                f[:, ::-1] if self.flipped else f,
            )
        )

    @contextmanager
    def at(self, t=(0, 0, 0), r=None, s=1, c=1, group=None):
        old = self.t, self.mat, self.norm, self.flipped, self.color, self.group
        self.t = self.t + self.mat @ np.asarray(t)
        if r is not None:
            self.mat = self.mat @ r
        self.mat = self.mat * np.asarray(s)
        self.norm = np.linalg.inv(self.mat).T
        self.flipped = np.linalg.det(self.mat) < 0
        self.color = self.color * np.asarray(c)
        if group is not None:
            self.group = group
        try:
            yield
        finally:
            self.t, self.mat, self.norm, self.flipped, self.color, self.group = old

    def collect(self):
        out = {}
        for k, p in self.data.items():
            if not p:
                continue
            vs, ns, us, cs, fs = zip(*p)
            offs = np.cumsum([0] + [len(a) for a in vs[:-1]])
            f = np.concatenate([a + b for a, b in zip(fs, offs)]).astype("i")
            v, n, u, c = map(np.concatenate, [vs, ns, us, cs])
            n = unit(n)
            short = length(n) < 0.95
            if short.any():
                n[short] = vnorms(v, f)[short]
            n[length(n) < 0.95] = [0, 1, 0]
            out[k] = (v, n, u, c, f)
        return out

    def clear(self):
        self.data.clear()


model = Model()
at = model.at
mesh = model.append


@lru_cache(None)
def gridfaces(h, w):
    a = np.arange(h * w, dtype="i").reshape(h, w)[:-1, :-1].reshape(-1, 1)
    return (a + np.array([0, 1, w, 1, w + 1, w], dtype="i")).reshape(-1, 3)


def surface(mat, p, n=None, uv=None, c=1, flip=False, wrap=False, wrap_y=False):
    """A grid. Increasing column crossed with increasing row gives the normal."""
    p = np.asarray(p)
    h, w = p.shape[:2]
    fs = gridfaces(h, w)
    if flip:
        fs = fs[:, ::-1]
    if n is None:
        dx = np.gradient(p, axis=1)
        dy = np.gradient(p, axis=0)
        if wrap:
            dx[:, 0] = dx[:, -1] = (p[:, 1] - p[:, -2]) / 2
        if wrap_y:
            dy[0, :] = dy[-1, :] = (p[1, :] - p[-2, :]) / 2
        n = unit(np.cross(dx, dy))
        if flip:
            n = -n
    if uv is None:
        u = np.cumsum(length(np.diff(p, axis=1, prepend=p[:, :1, :])), axis=1)
        v = np.cumsum(length(np.diff(p, axis=0, prepend=p[:1, :, :])), axis=0)
        uv = np.stack([u, -v], -1)
    mesh(mat, p, fs, n, uv, c)


def polygon(mat, points, n=None, c=1, uv=None):
    p = np.asarray(points, dtype=float)
    if n is None:
        n = unit(np.cross(p[1] - p[0], p[2] - p[0]))
    n = np.asarray(n)
    ax = int(np.argmax(abs(n)))
    plane = np.delete(p, ax, axis=1)
    fs = mapbox_earcut.triangulate_float64(plane, np.array([len(p)], np.uint32)).reshape(-1, 3)
    if (n[ax] < 0) != (ax == 1):
        fs = fs[:, ::-1]
    if uv is None:
        uv = plane * [1, 1 if ax == 1 else -1]
    mesh(mat, p, fs, np.broadcast_to(n, p.shape), uv, c)


def quad(mat, a, b, d, e, c=1, flip=False, uv=None):
    p = np.array([a, b, d, e])
    normal = unit(np.cross(p[1] - p[0], p[3] - p[0]))
    if uv is None:
        u = unit(p[1] - p[0])
        v = np.cross(normal, u)
        uv = p @ np.stack([u, -v], axis=1)
    mesh(
        mat,
        p,
        [[0, 1, 2], [2, 3, 0]] if not flip else [[0, 2, 1], [2, 0, 3]],
        np.tile(normal if not flip else -normal, (4, 1)),
        uv,
        c,
    )


def signed_area(p):
    return 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1))


def extrude(mat, points, back, front, c=1, axis="z", end=1, sides=1):
    p = np.array(points, float)
    if signed_area(p) < 0:
        p = p[::-1]
    if axis == "y":
        # XZ polygon, outside towards +Y on top
        with at(r=rx(-pi / 2), s=[1, -1, 1]):
            extrude(mat, p, back, front, c, "z", end, sides)
        return
    a = xyz(p[:, 0], p[:, 1], back)
    b = a.copy()
    b[:, 2] = front
    if end:
        polygon(mat, a, [0, 0, -1], c)
        polygon(mat, b, [0, 0, 1], c)
    if sides:
        for i in range(len(p)):
            quad(mat, a[i - 1], a[i], b[i], b[i - 1], c)


def rect_chamfer(x, z, w, d, k):
    x0, x1 = x - w / 2, x + w / 2
    z0, z1 = z - d / 2, z + d / 2
    k = min(k, w * 0.499, d * 0.499)
    return np.array(
        [
            (x0 + k, z0),
            (x1 - k, z0),
            (x1, z0 + k),
            (x1, z1 - k),
            (x1 - k, z1),
            (x0 + k, z1),
            (x0, z1 - k),
            (x0, z0 + k),
        ]
    )


def slab(mat, x, z, w, d, y0, y1, k=0, c=1):
    if k > 0:
        extrude(mat, rect_chamfer(x, z, w, d, k), y0, y1, c, "y")
    else:
        box(mat, [x, (y0 + y1) / 2, z], [w, y1 - y0, d], c=c)


# A bevel is a genuine chamfer with a weighted split normal at each edge.
_cube = np.array([[a, b, d] for a in [-1, 1] for b in [-1, 1] for d in [-1, 1]])


def _boxtemplate(bevel):
    ids = []
    axes = []
    tri = []

    def poly(idx):
        for i in range(1, len(idx) - 1):
            tri.append([idx[0], idx[i], idx[i + 1]])

    for a in range(3):
        for sg in [-1, 1]:
            corners = np.nonzero(_cube[:, a] == sg)[0]
            poly(np.arange(len(ids), len(ids) + 4)[[0, 1, 3, 2]])
            ids.extend(corners)
            axes.extend([a] * 4)
    lookup = {(id, ax): i for i, (id, ax) in enumerate(zip(ids, axes))}
    if bevel:
        for i in range(8):
            poly([lookup[i, a] for a in range(3)])
            for j in range(i):
                ax = np.where(_cube[i] == _cube[j])[0]
                if len(ax) == 2:
                    a, b = ax
                    poly([lookup[i, a], lookup[j, a], lookup[j, b], lookup[i, b]])
    f = np.array(tri, dtype="i")
    q = _cube[ids]
    normals = q * np.eye(3)[axes]
    offset = q - normals
    p = (q - 0.2 * offset)[f]
    reverse = (np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]) * p[:, 0]).sum(1) < 0
    f[reverse] = f[reverse, ::-1]
    u = np.array([[2, 0, 0][a] for a in axes])
    v = np.array([[1, 2, 1][a] for a in axes])
    return q, offset, normals, f, (np.arange(len(u)), u), (np.arange(len(u)), v)


_BT = [_boxtemplate(False), _boxtemplate(True)]


def box(mat, center, size, b=0, c=1, rot=None):
    sz = np.asarray(size)
    dim = sz / 2
    b = min(b, float(np.min(dim)) * 0.94)
    q, offset, normals, f, ui, vi = _BT[int(b > 0)]
    p = q * dim - b * offset
    n = normals + offset * 0.115 if b > 0 else normals
    if rot is not None:
        p = p @ rot.T
        n = n @ rot.T
    p = p + center
    uv = np.stack([p[ui], -p[vi]], 1)
    mesh(mat, p, f, n, uv, c)


def block(mat, x0, x1, y0, y1, z0, z1, b=0, c=1):
    box(mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], b, c)


def cat(points, n=None, method="cubic"):
    p = np.array(points, float)
    if len(p) < 3 or n is None:
        return p
    l = np.r_[0, np.cumsum(length(np.diff(p[:, :3], axis=0)))]
    return (
        CubicSpline(l, p, bc_type="natural", axis=0)
        if method == "cubic"
        else PchipInterpolator(l, p, axis=0)
    )(np.linspace(0, l[-1], n))


def close_disk(mat, p, normal, c=1):
    # p is a convex ring with the first point duplicated
    q = np.asarray(p)[:-1]
    ids = np.arange(len(q))
    f = np.stack([np.full_like(ids, len(q)), ids, np.roll(ids, -1)], 1)
    if np.dot(np.cross(q[1] - q[0], q[2] - q[1]), normal) < 0:
        f = f[:, ::-1]
    p = np.vstack([q, q.mean(0)])
    mesh(mat, p, f, np.broadcast_to(normal, p.shape), c=c)


def tube(mat, path, r=1, k=8, c=1, closed=False, cap=True, steps=None, ref=None):
    """Parallel transport cross sections along a path. A fourth component can set radius."""
    p = np.array(path, float)
    if p.shape[1] == 3:
        p = np.column_stack([p, np.broadcast_to(r, (len(p),))])
    if closed and length(p[0, :3] - p[-1, :3]) > 1e-5:
        p = np.vstack([p, p[0]])
    p = cat(p, steps)
    R = np.maximum(p[:, 3, None], 0.0001)
    p = p[:, :3]
    w = unit(np.gradient(p, axis=0))
    if closed:
        w[-1] = w[0] = unit(p[1] - p[-2])
    if ref is None:
        ref = np.eye(3)[np.argmin(np.max(np.abs(w), axis=0))]
    a = unit(np.cross(w, ref))
    if np.min(length(a)) < 0.9 or np.any((a[1:] * a[:-1]).sum(1) < 0.42):
        a[0] = unit(np.cross(w[0], np.eye(3)[np.argmin(abs(w[0]))]))
        for i in range(1, len(w)):
            a[i] = unit(a[i - 1] - w[i] * np.dot(w[i], a[i - 1]))
    b = np.cross(w, a)
    theta = np.linspace(0, pi * 2, k + 1)
    normals = a[:, None, :] * cos(theta)[None, :, None] + b[:, None, :] * sin(theta)[None, :, None]
    q = p[:, None, :] + R[..., None] * normals
    if not closed and cap:
        close_disk(mat, q[0], -w[0], c)
        close_disk(mat, q[-1], w[-1], c)
    if R.max() - R.min() > 0.0001:
        slope = np.gradient(R, axis=0) / np.maximum(0.0001, length(np.gradient(p, axis=0)))[:, None]
        normals = unit(normals - w[:, None, :] * slope[..., None])
    u = R.mean() * theta
    v = np.r_[0, np.cumsum(length(np.diff(p, axis=0)))]
    uv = np.stack(np.meshgrid(u, -v), -1)
    surface(mat, q, normals, uv, c, wrap=True, wrap_y=closed)


def lathe(mat, profile, center=(0, 0, 0), k=28, c=1, cap=True, rot=None, sharp=False):
    """Vertical profile of (height, radius). Angles start on +Z and increase to +X."""
    t = np.linspace(0, 2 * pi, k + 1)[None, :]
    h, r = np.array(profile).T[:, :, None]
    p = xyz(r * sin(t), h, r * cos(t))
    uv = np.stack(np.broadcast_arrays(r.mean() * t, -h), -1)
    with at(center, rot):
        if sharp:
            for i in range(len(p) - 1):
                surface(mat, p[i : i + 2], uv=uv[i : i + 2], c=c, wrap=True)
        else:
            surface(mat, p, uv=uv, c=c, wrap=True)
        if cap:
            if r[0, 0] > 0:
                close_disk(mat, p[0], v3(0, -1, 0), c)
            if r[-1, 0] > 0:
                close_disk(mat, p[-1], v3(0, 1, 0), c)


def cylinder(mat, x, z, y0, y1, r, k=16, c=1, rt=None):
    lathe(mat, [(y0, r), (y1, rt if rt is not None else r)], (x, 0, z), k, c)


@lru_cache(None)
def _sph(k, j, pow):
    t = np.linspace(0, pi * 2, k + 1)[None, :]
    f = np.linspace(-pi / 2, pi / 2, j + 1)[:, None]
    pt = xyz(cos(f) * sin(t), sin(f), cos(f) * cos(t))
    p = spow(pt, pow)
    n = spow(pt, 2 - pow)
    fs = gridfaces(j + 1, k + 1)
    return p.reshape(-1, 3), fs, n.reshape(-1, 3), np.stack(np.broadcast_arrays(t, -f), -1).reshape(-1, 2)


def ball(mat, pos, r, k=12, j=None, c=1, rot=None, pow=1.0):
    if j is None:
        j = max(4, k // 2)
    p, f, n, uv = _sph(k, j, pow)
    p = p * r
    n = n / r
    if rot is not None:
        p = p @ rot.T
        n = n @ rot.T
    mesh(mat, p + pos, f, n, uv * np.mean(r), c)


def torus(mat, center, r, b, k=24, j=6, c=1, rot=None):
    a = np.linspace(0, 2 * pi, k + 1)[None, :]
    t = np.linspace(0, 2 * pi, j + 1)[:, None]
    p = xyz((r + b * cos(t)) * sin(a), b * sin(t), (r + b * cos(t)) * cos(a))
    n = xyz(cos(t) * sin(a), sin(t), cos(t) * cos(a))
    if rot is not None:
        p = p @ rot.T
        n = n @ rot.T
    surface(mat, p + center, n, wrap=True, wrap_y=True, c=c)
