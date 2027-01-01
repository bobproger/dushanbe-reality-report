"""The stone voussoirs, ribs and recessed gilded soffit of the memorial arch."""

from geometry import *

C = 666.5
Z = -145.0
PIER = 194.0
gold = "Gold"
deep = "Honey"
rose = "Rose"
white = "Ivory"
dark = "Grout"
rng = np.random.default_rng(1206)


def ribbon(material, r1, z1, r2, z2, c=1, n=96, full=True):
    # continuous bands running up both piers and around the arch
    a = np.linspace(0, pi, n + 1)
    r = np.array([[r1, r2]])
    z = np.array([[z1, z2]])
    a = (np.r_[0, a, pi] if full else a)[:, None]
    y = np.full_like(a, C)
    if full:
        y[[0, -1]] = PIER
    p = xyz(r * cos(a), y + r * sin(a), z)
    s = np.array([[0, np.hypot(z2 - z1, r2 - r1)]])
    t = C - PIER + 0.5 * (r1 + r2) * a
    if full:
        t[0] = 0
        t[-1] += C - PIER
    surface(material, p, uv=np.stack(np.broadcast_arrays(s, -t), -1), c=c)


def band(material, r0, r1, a0, a1, z, c=1, k=3):
    a = np.linspace(a0, a1, k + 1)[:, None]
    r = np.array([[r0, r1]])
    p = xyz(r * cos(a), C + r * sin(a), z)
    surface(material, p, uv=np.stack(np.broadcast_arrays(r, -a * (r0 + r1) * 0.5), -1), c=c)


def border():
    # cross section from the inside to the outside of the opening. z recedes away from the plaza
    profile = [
        (111, 0),
        (111, 66, deep, 0.54),
        (111, 73, rose, 0.67),
        (113, 77, rose, 0.92),
        (114, 77, rose, 0.98),
        (114, 72, dark, 0.78),
        (117, 72, rose, 0.87),
        (117, 76, rose, 0.9),
        (120.6, 80, rose),
        (123.1, 80, rose, 0.92),
        (123.1, 76, dark, 0.83),
        (124.5, 76, rose, 0.93),
        (125, 80, rose, 0.84),
        (128, 83.5, rose),
        (130, 83.5, rose, 0.94),
        (130, 81, dark, 0.9),
        (131.2, 81, rose, 0.96),
        (131.2, 84.4, rose, 0.82),
        (136, 84.4, rose),
        (137, 83.3, white),
        (137, 76, rose, 0.87),
        (138, 75, rose, 0.9),
        (169.4, 75, "Ashlar", 0.78),
        (170.8, 76, rose),
        (170.8, 81.8, rose, 0.87),
        (172, 83.2, white),
        (176.6, 83.2, rose),
        (176.6, 80, dark),
        (178, 80, rose),
        (178.5, 82.8, rose),
        (181.5, 85.1, rose),
        (183, 85.1, rose),
        (184, 84.1, white),
        (184, 80.3, dark),
        (185.7, 80.3, rose),
        (185.7, 83, rose),
        (188.5, 83, rose),
        (190, 81.4, white),
        (190, 76, rose),
        (192.4, 76, rose),
        (193.8, 74.7, "Ashlar"),
        (193.8, 64, "Ashlar"),
        (192.5, 63, "Grout"),
        (192.5, 61, "Rose"),
        (193.6, 60, "Ashlar"),
        (193.6, 55, rose),
        (191.6, 54, rose),
        (191.6, 0, "Ashlar", 0.83),
    ]
    for a, b in zip(profile, profile[1:]):
        ribbon(b[2], *a[:2], *b[:2], b[3] if len(b) > 3 else 1.0)
    # Continuity behind the fine relief when the model is reduced for distance.
    ribbon("Rose", 112, 69, 191, 69, 0.87, n=64)
    # Individually coursed blocks on the face and outside of the piers
    for side in [-1, 1]:
        with at(s=[side, 1, 1]):
            for i in range(21):
                h = (C - PIER) / 21.0
                box(
                    white,
                    [153.7, PIER + h * (i + 0.5), 75.16],
                    [31.2, h - 0.22, 0.72],
                    0.15,
                    c=rng.uniform(0.935, 1),
                )
                for k in range(2):
                    box(
                        white,
                        [191.78, PIER + h * (i + 0.5), 13.45 + 26.8 * k],
                        [0.68, h - 0.22, 26.55],
                        0.13,
                        c=rng.uniform(0.86, 0.95),
                    )
                for x, z, w in [(134, 84.42, 4.8), (174.5, 83.23, 4.45)]:
                    if i % 2 == 0 and i:
                        box("Grout", [x, PIER + h * i, z], [w, 0.22, 0.1], c=0.9)
    for i in range(29):
        a = pi / 29
        band(
            white,
            138.06,
            169.34,
            i * a + 0.0007,
            (i + 1) * a - 0.0007,
            75.42,
            c=rng.uniform(0.92, 1),
            k=5,
        )
        # fine radial joints
        if i:
            for x, y, z in [(131.3, 135.9, 84.44), (171.8, 176.4, 83.24), (181.6, 182.96, 85.14)]:
                band(dark, x, y, i * a - 0.0006, i * a + 0.0006, z, c=0.8, k=1)
        ax = np.linspace(a * i + 0.0007, a * (i + 1) - 0.0007, 5)[:, None]
        for j in range(2):
            zs = np.array([[j * 26.7 + 0.14, (j + 1) * 26.7 - 0.14]])
            p = xyz(192.02 * cos(ax), C + 192.02 * sin(ax), zs)
            surface(white, p, flip=True, c=rng.uniform(0.86, 0.94))
    # Gold paired shafts, dark collar rings at the springing and stepped silver footings
    for s in (-1, 1):
        with at(s=[s, 1, 1]):
            for x in [115.2, 121.6, 184.8, 191.2]:
                z = 82.65
                long = [(197, 3.44), (204, 3.16), (644, 2.74), (653, 2.86)]
                lathe(gold, long, (x, 0, z), 16)
                lathe(
                    "Ashlar",
                    [
                        (192.7, 3.95),
                        (195.6, 3.95),
                        (196.2, 3.3),
                        (198.1, 3.32),
                        (198.5, 3.93),
                        (200, 3.93),
                        (200.4, 3.4),
                        (205, 3.4),
                        (206, 3.07),
                        (207.6, 3.05),
                    ],
                    (x, 0, z),
                    14,
                    sharp=True,
                )
                lathe(
                    "Oxide",
                    [
                        (650, 2.84),
                        (651, 3.28),
                        (652, 3.28),
                        (653, 2.9),
                        (657.5, 2.9),
                        (659, 3.45),
                        (660, 3.56),
                        (662.2, 3.5),
                        (663.6, 2.7),
                        (666.57, 2.6),
                    ],
                    (x, 0, z),
                    14,
                )
                for h in (201, 204, 654.5, 658.5, 661.5):
                    cylinder("Honey" if h > 208 else "Oxide", x, z, h, h + 0.73, 3.52, 14)
                ball("Ashlar", [x, 663, z + 2.5], [1.84, 2.1, 1], 8)
            box(gold, [153.6, 195.5, 76], [32.7, 3.4, 3.5], 0.25)
            for x in [138.3, 169.2]:
                cylinder("Rose", x, 76.2, 195, 662, 0.68, 8)


def muqarnas():
    # Six concentric rows of staggered coffers. Front lips, darker deep returns and inner ceiling.
    for i in range(6):
        r = 57 + i * 9
        R = r + 9.04
        z = 10.6 + 11.6 * i
        cnt = [21, 24, 27, 30, 33, 36][i]
        d = pi / cnt
        if i > 0:
            ribbon(deep, r, 0, r, z + 1, 0.59, full=False)
        ribbon(deep, r, z + 1, R, z + 1, 0.4, full=False)
        # central coffers continue through the thickness behind the stepped lips
        for j in range(cnt):
            a0 = j * d + 0.0016
            a1 = (j + 1) * d - 0.0016
            aa = (a0 + a1) / 2
            variation = rng.uniform(0.9, 1.0)

            def p(x, t, u):
                return v3(x * cos(t), C + x * sin(t), u)

            rise = 10.2 if j % 2 == (i % 2) else 5.3
            edge = z + rise
            outer = z + rise + 1
            # The inner edge is a three-part soffit with a short dependent tooth
            A = p(r + 0.32, a0, edge)
            B = p(r + 0.32, a1, edge)
            D = p(R - 0.14, a0, outer)
            E = p(R - 0.14, a1, outer)
            q = p(r - 0.78, aa, edge + 1.15)
            v = p(R - 0.14, aa, outer + 1.15)
            start = p(r + 0.32, a0, z - 0.16)
            end = p(r + 0.32, a1, z - 0.16)
            # winding in (r,theta,z) convention
            # Dark top rebate, bright lower lip. The two folds meet on a projecting central ridge.
            tone = 0.97 if j % 2 == i % 2 else 0.81
            lit = variation * tone
            quad(gold, A, D, v, q, lit * np.array([1.0, 0.3, 0.46, 1.0])[:, None])
            quad(gold, q, v, E, B, lit * np.array([0.95, 0.42, 0.24, 0.84])[:, None])
            for t1, t2 in [(A, q), (q, B)]:
                quad(
                    "Honey",
                    t1,
                    t1 + v3(cos(aa) * 0.7, sin(aa) * 0.7, 0.17),
                    t2 + v3(cos(aa) * 0.7, sin(aa) * 0.7, 0.17),
                    t2,
                    0.81,
                )
            quad(deep, start, p(R, a0, z - 0.16), D, A, 0.72, flip=True)
            quad(deep, end, p(R, a1, z - 0.16), E, B, 0.77)
            mid = p(r + 0.59, aa, z - 0.16)
            quad("Honey", start, A, q, mid, c=0.49)
            quad("Honey", mid, q, B, end, c=0.51)
            quad("Honey", p(R, a0, z - 0.16), p(R, a1, z - 0.16), E, D, c=0.94)
            if j % 2 == i % 2:
                poly = [
                    A,
                    p(r + 0.26, a0 + 0.07 * d, edge + 0.32),
                    p(r - 0.9, aa, edge + 1.31),
                    p(r + 0.26, a1 - 0.07 * d, edge + 0.32),
                    B,
                ]
                tube(gold, poly, 0.31, 5, c=0.9, cap=False)
    # Soffit return as a thin framing arch
    ribbon(gold, 55.6, 0, 55.6, 14, 0.93, full=False)
    ribbon(gold, 55.6, 14, 58.4, 14.4, full=False)
    ribbon("Honey", 58.4, 14.4, 59.1, 13, 0.8, full=False)


def fins():
    # Flight of descending gilded blades beneath each springing
    for side in [-1, 1]:
        with at(s=[side, 1, 1]):
            block(gold, 55.6, 59, 650, C + 0.01, -0.01, 14, 0.12)
            for i in range(6):
                x = 57.25 + 9 * i
                lo = [456, 406, 356, 306, 260, 211][i]
                z = 10.6 + 11.6 * i
                # setback side walls and reveals
                block("Honey", x, x + 9.18, lo, C + 0.2, -0.04, z + 0.82, 0.04, 0.77)
                segs = np.linspace(lo, C, 1 + round((C - lo) / 28))
                for j, (l, h) in enumerate(zip(segs, segs[1:])):
                    f = rng.uniform(0.87, 1.0)
                    box(
                        gold,
                        [x + 0.08, (h + l) / 2, z * 0.5],
                        [0.56, h - l - 0.28, z - 0.22],
                        0.12,
                        c=f * 0.84,
                    )
                    box(gold, [x + 4.58, (h + l) / 2, z + 1.2], [8.68, h - l - 0.2, 0.96], 0.18, c=f)
                box("Honey", [x + 8.87, (lo + C) / 2, z + 1.85], [0.72, C - lo, 1.26], 0.16, c=0.66)
                for h in (
                    [lo, lo + 12, lo + 25, lo + 38, lo + 52, lo + 67, lo + 85]
                    if i > 0
                    else [lo, lo + 13, lo + 26]
                ):
                    if h > 494:
                        continue
                    block("Honey", x + 0.35, x + 8.84, h + 0.13, h + 10.2, z + 0.97, z + 3.5, 0.25, 0.62)
                    block(gold, x + 0.59, x + 8.76, h + 0.74, h + 11.53, z + 3.16, z + 7.26, 0.26, 0.91)
                    box(deep, [x + 4.65, h + 0.91, z + 4.7], [8.57, 1.23, 5.8], 0.15, c=0.5)
                # the two wide, rhythmically staggered belts
                for h in [499 + i * 1.28, 622 + i * 1.85]:
                    a = h + (1.4 if i % 2 == 0 else 0)
                    block("Honey", x + 0.08, x + 8.96, a - 2, a + 17, z + 1.28, z + 9.9, 0.28, 0.67)
                    block(gold, x + 0.13, x + 8.89, a, a + 21.3, z + 7.9, z + 11.42, 0.4, c=0.94)
                    for j in range(3):
                        block(
                            deep if j == 0 else gold,
                            x + 0.95 + 0.41 * j,
                            x + 8.4 - j * 0.29,
                            a - 2.5 - j * 2.1,
                            a - 0.12 - j * 2.15,
                            z + 2,
                            z + 8.8 - j * 2,
                            0.14,
                            0.66,
                        )
                box(gold, [x + 4.51, (C + lo) / 2, z + 2.01], [0.38, C - lo - 0.9, 0.42], c=0.77)


def build():
    with at((0, 0, Z)):
        for f in [1, -1]:
            with at(s=(1, 1, f), group="Arch.Stone"):
                border()
            with at(s=(1, 1, f), group="Arch.Soffit"):
                muqarnas()
                fins()
