"""Cloth cut, carved borders, cloak and medallions. Heights are measured down from the top of the portrait reference."""

from geometry import *

B = "Bronze"
P = "Patina"
R = "Relief"
I = "Incised"


def gauss(a, b=0, w=1):
    return np.exp(-(((a - b) / w) ** 2))


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def spline(rows):
    a = np.array(rows)
    return PchipInterpolator(a[:, 0], a[:, 1:], axis=0)


def widths(rows):
    g = spline(rows)
    return lambda a: np.moveaxis(g(a), -1, 0)


def point(x, h, z):
    return xyz(x, 1228 - h, z)


def screen(p):
    return np.array([[x, 1228 - h, z, *r] for x, h, z, *r in p])


def vine(mat, path, r=1, k=6, c=1, steps=None, cap=False, **kw):
    tube(mat, screen(path), r, k, c, steps=steps, cap=cap, **kw)


# Width, depth, offsets, squareness
section = widths(
    [
        [376, 30, 35, 0, -6, 1.0],
        [391, 51, 41, -1, -6, 1.0],
        [403, 86, 55, -5, -6, 0.99],
        [416, 114, 66, -4, -5, 0.98],
        [434, 133, 76, -3, -6, 0.96],
        [452, 135, 78, -1, -5, 0.95],
        [475, 130, 78, 1, -4, 0.95],
        [511, 117, 76, 3, -2, 0.97],
        [555, 104, 73, 2, -1, 0.97],
        [585, 99, 71, 1, 0, 0.96],
        [612, 95, 70, 0, -1, 0.94],
        [636, 99, 73, 0, -2, 0.93],
        [678, 111, 82, 3, -4, 0.94],
        [720, 117, 85, 4, -4, 0.95],
        [825, 121, 89, 2, -4, 0.97],
        [940, 126, 91, 2, -2, 0.94],
        [1000, 129, 96, 0, 0, 0.93],
        [1087, 134, 103, -4, 3, 0.92],
        [1168, 138, 109, -4, 5, 0.94],
        [1204, 141, 112, -3, 4, 0.92],
        [1228, 143, 114, -3, 3, 0.92],
    ]
)


def bottom(a):
    a = np.arctan2(sin(a), cos(a))
    return (
        1224
        - 32 * gauss(a, -0.29, 0.346)
        - 24 * gauss(a, 0.69, 0.20)
        - 1.9 * sin(5 * a)
        - 1.5 * cos(8 * a)
    )


def tunic(a, h, extra=0):
    a, h = np.broadcast_arrays(a, h)
    w, d, mx, mz, p = section(h)
    sa, ca = sin(a), cos(a)
    g = gauss
    leg = smooth((h - 652) / 350)
    skirt = smooth((h - 610) / 72)
    hem = smooth((h - 1040) / 172)
    front = smooth(1.48 * ca)
    # compression at the waist, long weight-bearing folds, leading knee to viewer left
    t = a + 0.10 * sin((h - 900) / 147) + 0.03 * cos(h / 44)
    r = (
        2.56 * sin(9 * t + 0.2)
        + 1.77 * sin(14 * a + cos(h / 91))
        + 1.1 * cos(21 * t + h * 0.008)
        + 0.58 * cos(32 * a - 0.02 * h)
    ) * (skirt + 0.17)
    r += skirt * (3.6 + hem * 4) * sin(5 * a + sin(h * 0.009) - 0.26) * (0.54 + 0.46 * ca**2)
    r += front * (
        g(a, -0.42 + 0.00023 * (h - 930), 0.38) * (4 * skirt + leg * 19 + 10 * g(h, 1003, 89))
        - g(a, 0.066 + 0.00032 * (h - 850), 0.10) * (skirt * 4.6 + 8 * leg)
        + g(a, 0.643, 0.25) * (6 * leg + 3 * hem)
        - g(a, 0.94, 0.11) * 5 * hem
    )
    # Bias folds on the leading thigh die out before the belt
    for hh, sl, amp, wd, u in [
        (844, -47, 2.3, 10, -0.27),
        (921, -56, 3.8, 12, -0.31),
        (956, -42, 4.3, 13, -0.25),
        (1011, 62, 4.5, 18, -0.4),
        (1042, 83, 5, 18, -0.16),
        (1107, -96, 3.4, 15, -0.67),
        (1143, -48, 3, 13, -0.43),
    ]:
        j = (h - hh - sl * (a - u) - 49 * (a - u) ** 2) / wd
        r += amp * (g(j, 0.57, 1.1) - 0.71 * g(j, -0.46, 0.67)) * g(a, u, 0.39)
    r += hem * (2.63 * cos(12 * a + h * 0.025) + 1.71 * sin(19 * a - h * 0.039))
    r += (
        (1 - skirt)
        * front
        * (4.7 * g(np.abs(a), 0.54, 0.44) * g(h, 478, 47) - 1.24 * g(a, 0, 0.13) * g(h, 516, 38))
    )
    r += (1 - skirt) * (2.34 * sin(12 * a + 0.05 * h) + 0.9 * cos(23 * a - 0.022 * h)) * g(h, 575, 44)
    r += (
        (1 - skirt)
        * g(abs(a), 1.03, 0.35)
        * (3.8 * sin(10 * a + (h - 480) * 0.076) + 1.4 * cos(17 * a - h * 0.1))
    )
    r += 0.57 * sin(24 * a + 0.013 * h) * sin(0.022 * h - 3 * a) + 0.32 * cos(32 * a + h * 0.11)
    r += extra
    return point(mx + w * spow(sa, p) + sa * r, h, mz + d * spow(ca, p) + ca * r)


nape = widths(
    [
        [326, 26, 29, -6],
        [336, 32, 32, -6],
        [347, 36, 35, -5],
        [363, 39, 37, -4],
        [387, 41, 41, -3],
        [404, 47, 50, -1],
        [420, 56, 58, 1],
        [439, 65, 62, 1],
    ]
)


def collar_y(t):
    return 400 + 33.6 * np.maximum(0, cos(t)) ** 2.48 + 2.24 * sin(t * 2) + 1.46 * cos(7 * t)


def coat(a, h):
    v = tunic(a, np.maximum(377, h))
    w, d, m = nape(np.clip(h, 326, 439))
    ss = 1.22 - 0.0114 * (h - 339)
    r = 3.04 * gauss(abs(a), ss, 0.158) * gauss(h, 379, 41) + 2.32 * gauss(abs(a), 0.07, 0.25) * gauss(
        h, 384, 11.8
    )
    r += 0.79 * cos(9 * a + h * 0.072) + 0.43 * sin(16 * a + h * 0.15)
    p = point((w + r) * sin(a), h, m + (d + r) * cos(a))
    q = smooth((h - collar_y(a) + 17.3) / 18.3)[..., None]
    return p * (1 - q) + v * q


def collar():
    a = np.linspace(-pi, pi, 111)
    for i in range(3):
        h = collar_y(a) + i * 4.22 - 1.6
        p = coat(a, h)
        p += xyz(1.26 * sin(a), 0, 1.26 * cos(a))
        tube(B if i != 1 else R, p, 2.67 - i * 0.55, 7, closed=True, c=0.97)


def cloth():
    t = np.linspace(-pi, pi, 145)[None, :]
    v = np.r_[np.linspace(0, 0.32, 43)[:-1], np.linspace(0.32, 1, 89)][:, None]
    h = 380 + (bottom(t) - 380) * v
    h = np.vstack([np.broadcast_to(np.linspace(327, 379, 18)[:, None], (18, h.shape[1])), h])
    a = np.broadcast_to(t, h.shape)
    pts = coat(a, h)
    # Orient grid towards the outside, preserve a continuous seam
    uv = np.stack([a * 114, h], -1)
    sh = 1 - 0.054 * (0.5 + 0.5 * sin(13 * a + h * 0.01) * cos(0.04 * h))
    surface(B, pts, uv=uv, c=sh, wrap=True, flip=True)
    # lined hem with a dark return and an enclosed underside
    t = t[0]
    hem = tunic(t, bottom(t))
    inside = tunic(t, bottom(t) - 1, -5)
    surface(P, np.stack([hem, inside]), flip=True, wrap=True)
    close_disk(P, inside, v3(0, -1, 0), 0.78)
    close_disk(P, pts[0], v3(0, 1, 0))
    collar()
    hem_trim()
    front_trim()
    belt()
    for s in [-1, 1]:
        with at(s=(s, 1, 1)):
            # soft leather boots and a two-layer sole
            if s < 0:
                x, h, z = 42, 1206, 106
            else:
                x, h, z = 86, 1207, 54
            with at(point(x, h, z), ry(0.19)):
                ball(B, [0, -2, 0], [31, 21, 54], 22, 11, pow=0.72)
                ball(P, [0, -16, 2], [31.7, 5.6, 54.2], 24, 8, pow=0.61)
                a = np.linspace(-pi, pi, 33)
                tube(R, xyz(31.1 * sin(a), -13.0 + cos(a), 53.8 * cos(a)), 1.4, 6, closed=True)
                for i in range(3):
                    a = np.linspace(-1.28, 1.28, 15)
                    tube(
                        B,
                        xyz(28 * sin(a), 2 + 14 * cos(a) - i, 17 + 9 * cos(a) + i * 5),
                        1,
                        5,
                        c=0.9,
                        cap=False,
                    )


def hem_trim():
    a = np.linspace(-pi, pi, 151)[None, :]
    h = bottom(a) + np.array([[0], [-3.3], [-22.6], [-26]])
    v = tunic(a, h, np.array([[1.3], [2.3], [2.3], [1.15]]))
    surface(P, v, c=0.97, wrap=True)
    for r, i in [(1.61, 0), (1.25, 1), (1.34, 2), (1.6, 3)]:
        tube(R, v[i], r, 6, c=0.97, closed=True)
    # a running palmette framed by paired cords
    n = 32
    ao = np.arange(n) * 2 * pi / n - pi
    for a in ao:
        u = np.linspace(0, 1, 10)
        ang = a + u * pi * 2 / n
        tube(R, tunic(ang, bottom(ang) - 13 + 6.7 * cos(2 * pi * u), 3.42), 1.21, 5, cap=False)
        for s in [-1, 1]:
            ang = a + (0.5 + s * np.array([0, 0.12, 0.22, 0.26, 0.18, 0.11])) * 2 * pi / n
            h = bottom(ang) + np.array([-7, -10, -15, -19, -19, -16])
            tube(R, tunic(ang, h, 3.5), 1.02, 5, cap=False)


cut = spline(
    [
        [413, 0.245],
        [465, 0.19],
        [517, 0.163],
        [604, 0.118],
        [678, 0.119],
        [793, 0.086],
        [917, 0.077],
        [1020, 0.152],
        [1124, 0.266],
        [1170, 0.314],
        [1217, 0.412],
    ]
)


def trim_pt(x, h, d=3.5, back=False):
    x, h = np.broadcast_arrays(x, h)
    w = section(h)[0]
    a = (pi if back else cut(h)[..., 0]) + x / w
    return tunic(a, h, d)


def front_trim():
    for back in [True, False]:
        h = np.linspace(424 if back else 473, 1197, 105)[:, None]
        x = (
            np.array([[-4, -1, 3, 5, 16, 23, 31, 35]])
            if not back
            else np.array([[-18, -15, -9, 0, 9, 15, 18]])
        )
        v = trim_pt(
            x, h, np.array([[1.3, 2.62, 2.9, 2.42, 2.63, 2.74, 2.67, 1.38]]) if not back else 2.3, back
        )
        surface(B, v, flip=True)
        for a, r in (
            [(-2.3, 2.6), (2.3, 1.14), (7, 1.23), (33, 1.36)] if not back else [(-16, 1.5), (15, 1.5)]
        ):
            tube(R, trim_pt(a, h[:, 0], 3.1, back), r, 6, cap=False)
        # mirrored interlaced vine with raised leaves and small bosses
        width = 11.5
        for i in range(26):
            hc = 483 + 27.55 * i
            if hc < 637 and hc > 584:
                continue
            if back and hc < 651:
                continue
            for s in (-1, 1):
                mid = 0 if back else 19
                a = np.array([0, 4, 9, 11, 10, 6, 4, 6.5, 8, 6])
                y = np.array([-14, -9, -6, -0.7, 3, 4.5, 2, -0.5, 0.7, 2])
                pts = trim_pt(mid + s * a, hc + y, 4.4, back)
                tube(R, pts, 1.64, 5, c=0.98, cap=False)
                a = np.array([11, 8, 3, 0, 1.8, 5.2, 6.2, 5.2])
                y = np.array([7, 7, 4, 0, -2, -4, -5, -7])
                tube(R, trim_pt(mid - s * a, hc + y, 4.4, back), 1.12, 5, cap=False)
                leaf = trim_pt(mid + np.array([0, 5.3, 9]) * s, hc + np.array([9, 11, 13]), 4.45, back)
                tube(R, np.column_stack([leaf, [0.52, 2.13, 0.6]]), k=5, cap=False)
            ball(R, trim_pt(mid, hc + 5, 4.5, back), [2.23, 2.1, 1.79], 7, 4)
    # wide diagonal collar braid
    for s in [-1, 1]:
        t = np.linspace(0, 1, 20)
        h = 482 - (60 if s < 0 else 54) * t
        a = 0.165 + s * t * (1.07 if s < 0 else 0.53)
        p = tunic(a, h, 4)
        tube(R, p, 2.66, 7, cap=False)
        q = tunic(a, h + 5, 3.4)
        tube(R, q, 1.32, 6, cap=False)
        for i in range(3, 17, 2):
            u = np.array([i - 1, i, i + 1, i + 2])
            q = tunic(a[u], h[u] + [6, 12, 14, 9], 4.0)
            tube(R, q, 1.37, 5, cap=False)


def disc_boss(pos, r, zdepth=1, n=18):
    with at(pos, s=[r, r, r * zdepth]):
        lathe(
            P,
            [
                (-0.24, 0.86),
                (-0.06, 1.04),
                (0.08, 1.0),
                (0.12, 0.92),
                (0.17, 0.88),
                (0.19, 0.68),
                (0.23, 0.65),
                (0.29, 0.39),
            ],
            k=32,
            rot=rx(pi / 2),
            sharp=True,
        )
        for radius, z, b in [(0.98, 0.11, 0.046), (0.78, 0.19, 0.047), (0.38, 0.28, 0.04)]:
            torus(R, [0, 0, z], radius, b, 26, 5, rot=rx(pi / 2))
        for i in range(n):
            a = 2 * pi * i / n
            with at(r=rz(a)):
                ball(R, [0, 0.574, 0.235], [0.067, 0.175, 0.081], 6, 4, c=0.97)
                if i % 2 == 0:
                    ball(R, [0, 0.87, 0.18], 0.056, 6, 4)
        ball(R, [0, 0, 0.26], [0.33, 0.33, 0.11], 16, 6)
        for j in range(8):
            with at(r=rz(pi * j / 4)):
                ball(B, [0, 0.212, 0.351], [0.043, 0.106, 0.036], 6, 4, c=0.9)


def belt():
    def bp(a, dh=0, r=0):
        return point(
            (99.8 + r) * spow(sin(a), 0.955),
            616 - 4.6 * cos(a) - 1.75 * sin(a) + dh,
            (75.8 + r) * spow(cos(a), 0.955) - 1,
        )

    a = np.linspace(-pi, pi, 81)[None, :]
    hs = np.array([[-19.8, -18.33, -14, -11, 11, 14, 18.4, 19.5]]).T
    v = bp(a, hs, np.array([[-0.43, 1.94, 2.1, 1.35, 1.4, 2.3, 1.96, -0.25]]).T)
    surface(P, v, flip=True, wrap=True)
    for i in [1, 2, 5, 6]:
        tube(R, v[i], 1.3, 6, closed=True, c=0.97)
    for a in np.linspace(0, 2 * pi, 32, endpoint=False):
        x = a + 0.076 * np.array([-1, 1, 1, -1, -1])
        h = np.array([-9, -9, 9, 9, -9])
        tube(R, bp(x, h, 2.9), 1.17, 5, cap=False)
        tube(B, bp(a + 0.041 * np.array([-1, 1, -1, 1]), [-7, -4, 4, 7], 3.8), 1.5, 5, cap=False)
    disc_boss(point(14, 610, 80.4), 24.2)
    disc_boss(point(21, 475, 91.6), 13.55, 1.15, 16)
