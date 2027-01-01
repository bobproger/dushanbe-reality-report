from robe import *


def cloak():
    # Parallel folds issue from a single shoulder, spreading into a windblown train.
    # Each station gives (x, portrait y, depth) along the two hems, the centre and the gathers.
    stations = np.array(
        [
            [
                [-122, 414, 19],
                [-103, 401, -39],
                [-56, 389, -56],
                [-16, 398, -58],
                [33, 401, -57],
                [65, 407, -38],
                [90, 423, 18],
            ],
            [
                [-139, 445, -6],
                [-119, 433, -63],
                [-71, 431, -87],
                [-19, 437, -82],
                [26, 443, -83],
                [68, 450, -71],
                [104, 453, -40],
            ],
            [
                [-141, 512, -33],
                [-135, 505, -78],
                [-107, 503, -105],
                [-56, 507, -107],
                [-6, 515, -110],
                [54, 520, -97],
                [95, 517, -68],
            ],
            [
                [-148, 597, -26],
                [-148, 586, -71],
                [-137, 577, -117],
                [-95, 581, -135],
                [-46, 597, -129],
                [22, 604, -115],
                [68, 613, -75],
            ],
            [
                [-183, 675, -15],
                [-179, 679, -80],
                [-163, 677, -115],
                [-119, 694, -147],
                [-77, 711, -137],
                [-36, 727, -129],
                [37, 742, -97],
            ],
            [
                [-220, 775, 2],
                [-219, 779, -71],
                [-194, 791, -132],
                [-157, 813, -162],
                [-127, 841, -169],
                [-81, 857, -147],
                [-21, 875, -105],
            ],
            [
                [-267, 867, 19],
                [-246, 902, -61],
                [-213, 944, -114],
                [-159, 970, -154],
                [-114, 986, -163],
                [-78, 978, -166],
                [-32, 949, -109],
            ],
        ],
        float,
    )
    # Smooth interpolation of the warp and weft, independently of the tunic.
    u = np.linspace(0, 1, 101)[None, :]
    v = np.linspace(0, 1, 67)[:, None]
    A = CubicSpline(np.linspace(0, 1, len(stations)), stations, bc_type="natural")(v[:, 0])
    x, h, z = np.moveaxis(CubicSpline(np.linspace(0, 1, 7), A, axis=1, bc_type="natural")(u[0]), -1, 0)
    uw = (
        u + 0.035 * sin(10 * v + 5 * u) + 0.042 * sin(2 * pi * u + v * 4) + 0.036 * v + 0.05 * sin(v * pi)
    )
    blend = smooth(v * 2.4)
    # High ridges at the edge, tighter compression folds close to the shoulder
    r = (0.5 + 0.6 * v) * (
        (9.5 + 3.1 * blend) * sin(uw * pi * 9 + v * 1.3)
        + 4.1 * cos(uw * pi * 17 + 2 * v)
        + 2.2 * sin(uw * pi * 27 - 1.4 * v)
    )
    r += sin(12 * u + 2 * v) * (3 + blend * 7)
    r += 3.2 * cos(uw * 31 + v * 20)
    x -= r * cos(u * pi * 0.78)
    z -= r * sin(u * pi * 0.89) + gauss(v, 0.37, 0.25) * 8
    h += r * (0.4 + u * 0.48) + 0.93 * sin(u * 36 + v * 8)
    z += (v**3) * 17 * cos(pi * u * 7)
    x += 0.9 * sin(v * 19 + u * 31)
    # secondary diagonal flutes running from the clasp towards the trailing corner
    d = u + 0.87 * v + 0.041 * sin(6 * v + u * 3)
    amp = (0.36 + 0.64 * smooth(u * 3)) * (1 - 0.47 * v)
    for q, f in [(0.95, 10), (1.105, 14), (1.275, 18), (1.425, 16), (1.605, 12)]:
        fold = f * amp * (gauss(d, q, 0.041) - 0.7 * gauss(d, q + 0.055, 0.03))
        z -= fold
        x -= fold * 0.3
        h += fold * 0.35
    pp = point(x, h, z)
    normal = unit(np.cross(np.gradient(pp, axis=1), np.gradient(pp, axis=0)))
    uv = np.stack(np.broadcast_arrays(367 * u, 560 * v), -1)
    # outside points towards back of the figure
    outside = pp + normal * 1.73
    inside = pp - normal * 1.73
    surface(B, outside, normal, uv, c=0.92)
    surface(B, inside, -normal, uv, c=0.84, flip=True)
    for o, i, back in [
        (outside[:, -1], inside[:, -1], True),
        (outside[:, 0], inside[:, 0], False),
        (outside[-1], inside[-1], False),
        (outside[0], inside[0], True),
    ]:
        surface(R, np.stack([i, o]), flip=back, c=0.87)
        tube(B, (i + o) * 0.5, 2.22, 6, cap=False)
    tube(R, outside[-2], 1.16, 5, c=0.92, cap=False)
    # Two rolled tails of the cloak fasten to the central brooch
    for pts in [
        [
            [-119, 437, -3, 12],
            [-115, 408, 20, 12],
            [-92, 402, 36, 13],
            [-59, 411, 52, 11],
            [-26, 435, 65, 8],
            [7, 465, 76, 6],
            [20, 476, 85, 4],
        ],
        [
            [-112, 432, 3, 8],
            [-114, 414, 25, 11],
            [-82, 419, 49, 7],
            [-55, 428, 62, 7.5],
            [-12, 450, 72, 6],
            [20, 475, 84, 3.8],
        ],
        [[-98, 411, 24, 4], [-69, 420, 45, 8.3], [-38, 440, 63, 8], [-2, 454, 74, 4], [21, 475, 84, 2]],
        [
            [105, 459, -20, 8],
            [102, 438, 19, 13],
            [86, 433, 44, 12],
            [60, 445, 63, 11],
            [38, 461, 76, 8],
            [21, 474, 85, 5],
        ],
        [
            [117, 471, -16, 13],
            [110, 447, 22, 14],
            [92, 444, 46, 10],
            [65, 456, 64, 7],
            [37, 468, 80, 6],
            [21, 477, 85, 3],
        ],
        [[81, 418, -20, 11], [67, 417, 12, 10], [55, 430, 43, 7], [40, 457, 69, 5], [20, 475, 85, 4]],
    ]:
        vine(B, pts, k=10, steps=22)
    for pts in [
        [[-101, 401, 35], [-74, 405, 52], [-41, 427, 64], [-7, 455, 76], [16, 471, 86]],
        [[103, 436, 14], [95, 438, 40], [70, 446, 64], [43, 464, 79], [25, 475, 88]],
    ]:
        vine(R, pts, r=1.72, k=6, steps=21, c=0.88)
    # V-shaped under collar
    for s in [-1, 1]:
        vine(
            R,
            [
                [s * 46, 399, 6],
                [s * 44, 415, 42],
                [s * 34, 435, 64],
                [17 + s * 15, 453, 74],
                [20, 475, 82],
            ],
            r=2.67,
            k=6,
            c=0.92,
            steps=18,
        )
