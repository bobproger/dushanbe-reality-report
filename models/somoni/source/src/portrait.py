"""Portrait. A sectioned head with an analytic facial relief, modelled eyelids, pinnae and cast hair."""

from robe import *
from regalia import crown

shape = widths(
    [
        # y ; half width ; face ; nape ; temples ; fullness
        [236, 12, 12, 23, -9, 0.93],
        [245, 33, 30, 46, -8, 0.9],
        [259, 44, 43.2, 57, -7, 0.83],
        [274, 47, 46, 57, -5, 0.77],
        [285, 46.6, 46.8, 56, -4, 0.74],
        [292, 46.2, 46.1, 55, -4, 0.76],
        [299, 46.2, 43.4, 53, -3, 0.78],
        [306, 46.6, 45.2, 52, -3, 0.75],
        [313, 46.4, 46.4, 51, -2, 0.73],
        [320, 45.9, 47.7, 49, -1, 0.77],
        [326, 45.2, 48.8, 48, -1, 0.79],
        [336, 43.4, 48, 42, 0, 0.77],
        [343, 41.3, 46.9, 37, 1, 0.77],
        [349, 39.3, 47.6, 32, 2, 0.77],
        [355, 34.5, 48.9, 26, 6, 0.74],
        [360, 29.1, 48, 19, 10, 0.72],
        [364, 23.6, 45.7, 12, 15, 0.7],
        [367, 17.3, 40.6, 5, 20, 0.7],
        [370, 8.3, 29, -9, 19, 0.78],
        [371, 1, 21, -16, 19, 0.9],
    ]
)
nose = widths(
    [
        [276, 0, 5.4],
        [285, 1.2, 6.2],
        [292, 6.2, 5.14],
        [300, 12.2, 4.64],
        [308, 16.3, 4.94],
        [313, 18.9, 5.4],
        [316, 20.6, 5.32],
        [318.2, 20.3, 5.49],
        [320.3, 17.7, 4.96],
        [322.3, 10.75, 3.97],
        [323.6, 3.9, 2.53],
        [325.35, 1.1, 2.52],
        [330, 0, 3.7],
    ]
)


def face(x, h):
    """Depth in front of the ears. All folds are evaluated on the same unbroken surface."""
    w, f, back, tem, p = shape(h)
    a = abs(x)
    g = gauss
    # front plane and the two lateral planes of the cheek
    z = tem + (f - tem) * np.maximum(0, 1 - (a / w) ** (2 / p)) ** (p * 0.65)
    z -= g(a, 38, 6) * g(h, 303, 29) * 2.5
    z -= g(a, 32, 7) * g(h, 279, 15) * 1.35
    z -= g(a, 30.8, 8.2) * g(h, 329, 10) * 1.33
    z += g(a, 32.8, 6.32) * g(h, 341, 10) * 1.5
    z += 3.22 * g(a, 26.05, 10.94) * g(h, 313 - 0.22 * (a - 24), 7.86)
    z += 2.36 * g(a, 17, 6.5) * g(h, 314, 5.3)
    z += 2.65 * g(a, 13.1, 8) * g(h, 322, 9.4)
    # deep orbital sockets, transverse folds, the brows and glabella
    z -= 7.1 * g(a, 17.45, 11.93) * g(h, 299.8 + 0.02 * (a - 16), 6.32)
    z -= 1.5 * g(a, 16, 11.8) * g(h, 296.85 - 0.14 * (a - 18), 2.1)
    z += 1.34 * g(a, 17.55, 10) * g(h, 305.2 + 0.06 * (a - 18), 1.81)
    z -= 0.54 * g(a, 17.3, 9) * g(h, 307 + 0.07 * (a - 18), 0.95)
    brow = 292.38 - 0.358 * (a - 7) + 0.0146 * (a - 16) ** 2
    z += (6.76 * g(a, 14.5, 11.93) + 3.9 * g(a, 26, 10.05)) * g(h, brow, 4.19)
    z += 3.32 * g(a, 7.76, 5.23) * g(h, 287.5 - 0.71 * (a - 8), 6.48)
    z += 1.33 * g(a, 3.84, 2.94) * g(h, 288.3, 5.3)
    z -= 1.54 * g(x, 0, 1.25) * g(h, 285, 4.82)
    z -= 1.12 * g(a, 7.04 - 0.38 * (h - 284), 1.02) * g(h, 284, 5.47)
    z -= 0.39 * g(h, 279 + 0.023 * (a - 12) ** 2, 0.72) * g(a, 13, 17)
    z += 0.51 * g(h, 278 + 0.023 * (a - 12) ** 2, 1.25) * g(a, 13, 17)
    z -= 0.84 * g(a, 12.4, 8.9) * g(h, 283 - 0.41 * (a - 11), 1.12)
    # nose, tapering wings, nostrils carved into the lower plane
    height, breadth = nose(np.clip(h, 276, 330))
    z += height * g(a, 0, breadth)
    z += 2.62 * g(a, 2.4, 3.53) * g(h, 316.92, 3.87)
    z += 8.73 * g(a, 7.98, 3.51) * g(h, 317.67 + 0.15 * (a - 7), 3.56)
    z += 1.2 * g(a, 7.0, 3.0) * g(h, 313, 4.0)
    z -= 4.15 * g(a, 6.7, 2.28) * g(h, 319.9 - 0.22 * (a - 6.7), 1.12)
    z -= 1.72 * g(a, 10.55, 1.05) * g(h, 319.86 - 0.51 * (a - 8), 2.51)
    # folds from alae to the corners of the mouth
    crease = 11.4 + 0.79 * (h - 321) - 0.012 * (h - 321) ** 2
    z += 1.86 * g(a, crease + 5.36, 5.13) * g(h, 329, 9.44)
    z -= 1.05 * g(a, crease, 1.84) * g(h, 329, 10.32)
    z += 1.46 * g(a, 3.13, 1.75) * g(h, 326, 3.41)
    z -= 1.1 * g(x, 0, 1.37) * g(h, 326.4, 3.1)
    # plate of the moustache, softened into the face
    z += 2.93 * g(a, 10, 9.4) * g(h, 327.6 + 0.47 * a, 4.3)
    # upper and lower lip, narrow cleft, chin and mental crease
    lip = 337.5 + 0.00734 * a * a - 0.56 * g(a, 6, 2.7) + 0.17 * x / 14.0
    z += 1.86 * g(a, 9, 11.84) * g(h, lip, 5.76)
    z += 3.36 * g(a, 5.57, 8.67) * g(h, lip - 1.61, 1.88)
    z += 4.32 * g(a, 2.78, 10.6) * g(h, lip + 2.25, 2.63)
    z -= 1.38 * g(h, lip, 0.66) * g(x, 0, 13.48)
    z -= 1.1 * g(a, 15.24, 2.1) * g(h, 339.34, 2.05)
    z -= 1.3 * g(h, 345.4 + 0.009 * a**2, 1.85) * g(a, 1.4, 11.65)
    z += 3.95 * g(h, 354.64, 6.92) * g(a, 6.47, 11.87)
    z -= 0.96 * g(x, 0, 2.37) * g(h, 355.15, 3.42)
    z += 0.65 * g(h, 360.02, 2.6) * g(a, 16, 7.12)
    z += 0.1 * sin(0.59 * h + 0.34 * x) * sin(0.81 * x - 0.25 * h) + 0.071 * cos(0.93 * x + 0.42 * h)
    return z


def skull():
    # sample much more finely at eyes, nose and lips than the back of the cranium
    a = np.r_[
        np.linspace(-pi, -1.21, 25)[:-1], np.linspace(-1.21, 1.21, 143)[:-1], np.linspace(1.21, pi, 25)
    ][None, :]
    h = np.r_[np.linspace(236, 276, 14)[:-1], np.linspace(276, 345, 126)[:-1], np.linspace(345, 371, 20)][
        :, None
    ]
    w, f, b, m, p = shape(h)
    x = w * sin(a)
    z = np.where(cos(a) > 0, face(x, h), m + (-b - m) * np.maximum(0, -cos(a)) ** 0.97)
    z += 0.73 * sin(3 * a) * gauss(h, 335, 37)
    pts = point(x, h, z)
    uv = np.stack(np.broadcast_arrays(a * 52, h), axis=-1)
    surface(B, pts, uv=uv, flip=True, wrap=True)
    close_disk(P, pts[0], v3(0, 1, 0))
    close_disk(P, pts[-1], v3(0, -1, 0))
    # eyelid margins and corneal surfaces follow the eye socket
    for s in [-1, 1]:
        with at(s=(s, 1, 1)):
            t = np.linspace(0.0, 1.0, 26)
            x = 7.66 + 20.1 * t
            y = 301.65 - 1.42 * t + 0.32 * sin(2 * pi * t)
            wide = np.maximum(0, sin(pi * t)) ** 0.74
            up = y - 3.19 * wide
            low = y + 1.43 * wide
            pupil = 17.33

            def depth(x, y):
                return (
                    31.84
                    + np.sqrt(np.maximum(1.0, 10.96**2 - (x - 17.32) ** 2 * 0.75 - (y - 300.1) ** 2))
                    + 0.1 * (18 - x)
                )

            h = up[None, :] + (low - up + 0.04)[None, :] * np.linspace(0, 1, 9)[:, None]
            # sclera is a convex lens, set behind both lids
            eye_z = depth(x, h)
            surface(P, point(x, h, eye_z), c=0.94, flip=True)
            for i, (edge, dest, wid) in enumerate([(up, -1, 4.7), (low, 1, 4.2)]):
                y0 = edge
                a = np.linspace(0, 1, 7)[:, None]
                y = y0[None, :] + dest * a * (wid + 0.41 * sin(pi * t))
                z0 = np.maximum(face(x, y0), depth(x, y0))
                z = face(x, y)
                z = z * a + z0 * (1 - a) + (1.04 + 0.79 * sin(pi * a)) * wide - 0.5 * a
                z[-1] = face(x, y[-1]) - 0.33
                surface(B, point(x, y, z), flip=i == 1, c=0.98)
                q = point(x, y0, z0 + 0.61 * wide)
                tube(B, q, 0.46 if i else 0.81, 6, cap=False)
                if not i:
                    q = point(x, up - 0.78, face(x, up - 0.78) + 0.56)
                    tube(P, q, 0.44, 5, c=0.9, cap=False)
            ball(P, point(17.37, 300.4, 42.66), [3.23, 2.51, 0.39], 16, 7, c=0.81)
            ball(I, point(17.3, 300.48, 43.01), [1.35, 1.66, 0.26], 14, 6, c=0.98)
            # chiselled, almost horizontal eyebrow strands
            for j in range(5):
                t = np.linspace(0, 1, 16)
                x = 4.51 + 1.79 * j + (26.14 - j * 0.52) * t
                h = (
                    291.98
                    - 0.31 * (x - 7)
                    + 0.0144 * (x - 16) ** 2
                    + (j - 2) * 0.85
                    + 0.59 * cos(5 * t + j)
                )
                z = face(x, h) + 0.16
                tube(
                    B,
                    np.column_stack([point(x, h, z), 0.137 + 0.53 * sin(pi * t) ** 0.79]),
                    k=5,
                    c=0.9 - 0.018 * j,
                    cap=False,
                )
            x = np.linspace(4.3, 9.5, 13)
            h = 319.88 - 0.16 * (x - 6.6) + 0.49 * cos((x - 4.3) * 1.17)
            z = face(x, h) + 0.21
            tube(
                I,
                np.column_stack(
                    [point(x, h, z), 0.17 + 0.88 * sin(np.linspace(0.03, pi - 0.03, len(x)))]
                ),
                k=6,
                c=0.61,
                cap=False,
            )
            # swept moustache, individually modelled strands with taper
            for j in range(6):
                u = np.linspace(0, 1, 19)
                x = 0.24 + 0.25 * j + u * (21.9 - 0.78 * j) + 0.64 * sin(u * 6 + j * 0.37)
                h = (
                    325.27
                    + j * 1.28
                    + u * (5.2 - 1.11 * j)
                    + 6.28 * u**2.3
                    + 0.5 * cos(8 * u + 0.8 * j)
                    - 1.29 * sin(3 * u)
                )
                z = face(x, h) + 0.72 + 1.1 * sin(pi * u)
                r = (
                    0.28
                    + (1.54 - abs(j - 2.46) * 0.122) * np.maximum(0, sin(pi * (u * 0.84 + 0.14))) ** 0.65
                )
                tube(
                    B if j % 3 else P,
                    np.column_stack([point(x, h, z), r]),
                    k=6,
                    c=0.9 - 0.02 * j,
                    cap=False,
                )
            ear()
    x = np.linspace(-16.3, 16.3, 29)
    h = 337.5 + 0.00734 * x * x - 0.56 * gauss(abs(x), 6, 2.7) + 0.17 * x / 14.0
    z = face(x, h)
    tube(P, point(x, h, z + 0.47), 0.42, 6, c=0.77, cap=False)


def ear():
    with at(point(47.3, 319, 0.33), ry(0.59), s=[0.91, 1, 1.26]):
        ball(B, [0, -0.67, 0.13], [10.16, 16.5, 5.46], 22, 14, rot=rz(-0.21))
        ball(P, [2.24, 1.34, 5.05], [6.44, 10.21, 1.61], 16, 9, c=0.74)
        tube(
            B,
            [
                [-4, 7, 3, 2.1],
                [-0.1, 13, 4.1, 2.53],
                [7.31, 13.7, 4.13, 2.21],
                [10.22, 8, 3.74, 2.14],
                [9, 1, 4.38, 1.84],
                [5.78, -7.63, 4.34, 2.19],
                [2.97, -13, 3.64, 2.45],
                [-2.5, -12.36, 3.21, 2.58],
            ],
            k=8,
            steps=25,
            cap=False,
        )
        tube(
            B,
            [
                [5.34, 9, 6.17],
                [1.74, 6.36, 6.29],
                [-0.44, 1.2, 6.58],
                [2.79, -1.54, 6.49],
                [3.02, -6.4, 5.68],
                [1.32, -9.38, 4.7],
            ],
            1.51,
            7,
            steps=15,
            cap=False,
        )
        ball(B, [-3.03, -1.46, 5.12], [2.81, 4.2, 2.57], 12, 7)


def curls():
    # Flowing locks carved round the nape, with shorter ringlets at the temples.
    rng = np.random.default_rng(910)
    for j, a in enumerate(np.linspace(1.54, 2 * pi - 1.54, 14)):
        q = sin((a - 1.54) / (pi * 2 - 3.08) * pi)
        side = 1 if a < pi else -1
        with at(r=ry(a)):
            root = 39.1 + q * 7.5
            h = 342.7 + 27 * q + 5.7 * cos(6 * a)
            vine(
                P,
                [
                    [0, 266, root - 11, 12.8],
                    [1, 282, root - 4, 12.7],
                    [0, 303, root - 2, 11.5],
                    [-1, h - 21, root - 4, 11.57],
                    [0, h - 5, root - 10, 10.73],
                ],
                k=11,
                c=0.93,
            )

    def lock(x, y, z, w, L, sign):
        with at(point(x, y, z), rz(rng.uniform(-0.54, 0.54)), s=(sign * w, w * L, w)):
            u = np.linspace(0, 1, 16)
            ang = -0.015 - 5.45 * u
            a = np.array(
                [
                    [-0.67, 2.42, -0.95, 0.49],
                    [-0.31, 1.67, -0.32, 0.79],
                    [0.25, 1.26, 0.02, 0.9],
                    [0.71, 1.1, 0.09, 0.87],
                ]
            )
            rad = 1.04 - u * 0.83
            path = xyz(rad * cos(ang + 0.24) + 0.03, rad * sin(ang + 0.24), 0.24 + 0.21 * u)
            path[:, 1] += 0.56
            path[:3, :2] += np.linspace(0.91, 0.04, 3)[:, None] * np.array([-0.17, 0.03])
            path = np.column_stack([path, 0.745 - 0.55 * u])
            path[:1, 3] = 0.79
            pts = cat(np.vstack([a, path]), 23)
            tube(P, pts, k=10, c=0.98, cap=True)
            for i in range(3):
                t = np.linspace(0, 1, len(pts))
                tangent = unit(np.gradient(pts[:, :3], axis=0))
                off = unit(np.cross(tangent, [0, 0, 1]))
                ang = (i - 1) * 0.66 + 0.23 * sin(8 * t + i)
                dis = pts[:, 3] * 0.94
                p = (
                    pts[:, :3]
                    + off * (sin(ang) * dis)[:, None]
                    + cos(ang)[:, None] * dis[:, None] * [0, 0, 1]
                )
                tube(
                    B,
                    np.column_stack([p, pts[:, 3] * (0.16 if i == 1 else 0.134)]),
                    k=5,
                    cap=False,
                    c=0.96,
                )

    for j, a in enumerate(np.linspace(1.91, 2 * pi - 1.91, 10)):
        s = -1 if j >= 5 else 1
        with at(r=ry(a)):
            top = 309.6 + 5.5 * cos(9 * a)
            depth = 54.1 + 5.17 * sin((a - pi) * 1.6 + pi / 2)
            lock(rng.uniform(-4, 4), top - 9.6, depth - 0.45, rng.uniform(7.83, 8.75), 1.14, s)
            lock(rng.uniform(-6, 3), top + 14.4, depth + 1.05, rng.uniform(7.8, 9.1), 1.17, s)
            low = 342 + 16 * cos(a - pi)
            lock(
                rng.uniform(-3, 6), low + rng.uniform(-5, 1), depth - 1.1, rng.uniform(7.6, 8.62), 1.19, s
            )
    for s in [-1, 1]:
        with at(s=[s, 1, 1]):
            for a, h, z, w in [
                (1.26, 295, 46.9, 6.9),
                (1.49, 296, 51.5, 6.7),
                (1.851, 313, 57, 7.37),
                (2.035, 334, 52, 6.95),
                (1.729, 346.1, 51.9, 7.32),
                (1.54, 359.1, 48.2, 7.55),
            ]:
                with at(r=ry(a)):
                    lock(0, h, z, w, 0.88, 1)
            # short tapered sideburn and a short stray lock behind the lobe
            vine(
                P,
                [[43, 276, 12, 6], [45, 289, 16, 5.7], [43, 305, 15, 3.8], [43.6, 318, 14, 1.23]],
                k=9,
                c=0.9,
                steps=12,
            )
            vine(
                P,
                [[43, 325, -12, 6], [48, 336, -10, 9], [45, 349, -6, 7.3], [39, 359, -12, 5.4]],
                k=9,
                c=0.93,
                steps=12,
            )


def portrait():
    with at([2.7, 0, 0], ry(0.075)):
        skull()
        curls()
        with at(point(0, 281, -5), rx(-0.043), s=[1.01, 0.762, 1.05]):
            crown(False)
