"""Two inward-looking guardian lions. Local Y is vertical, Z is along the animal."""

from geometry import *
from sculpt import Clay

B = "Bronze"
R = "Relief"
P = "Patina"
I = "Incised"


def lion_base():
    q = Clay([-42, -8, -77], [42, 112, 82], 0.9)
    # shoulders and thorax, narrowing towards loins
    q.ell([0, 30, -3], [24.44, 25.6, 43.26], 7, p=2.04)
    q.ell([0, 28.6, -27], [23, 21, 34], 7)
    q.ell([0, 26, -42], [24.14, 21.45, 21.52], 7)
    q.ell([0, 27, 19], [25, 23.36, 25.7], 7)
    q.ell([0, 52, 21], [25.88, 36.6, 27.4], 6, rx(0.38))
    q.ell([0, 58, 28], [26.7, 32.9, 22.4], 5.24, rx(0.42))
    q.ell([0, 77, 31.5], [23.4, 27.76, 22.7], 5.2)
    q.ell([0, 48, 6], [23.43, 20.1, 17.1], 7.7)
    for s in [-1, 1]:
        # tucked rear legs
        q.ell([17 * s, 20, -42], [16.1, 17.6, 21.3], 4, rx(0.37), p=2.13)
        q.ell([20.55 * s, 23, -32], [13.24, 15.84, 21], 3, rx(-0.42))
        q.line([[23 * s, 18, -23, 9.9], [27 * s, 9.6, -32, 7.7], [26 * s, 7, -42, 7.6]], 3.12)
        q.ell([26.5 * s, 6.63, -24], [8.34, 6.89, 19.32], 2.34, ry(0.09 * s), p=2.33)
        for j in range(4):
            x = (19.96 + j * 4) * s
            z = -5.6 + 1.81 * sin(pi * j / 3.0)
            q.ell([x, 5.7, z], [2.94, 5.18, 6.8], 1.09, ry(0.12 * s))
        # shoulder muscles and bend of elbow
        q.ell([17.3 * s, 36.5, 15.7], [12.63, 21.8, 19.4], 3.1, rx(-0.12))
        q.line([[19 * s, 33, 14, 10.83], [21 * s, 21, 13, 9.2], [22.9 * s, 11, 19, 9.8]], 4.2)
        q.ell([14.37 * s, 49, 35], [14.68, 18.42, 16], 3.2, rx(0.28))
        q.ell([11.82 * s, 42, 39], [14.25, 15.9, 12.46], 3.67, rz(0.13 * s))
    # the lower forearm leads to a planted paw; the other crosses it
    q.line(
        [
            [22, 9.97, 19, 10.44],
            [19.42, 9.8, 32, 10.7],
            [9, 9, 48, 8.56],
            [-1, 8.38, 59, 7.3],
            [-9.85, 7.3, 62, 7.88],
        ],
        3.1,
    )
    q.ell([-7.63, 7.27, 62], [11.53, 7.51, 9.59], 2.54, ry(-0.13), p=2.22)
    q.line(
        [
            [-23.2, 12, 18, 10.1],
            [-21.24, 14.13, 33, 9.66],
            [-11.62, 19.1, 44, 9.15],
            [1.22, 22.36, 51, 8.1],
            [12.37, 21.62, 52, 7.65],
        ],
        2.64,
    )
    q.ell([12, 21, 52.44], [12.21, 8.02, 10.6], 2.3, ry(0.27), p=2.2)
    for leg in [0, 1]:
        x, y, z = (-8, 6.45, 68.32) if leg == 0 else (13.62, 20.3, 58.83)
        for i in range(4):
            u = i - 1.5
            dy = 1.3 - 0.67 * abs(u)
            zz = z + 2.18 - 1.05 * u * u
            q.ell([x + u * 5.3, y + dy, zz], [3.66, 5.99, 5.9], 1.01, ry(0.15 * u + 0.19 * leg), p=2.2)
            if i > 0:
                q.ell([x + u * 5.3 - 2.68, y + dy + 3, zz + 3.6], [0.63, 3.34, 5.8], 0.67, rx(0.43), True)
        q.ell([x, y + 3.8, z - 6], [9.45, 4.64, 6.2], 1.85)
    # tail sweeps down from the spine and around the flank
    q.line(
        [
            [0, 32, -55.18, 3.2],
            [0.6, 24, -62, 3.24],
            [1, 15, -65, 3.7],
            [0.6, 8, -65, 3.66],
            [-5, 4, -64, 3.47],
            [-19, 3.3, -60, 3.19],
            [-27, 3.3, -55, 3.2],
            [-33, 3.3, -46, 3.28],
            [-35, 3.54, -31, 3.33],
        ],
        1.81,
        steps=21,
    )
    q.ell([-35, 5, -22], [4.12, 5.06, 10.45], 1.91, rx(-0.14))

    def weight(v):
        # bronze casting sits on a level surface
        v[:, 1] = np.maximum(v[:, 1], -0.18)
        v[:, 1] += 0.11 * sin(v[:, 0] * 0.76) * cos(0.61 * v[:, 2])
        return v

    q.emit(P, 21700, 0.55, warp=weight)
    for x, y, z in [(-8, 6.45, 68.32), (13.62, 20.3, 58.83)]:
        for i in range(4):
            u = i - 1.5
            ball(
                B,
                [x + u * 5.44, y - 0.6, z + 7.29 - u * u],
                [1.08, 1.65, 0.86],
                9,
                5,
                rot=rx(-0.38),
                c=0.93,
            )


def lion_head():
    q = Clay([-32, 47, 4], [32, 112, 76], 0.474)
    q.ell([0, 83.9, 37.88], [22, 20.6, 20.76], 4.3, p=2.23)
    q.ell([0, 72.35, 40.78], [19.69, 15.7, 18.73], 4.3)
    q.ell([0, 84.4, 47.2], [16.81, 15.84, 13.5], 3.3, rx(-0.1))
    q.ell([0, 73.14, 56], [14.55, 13.21, 10.37], 2.86, rx(0.2))
    q.ell([0, 64.6, 57.4], [10.54, 7.11, 10.27], 2.3, p=2.32)
    q.ell([0, 61.6, 58.78], [9.25, 5.7, 9.6], 2.8)
    # high nasal bridge and muzzle
    q.line([[0, 87.78, 56.27, 5.9], [0, 80.51, 60.9, 6.83], [0, 77.1, 64.1, 6.1]], 2.65)
    q.ell([0, 77.4, 63.36], [7.68, 5.39, 5.7], 2.13)
    for s in [-1, 1]:
        q.ell([13.41 * s, 80.2, 48.8], [7.1, 10.23, 9.26], 2.67, rz(s * 0.36))
        q.ell([6.85 * s, 71.19, 62.26], [7.28, 6.28, 8.1], 1.71, rz(-s * 0.22), p=2.28)
        q.ell([12.67 * s, 71.54, 55.3], [5.43, 7.45, 6.6], 1.16, rz(-s * 0.22))
        q.line([[2.54 * s, 87.24, 58, 3.7], [9 * s, 91.21, 55, 4.76], [16.2 * s, 91.9, 48.72, 3.75]], 2.1)
        q.ell([9.6 * s, 86.27, 57.17], [6.01, 3.35, 5.01], 1.37, rz(s * 0.33), True)
        q.line(
            [
                [4.96 * s, 84.32, 59.61, 0.81],
                [10.44 * s, 78.8, 61.22, 0.67],
                [14.45 * s, 77.62, 58.2, 0.34],
            ],
            0.41,
            True,
        )
        # outer ear and concha
        q.ell([17.31 * s, 97.27, 36.7], [7.58, 7.86, 4.8], 1.61, ry(s * 0.67) @ rz(s * 0.36))
        q.ell([19.94 * s, 98.58, 40.38], [5.44, 5.67, 3.92], 1.31, ry(s * 0.67) @ rz(s * 0.35), True)
        # cleft separating lip from lower jaw
        q.line(
            [
                [0, 67.8, 69.1, 1.24],
                [5.56 * s, 65.75, 68, 1.23],
                [10.05 * s, 65, 65, 1.23],
                [14.67 * s, 66.66, 58.78, 0.78],
            ],
            0.57,
            True,
        )
        q.line(
            [[0.9 * s, 90.54, 58.74, 0.81], [3.13 * s, 94.36, 55.6, 0.72], [7.13 * s, 98.39, 49.8, 0.41]],
            0.26,
            True,
        )
    q.ell([0, 69.89, 70], [0.65, 3.8, 2.74], 0.41, None, True)
    q.emit(B, 17200, 0.63)
    # eyes, lids, tear ducts
    for s in [-1, 1]:
        with at(s=[s, 1, 1]):
            ball(P, [9.67, 86.35, 54.94], [3.99, 2.81, 2.68], 13, 8, rot=rz(0.26), c=0.71)
            ball(I, [9.87, 86.23, 57.76], [1.36, 1.56, 0.62], 11, 6, c=0.83)
            tube(
                B,
                [
                    [4.83, 85.16, 57.96, 0.55],
                    [8.34, 87.27, 58.66, 1.01],
                    [11.63, 88.23, 57.24, 1.06],
                    [15.12, 87.95, 53.41, 0.61],
                ],
                k=6,
                cap=False,
                steps=11,
            )
            tube(
                B,
                [
                    [5.28, 85.14, 58.09, 0.65],
                    [8.6, 84.22, 58.03, 0.66],
                    [12.84, 84.97, 56.53, 0.96],
                    [15.39, 87.9, 53.02, 0.64],
                ],
                k=6,
                cap=False,
                steps=13,
            )
            tube(
                B,
                [
                    [5.05, 87.14, 58.84, 0.9],
                    [10.6, 90.74, 58.59, 1.4],
                    [15.21, 91.46, 55.65, 1.6],
                    [19.6, 90.73, 46.56, 0.7],
                ],
                k=7,
                cap=False,
                steps=12,
            )
            tube(
                P,
                [
                    [0.15, 67.1, 68.82, 0.52],
                    [6.15, 65.47, 67.94, 0.69],
                    [10.95, 64.65, 64.22, 0.49],
                    [14.45, 66.41, 58.23, 0.22],
                ],
                k=6,
                c=0.53,
                steps=11,
                cap=False,
            )
            for j in range(3):
                for i in range(3):
                    x = 4.12 + 2.05 * i
                    y = 69.3 + 1.43 * j + 0.3 * i
                    ball(
                        P,
                        [x, y, 70.33 - 0.102 * (x - 6.72) ** 2 - 0.063 * (y - 71.21) ** 2],
                        [0.28, 0.31, 0.29],
                        6,
                        4,
                        c=0.83,
                    )
    # broad angular nose with slightly turned-up alae
    q = Clay([-10, 70, 58], [10, 85, 75], 0.34)
    q.ell([0, 77.25, 68.18], [6.74, 3.61, 3.59], 0.96, p=2.47)
    q.ell([0, 75.32, 68.5], [2.71, 2.95, 2.9], 1.12)
    for s in [-1, 1]:
        q.ell([4.32 * s, 78.13, 68.08], [3.15, 2.48, 3.34], 1)
        q.ell([4.15 * s, 76.07, 71.53], [2.67, 1.07, 2.87], 0.63, rz(s * 0.47), True)
    q.emit(P, 1680, 0.42, c=0.72)
    # angular upper lip
    tube(
        P, [[0, 73.7, 69.9, 0.41], [0, 70.6, 69.6, 0.62], [0, 66.94, 69.93, 0.28]], k=5, c=0.56, cap=False
    )


def mane():
    # Overlapping, swept locks of hair, each with a central ridge
    gen = np.random.default_rng(1999)

    def lock(path, width, tall, normal, at_root=0.54):
        path = cat(path, 10)
        w = unit(np.gradient(path, axis=0))
        x = unit(np.cross(normal, w))
        z = unit(np.cross(w, x))
        t = np.linspace(0, 1, len(path))
        s = np.linspace(0, 2 * pi, 11)
        thick = PchipInterpolator([0, 0.13, 0.43, 0.71, 0.93, 1], [at_root, 0.84, 1, 0.75, 0.21, 0.028])(
            t
        )
        p = path[:, None] + thick[:, None, None] * (
            width * x[:, None, :] * cos(s)[None, :, None] + tall * z[:, None, :] * sin(s)[None, :, None]
        )
        surface(P, p, wrap=True, flip=False, c=gen.uniform(0.88, 1.0))
        sp = (
            path
            + z * thick[:, None] * tall * 0.93
            + x * thick[:, None] * width * (0.085 * sin(2 * pi * t))[:, None]
        )
        tube(B, np.column_stack([sp, 0.42 * thick + 0.034]), k=5, cap=False, c=0.92)

    for level, (h, z, rx_, rz_, count, length_) in enumerate(
        [
            (99.32, 31.67, 20.25, 21.46, 13, 17.4),
            (88.14, 28.36, 24.93, 25.24, 14, 20.5),
            (75.42, 23.1, 27.33, 25.4, 16, 22.5),
            (61.21, 18.76, 28.81, 28.7, 17, 22.13),
            (50.21, 16.23, 28.71, 30.7, 18, 17.45),
        ]
    ):
        angles = [0.95, 0.86, 0.70, 0.45, 0.16]
        for j, a in enumerate(np.linspace(angles[level], 2 * pi - angles[level], count)):
            n = v3(sin(a), 0.14, cos(a))
            x = v3(cos(a), 0, -sin(a))
            s = np.sign(3.1415 - a)
            if min(a, 2 * pi - a) < 1.25 and level < 2:
                continue
            center = v3((rx_ - 1.74) * sin(a), h + gen.uniform(-2.82, 1.2), z + (rz_ - 2) * cos(a))
            if level >= 3 and min(a, 2 * pi - a) < 1.35:
                center[2] += 3.8
            fall = length_ * gen.uniform(0.88, 1.19)
            width = gen.uniform(5.2, 7.1)
            drift = x * (s * gen.uniform(0.8, 3.7))
            positions = [
                center - [0, 0, 0],
                center + 1.42 * n - [0, 0.28 * fall, 2.14] + drift * 0.62,
                center + 2.5 * n - [0, 0.68 * fall, 4.4] + drift * 2.24,
                center + 1.43 * n - [0, fall, 7.14] + drift * 1.06,
            ]
            if level >= 3 and min(a, 2 * pi - a) < 1.35:
                positions[-1][2] += 9.6
                positions[2][2] += 6.5
            lock(positions, width, gen.uniform(4.23, 5.57), n)
    for s in [-1, 1]:
        with at(s=[s, 1, 1]):
            for i in range(4):
                x = 1.77 + 3.75 * i
                # swept forehead parting
                lock(
                    [
                        [x * 0.43, 96.57, 48 - i * 0.7],
                        [x * 0.87, 102.19, 43 - i * 0.7],
                        [x * 1.03, 102.88, 34 - i * 0.08],
                        [x * 1.26, 96.32, 21 - i * 0.83],
                    ],
                    3.96,
                    3.15,
                    [0, 1, 0],
                )
            for j in range(4):
                yy = 89.28 - 7.4 * j
                lock(
                    [
                        [15.6, yy, 47.12],
                        [20.2, yy - 6.8, 50.6],
                        [20.9, yy - 13.48, 47.85],
                        [18.86, yy - 20.10, 44.3],
                    ],
                    4.76,
                    3.93,
                    [0.77, 0, 0.67],
                )
            for i in range(3):
                x = 1.5 + 5.35 * i
                lock(
                    [
                        [x * 0.87, 62, 53.46],
                        [x, 56.84, 53],
                        [x * 0.9, 49.76, 49.3],
                        [x * 0.77, 43.54 + i * 1.6, 47.2],
                    ],
                    4.31,
                    3.63,
                    [0, 0, 1],
                )
                lock(
                    [
                        [17.48, 87.13 - i * 10, 45.34],
                        [22.54, 81 - i * 10, 42.4],
                        [25.16, 75.24 - i * 10, 38.23],
                        [19.5, 67.41 - i * 10, 46.75],
                    ],
                    5.08,
                    4.15,
                    [0.77, 0.11, 0.56],
                )
            for i in range(3):
                x = 7.15 + i * 5
                lock(
                    [
                        [x * 0.9, 46, 48],
                        [x, 42.41, 47.6],
                        [x * 1.08, 37.8, 45.1],
                        [x * 1.16, 32 - i * 1.7, 39],
                    ],
                    4.56,
                    3.31,
                    [0.28, 0, 1],
                )


def build():
    # Base and locks are computed once. Reflecting the finished mesh preserves the opposed paws.
    lion_base()
    with at([0, 0, 31], ry(0.166)):
        with at([0, 0, -31]):
            lion_head()
            mane()
    all_data = model.collect()
    model.clear()
    for side in (-1, 1):
        group = "Lion.West" if side < 0 else "Lion.East"
        with at([293 * side, 130.65, 218.2], s=[-side, 1, 1], group=group):
            for (_, material), (v, n, u, c, f) in all_data.items():
                mesh(material, v, f, n, u, c)
