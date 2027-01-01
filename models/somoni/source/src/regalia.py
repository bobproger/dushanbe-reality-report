"""Separate chased metal pieces for the ceremonial headdress and the crown above the arch."""

from geometry import *


def stud(mat, rim, pos, r, detail=1):
    if detail:
        lathe(
            rim,
            [(0, r * 1.12), (r * 0.16, r * 1.13), (r * 0.3, r * 0.97), (r * 0.32, r * 0.9)],
            pos,
            16,
            rot=rx(pi / 2),
        )
    ball(
        mat,
        np.array(pos) + [0, 0, 0.19 * r],
        [r, r, 0.67 * r],
        12 if detail else 7,
        6 if detail else 4,
        c=0.97,
    )


def merlon(body, edge, orn, scale=1, embossed=True):
    # Domed steps curved along the crown band. All dimensions in units of 1/50 of its radius.
    def radius(h):
        return 51.1 + (h - 34) * 0.085

    def curve(ang, h, d=0):
        r = radius(h) + d
        return xyz(r * sin(ang), h, r * cos(ang))

    def field(h0, h1, half, base):
        tw = np.linspace(-half, half, 17)[None, :]
        heights = np.array([[h0], [h1]])
        for d in (0, -3.4):
            p = curve(tw, heights, d)
            surface(body, p, flip=d < 0, c=1 if d == 0 else 0.8)
        for s in [-1, 1]:
            a = s * half
            quad(edge, curve(a, h0), curve(a, h0, -3.4), curve(a, h1, -3.4), curve(a, h1), flip=s < 0)
        p = curve(tw, h1, np.array([[0], [-3.4]]))
        surface(edge, p)

    h0 = 35
    h1 = 55 * scale + 35 * (1 - scale)
    h2 = 67 * scale + 35 * (1 - scale)
    h3 = 85 * scale + 35 * (1 - scale)
    field(h0, h1, 0.605, True)
    field(h1, h2, 0.388, False)
    field(h2, h3, 0.195, False)
    for s in [-1, 1]:
        coords = [
            (0.59, h0 + 1),
            (0.59, h1 - 0.5),
            (0.375, h1 - 0.5),
            (0.375, h2 - 0.5),
            (0.18, h2 - 0.5),
            (0.18, h3 - 0.4),
            (0, h3 - 0.4),
        ]
        w = []
        for (a, h), (b, H) in zip(coords, coords[1:]):
            seq = np.linspace(a, b, 4) if a != b else [a]
            w.extend([curve(z * s, h, 0.25) for z in seq[:-1]])
            w.append(curve(b * s, H, 0.25))
        w.insert(0, curve(s * 0.59, h0, 0.25))
        tube(edge, w, 0.83, 6, cap=False)
        for a, h in [
            (0.485, h1 - 4.7),
            (0.283, h2 - 4.8),
            (0.292, h1 - 4.6),
            (0.104, h3 - 4),
            (0.107, h2 - 3.1),
        ]:
            if h < h0 + 3:
                continue
            with at(curve(s * a, h, 0.18), ry(s * a)):
                stud(edge, orn, [0, 0, 0], 1.86 * min(1, scale + 0.2), 0)
    if embossed:
        H = h0 + 14 * scale
        with at(curve(0, H, 0.1), s=[1, scale, 0.78]):
            stud(orn, edge, [0, 0, 0], 8.6)
            torus(body, [0, 0, 3.3], 7.25, 0.87, 22, 6, rot=rx(pi / 2))
            stud(body, orn, [0, 0, 5.9], 4.7)
            for a in np.arange(12) * pi / 6:
                ball(edge, [6 * sin(a), 6 * cos(a), 5.2], [0.75, 0.86, 0.91], 6, 4)
        stud(orn, edge, curve(0, h0 + 35.6 * scale, 0.06), 3.48 * scale)


def crown(large=True):
    body, edge, orn, metal = (
        ("GoldLeaf", "Gold", "Honey", "Oxide") if large else ("Bronze", "Relief", "Patina", "Bronze")
    )
    n = 72 if large else 54
    if large:
        lathe(
            metal,
            [(-3.2, 17), (1, 21), (3.2, 30), (6.3, 43), (9, 50), (13.2, 51.45), (16, 51.9)],
            k=n,
            sharp=True,
        )
        for h, r in [(6, 42), (9, 49.33), (13.1, 51.1)]:
            torus(metal, [0, h, 0], r, 0.78, n, 5)
    else:
        lathe(metal, [(-4, 46), (0, 48.5), (5, 49.5), (12, 50)], k=n)
    lathe(
        body,
        [
            (12, 51.4),
            (15, 51.9),
            (30.8, 52.75),
            (35.8, 53.2),
            (36.7, 52.3),
            (36.7, 47.7),
            (34, 47.7),
            (21, 47),
            (13, 47),
        ],
        k=n,
        sharp=True,
    )
    for h, r, b, m in [
        (12, 51.3, 1.46, edge),
        (15.1, 52, 1, orn),
        (17, 52, 1.08, edge),
        (30.7, 52.6, 1.04, edge),
        (33, 53, 1.45, orn),
        (35.6, 53, 1.28, edge),
    ]:
        torus(m, [0, h, 0], r, b, n, 6)
    for i in range(4):
        with at(r=ry(i * pi * 0.5)):
            merlon(body, edge, orn, 1 if i % 2 == 0 else 0.51)
    for i in range(24):
        a = i * pi / 12
        with at(r=ry(a)):
            if i % 2 == 0:
                stud(orn, edge, [0, 24, 52.47], 3.55 if large else 3.12, 1)
            else:
                for s in [-1, 1]:
                    ball(edge, [1.36 * s, 23.65, 52.96], [1.03, 3.4, 1.08], 7, 4, rot=rz(-0.65 * s))
                ball(orn, [0, 25, 53.25], [1.38, 1.94, 1.78], 7, 4)
    for a in np.arange(72) * pi / 36:
        ball(edge, [53.2 * sin(a), 33.12, 53.2 * cos(a)], 0.9, 6, 4)
    if large:
        # convex dark bronze bowl is part of the base, visible from above
        lathe(metal, [(10, 46.8), (16, 47.4), (17, 44), (17.5, 40), (18, 37), (18.8, 2)], k=64)


def build():
    with at((0, 856.5, -145), s=[1.01, 1.07, 1.01], group="Arch.Crown"):
        crown()
