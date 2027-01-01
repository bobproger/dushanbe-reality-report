from robe import *
from regalia import stud

G = "GoldLeaf"
D = "Honey"
L = "Gold"


def star(r=9.2):
    n = np.arange(10)
    a = n * pi / 5
    rr = np.where(n % 2 == 1, 0.421 * r, r)
    p = xyz(-rr * sin(a), rr * cos(a), 0.0)
    extrude(G, p[:, :2], -1.26, 1.26, end=False)
    for s in [-1, 1]:
        for i in range(10):
            v = [p[i - 1] + [0, 0, 1.26 * s], p[i] + [0, 0, 1.26 * s], [0, 0, s * 5.64]]
            polygon(G if i % 2 == 0 else L, v if s == 1 else v[::-1], c=1 if i % 2 == 0 else 0.89)


def arc(mat, ri, ro, back, front, sm=1):
    t = np.linspace(0, pi, 47)[:, None]

    def strip(r, z, R, Z):
        a = np.array([[r, R]])
        b = np.array([[z, Z]])
        surface(mat, xyz(a * cos(t), a * sin(t), b), c=sm)

    strip(ri, front, ro, front)
    strip(ro, front, ro, back)
    strip(ro, back, ri, back)
    strip(ri, back, ri, front)


def sceptre():
    with at(point(-158, 75.2, 149.7), rz(0.078)):
        lathe(
            G,
            [
                (-184, 7),
                (-176, 8.3),
                (-166, 7.8),
                (-156, 7.3),
                (-34, 8),
                (-15, 9.34),
                (-10, 10),
                (1, 9.36),
            ],
            k=24,
        )
        ball(G, [0, -183, 0], [9.34, 8.25, 9.37], 20, 12)
        for h in [-174, -169, -17, -14]:
            torus(L, [0, h, 0], 8.45, 0.89, 24, 5)
        arc(D, 2.0, 49, -3.5, 3.5, 0.84)
        arc(G, 39, 48.9, -6.4, 6.4)
        box(G, [0, 0.74, 0], [80.4, 3.4, 12.75], 0.73)
        t = np.linspace(0, pi, 44)
        for s in [-1, 1]:
            with at(s=(1, 1, s)):
                for r, b, z in [(48.7, 1.54, 6.48), (40.1, 1.27, 6.71), (38, 0.93, 5.51)]:
                    tube(G, xyz(r * cos(t), r * sin(t), z), b, 6, cap=False)
                for i, a in enumerate(np.linspace(0.063, pi - 0.063, 21)):
                    with at(r=rz(a - pi / 2)):
                        # alternately fluted and convex rays
                        tube(
                            G,
                            [(0, 9.2, 5, 1.87), (0, 21, 5.14, 1.5), (0, 36.8, 5.8, 1.17)],
                            k=7,
                            cap=False,
                        )
                        if i % 2 == 0:
                            ball(L, [0, 44.36, 6.38], [2.24, 1.41, 1.42], 8, 4)
                for x, r in [(-40, 9.87), (40, 9.87), (0, 16.6)]:
                    stud(G, L, [x, 0, 3.98], r, 1)
                    torus(G, [x, 0, 4.12 + 0.46 * r], r * 0.81, r * 0.112, 23, 6, rot=rx(pi / 2))
                    ball(G, [x, 0, 4.12 + 0.72 * r], [r * 0.435, r * 0.435, r * 0.355], 13, 8)
        for j, theta in enumerate(np.linspace(-1.22, 1.22, 7)):
            with at(r=rz(theta)):
                cylinder(L, 0, 0, 47, 58.1, 1.54, 9)
                with at((0, 58.8, 0), rz(-theta)):
                    star()
