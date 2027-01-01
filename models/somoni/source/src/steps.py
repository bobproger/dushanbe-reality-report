"""Chamfered granite terraces, split stairs, podium, and the lateral porticoes."""

from geometry import *

red = "Porphyry"
stone = "Rose"
ivory = "Ivory"
joints = "Grout"
grey = "Basalt"


def paved(mat, x, z, w, d, y0, y1, k, pitch, c=1):
    """Regular top mesh for the baked ground contact, undivided side walls."""
    outline = rect_chamfer(x, z, w, d, k)
    extrude(mat, outline, y0, y1, c, axis="y", end=False)
    polygon(mat, xyz(outline[:, 0], y0, outline[:, 1]), [0, -1, 0], c)
    t = np.linspace(-1, 1, round(w / pitch) + 1)[None, :]
    a = np.unique(np.r_[np.linspace(-d / 2, d / 2, round(d / pitch) + 1), k - d / 2, d / 2 - k])[:, None]
    r = w / 2 - np.maximum(abs(a) - (d / 2 - k), 0)
    pos = xyz(x + t * r, y1, z + a)
    surface(mat, pos, uv=pos[..., [0, 2]], c=c, flip=True)


def steps(base, z, x, w, n, h, tread):
    for j in range(n):
        y = base + j * h
        a = z - j * tread
        box(
            red,
            [x, y + h * 0.49, a - tread * 0.535],
            [w, h * 1.035, tread * 1.07],
            0.28,
            c=0.94 + 0.03 * (j % 3),
        )
        block(
            red, x - w / 2, x + w / 2, base - 0.35, y + 0.12, a - tread, a - 0.32, 0.08, 0.81
        ) if j else None
        box("Rose", [x, y + h - 0.17, a - 0.1], [w, 0.59, 0.69], 0.12, c=0.91)


def cornice(w, d, x, y, z, levels):
    for h, lip, mat in levels:
        box(mat, [x, y + h / 2, z], [w + 2 * lip, h, d + 2 * lip], min(0.44, h * 0.25))
        y += h


def front_frame(cx, zc, w, h, depth, y, face=1, mat=red):
    # Stepped stone surround with a recessed panel
    for i in range(3):
        fz = zc - 5.3 * i
        dy = y + h - i * 6.9
        ww = w - 13.8 * i
        for s in [-1, 1]:
            box(
                mat,
                [s * (ww / 2 - 3.3) + cx, (y + dy) / 2, fz],
                [6.6, dy - y, depth],
                0.48,
                c=0.94 - 0.045 * i,
            )
        box(mat, [cx, dy - 3.3, fz], [ww - 12, 6.6, depth], 0.48, c=0.94 - 0.045 * i)
    block(red, cx - w / 2 + 18, cx + w / 2 - 18, y - 0.2, y + h - 18, zc - 14, zc - 9, 0.2, c=0.84)


def masonry_face(x0, x1, y0, y1, z, nx, ny, c=1):
    for i in range(nx):
        for j in range(ny):
            w = (x1 - x0) / nx
            h = (y1 - y0) / ny
            box(
                red,
                [x0 + w * (i + 0.5), y0 + h * (j + 0.5), z],
                [w - 0.27, h - 0.26, 0.85],
                0.1,
                c=c * (0.965 + 0.035 * sin(i * 20 + j * 71)),
            )


def pedestal():
    z0, z1 = 63, 218
    # Front of the monument has a central niche and a kneeling block
    block(red, -94, 94, 88, 173, z0, z1 - 14, 0.7)
    for k in [-1, 1]:
        with at(s=[k, 1, 1]):
            block(red, 68, 94, 88, 173, z1 - 17, z1 + 0.4, 0.55, 0.95)
            masonry_face(68, 94, 88, 172, z1 + 0.42, 1, 3)
    box(red, [0, 163.2, z1 - 5.6], [140, 19.6, 12], 0.42, c=0.94)
    front_frame(0, z1 - 4, 138, 67, 8, 88)
    box(red, [0, 94.5, 231], [53, 13, 35], 0.84)
    box(stone, [0, 101, 231.2], [51, 0.68, 34], 0.16)
    y = 173
    cornice(188, 155, 0, y, (z0 + z1) / 2, [(2, 0.5, red), (4, 0, red), (1, 0.7, stone)])
    paved(red, 0, 135, 129, 106, 180, 188, 1.5, 6)
    box(stone, [0, 188.1, 135], [126.5, 1, 104], 0.25)
    box(grey, [0, 194.9, 135], [104, 13, 82], 0.72)
    paved("Patina", 0, 135, 100, 78, 201, 202.22, 1.3, 2.65)
    # thin vertical block joints and granite header
    masonry_face(-93.9, 93.9, 173.5, 178.95, z1 + 0.17, 4, 1, 1)
    masonry_face(-68, 68, 154.6, 172, z1 + 0.7, 3, 1)


def colonnade():
    z = -145
    x = 235
    # stone abutment and pilasters
    box(red, [233, 165.5, z], [83, 12, 130], 0.6, c=0.98)
    box(stone, [233, 172, z], [81, 2, 127], 0.36)
    box("Ivory", [200, 236, z], [18, 126, 81], 0.48)
    box("Ashlar", [203, 236, z], [14.6, 123, 86], 0.36)
    for dx in (217, 244):
        for dz in (-45, 0, 45):
            prof = [
                (173, 8.8),
                (175, 8.8),
                (175.1, 7.2),
                (177.8, 7.2),
                (178, 7.85),
                (179, 7.85),
                (180, 6.55),
                (181, 6.3),
                (184, 6.25),
                (284, 5.7),
                (284.8, 6.2),
                (286.5, 6.2),
                (287, 7.4),
                (288.5, 7.4),
                (289, 6.9),
                (294, 9.1),
                (296, 9.1),
            ]
            lathe("Ashlar", prof, [dx, 0, z + dz], 20, sharp=True)
            box(ivory, [dx, 297, z + dz], [19.3, 3.4, 19.3], 0.46)
            for h in [202, 228, 254]:
                cylinder("Rose", dx, z + dz, h, h + 0.35, 6.32 - (h - 184) * 0.0055, 20)
    cornice(
        62,
        124,
        227,
        298,
        z,
        [
            (2.6, -4, stone),
            (3, -2, "Ashlar"),
            (3, 0, ivory),
            (2, 0.8, stone),
            (1, -2, joints),
            (2.9, -1, "Ashlar"),
            (10, -1.7, ivory),
            (1.5, -0.9, "Rose"),
            (2, 0.5, "Ashlar"),
            (2, 1.2, ivory),
        ],
    )
    for f in [-1, 1]:
        with at((227, 317, z + f * 60.7), s=[1, 1, f]):
            for i in range(-2, 3):
                ball("Rose", [12 * i, 0, 0.15], [3.1, 3.1, 1.06], 8, 4, c=0.9)
                ball("Ivory", [12 * i, 0, 0.7], [2, 2, 1.1], 7, 4)
                for s in [-1, 1]:
                    box(stone, [12 * i + s * 4, 0, 0.22], [1.55, 5, 1.37], 0.17, rot=rz(s * 0.6))
    for i in range(11):
        box("Rose", [257.1, 317, z - 54 + 10.8 * i], [1.4, 6, 6], 0.27, rot=rx(0.785))
    for dz in (-45, 0, 45):
        box("Rose", [203, 235, z + dz], [8, 120, 7], 0.48)


def portal_base():
    # paired pedestals
    box(red, [153, 171, -145], [93, 21.6, 183], 0.8, c=0.99)
    box(stone, [153, 182, -145], [94.5, 1.45, 183.7], 0.4)
    box("Rose", [153, 187.6, -145], [82, 10.4, 168], 0.56)
    box("Ashlar", [153, 193.25, -145], [81, 1.7, 166], 0.39)
    for z in [-237, -53]:
        masonry_face(107, 199, 160.2, 181.7, z, 2, 1)
    for z in [-230, -67]:
        box("Rose", [152, 192, z], [85, 4.8, 17], 0.55)


def build():
    with at(group="Plaza.Stairs", s=[1.0226, 1, 1]):
        # Three flights separated by broad landings. The back also has steps.
        levels = [
            (0, 11, 564, 514, 132),
            (11, 22, 553, 502, 127),
            (22, 34, 540, 489, 125),
            (34, 44, 526, 476, 121),
            (44, 54, 515, 463, 118),
            (54, 64, 474, 417, 109),
            (64, 72, 392, 374, 93),
            (72, 80, 377, 363, 87),
            (80, 87, 361, 352, 80),
        ]
        for i, (y, top, w, front, k) in enumerate(levels):
            back = -445 + i * 11
            z = (back + front) / 2
            d = front - back
            slab(red, 0, z, w * 2, d, y - 0.29 if i else 0, top - 0.63, k, c=0.945 + 0.023 * (i % 3))
            slab("Rose", 0, z, w * 2 + 0.44, d + 0.55, top - 0.91, top - 0.35, k, c=0.94)
            if i in [4, 5, 8]:
                paved(red, 0, z, w * 2 + 0.36, d + 0.37, top - 0.39, top, k, 14, c=1)
            else:
                slab(red, 0, z, w * 2 + 0.36, d + 0.37, top - 0.39, top, k, c=1)
            for x in np.arange(-w + k + 24, w - k, 46):
                box("Grout", [x, (top + y) / 2, back], [0.23, top - y - 0.62, 0.19], c=0.93)
            # front vertical seams
            for x in np.arange(-w + k + 39, w - k - 0.05, 39):
                box("Grout", [x, (top + y) / 2, front], [0.22, top - y - 0.61, 0.19], c=0.89)
        # terrace under feet
        paved(red, 0, 157, 472, 281, 86, 89, 28, 8)
    with at(group="Plaza.Terraces"):
        # cut-out middle of the southern face for the stairways
        for i, (y, h, w, front, bk, k) in enumerate(
            [(54, 35, 475, 174, -382, 132), (89, 33, 437, 130, -349, 114), (122, 38, 392, 89, -318, 95)]
        ):
            slab(red, 0, (front + bk) / 2, w * 2, front - bk, y - 0.3, y + h - 0.75, k, c=0.94)
            paved(
                red,
                0,
                (front + bk) / 2,
                w * 2 + 0.72,
                front - bk + 0.72,
                y + h - 0.75,
                y + h,
                k,
                13 if i < 2 else 9,
            )
            for x in np.arange(-w + k + 22, w - k - 0.05, 34.7):
                for t in [front, bk]:
                    box("Grout", [x, y + h / 2, t], [0.26, h - 0.52, 0.24], c=0.87)
            for j in range(1, 3):
                slab(
                    "Rose",
                    0,
                    (front + bk) / 2,
                    w * 2 + 0.14,
                    front - bk + 0.14,
                    y + h * j / 3,
                    y + h * j / 3 + 0.28,
                    k,
                    0.82,
                )
            for s in [-1, 1]:
                with at(s=[s, 1, 1]):
                    if i:
                        a = 199 if i == 2 else 221
                        block(red, a, a + 36, y - 0.2, y + h, front - 0.8, front + 33, 0.29, c=0.91)
                        box(red, [a + 18, y + h, front + 15], [36.6, 1.1, 34.7], 0.15)
                    for z in [-250, -142, -34]:
                        box(red, [w + 5, y + h * 0.34, z], [10.5, h * 0.68, 34], 0.5, c=0.9)
        # U-shaped parapet around the platform
        for s in [-1, 1]:
            with at(s=[s, 1, 1]):
                for z in [-218, -176, -134, -92, -50, -8]:
                    box("Grout", [392.25, 139, z], [1, 10, 7], 0.15, 0.43)
                for x in np.arange(283, 331, 6.7):
                    z = 89 - max(0, x - 297)
                    box(
                        "Grout",
                        [x, 132, z + 0.5],
                        [4.2, 6.45, 1.8],
                        0.2,
                        c=0.38,
                        rot=ry(pi / 4 if x > 297 else 0),
                    )
                steps(89, 201, 142.5, 98, 14, 71 / 14, 8.1)
                for a, b, u, v in [(192, 226, 89, 134), (212, 246, 130, 171)]:
                    h = 160 if a == 192 else 123
                    block(red, a, b, 86, h, u - 0.4, v, 0.42)
                    box(red, [(a + b) / 2, h, (u + v) / 2], [b - a + 0.9, 1, v - u + 1], 0.22)
                    masonry_face(a, b, 89, h, v, 1, 3 if h == 160 else 2)
                # lions' plinths extend towards the viewer
                with at((6.5, 0, 0)):
                    block(red, 240, 333, 64, 121, 134, 304, 0.56)
                    block(red, 240, 333, 119, 121.6, 133, 305, 0.33, c=1)
                    masonry_face(240.6, 332.5, 87.2, 119, 304.22, 2, 1)
                    slab("Basalt", 286.5, 222, 79, 152, 121.58, 129, 3)
                    paved("Patina", 286.5, 222, 74, 147, 128.9, 131, 3, 3)
                    block(red, 333, 375, 64, 89, 161, 255, 0.55)
                # rear side returns
                block(red, 247, 267, 89, 123, -353, -311, 0.43)
                paved(red, 155, -125, 250, 243, 160, 164, 13, 6)
                portal_base()
        # Dressed rear wall of the central terrace
        block(red, -248, 248, 86.95, 170.5, -370, -265, 0.36)
        for k in range(4):
            for j in range(16):
                x = (j - 7.5) * 31
                box(
                    red,
                    [x, 97.5 + 20.85 * k, -370.18],
                    [30.75, 20.58, 0.94],
                    0.1,
                    c=0.966 + 0.031 * cos(k * 4.61 + j * 7),
                )
        box("Rose", [0, 170.66, -318], [496, 1.16, 104], 0.21, c=0.78)
        block(red, -121, 121, 159.1, 165, -79, 45, 0.38)
    with at(group="Plaza.Podium"):
        pedestal()
    with at(group="Plaza.Porticoes"):
        for s in [-1, 1]:
            with at(s=[1.052 * s, 1, 1]):
                colonnade()
    with at(group="Plaza.Shrine"):
        # Low golden canopy visible from the plaza above, below the statue sight line.
        for i in range(-1, 2):
            x = i * 51
            box("Honey", [x, 169.6, -158], [50.4, 18.6, 90], 0.52, c=0.79)
            box("Gold", [x, 179, -158], [51, 1.1, 92], 0.2)
            for z in (-202.8, -113):
                for k in [-1, 1]:
                    box("Oxide", [x + 23.8 * k, 169, z], [1.27, 17, 1.1], c=0.82)
                box("Honey", [x, 176, z], [49, 1.4, 1.18], c=0.52)
        box("Gold", [0, 180.7, -158], [52, 2.7, 92], 0.4)
