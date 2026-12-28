"""Pingstkyrkan and Missionskyrkan, modelled in Blender from photos of them on OSM's outlines.

    blender -b --factory-startup -P tools/buildings/free_churches.py [-- --render DIR]

Writes src/public/media/buildings/{pingstkyrkan,missionskyrkan}.glb, and with --render a picture of each from the street.

Metres. A point is (u, y, v) in the landmark's own frame, as in src/world/landmarks.ts: u east, v south, y up from the
landmark's `floor`. The boxes here are the masses there: change both, tests/unit/game/render/landmark-glb.test.ts holds them
together. What no photo shows (Pingstkyrkan's back and east, Missionskyrkan's south and west) is kept plain.
Materials are flat colours, which the game reads as vertex colours (src/game/render/landmark-glb.ts).

Built with Blender 5.3.0, which writes the committed models byte for byte. Pingstkyrkan's letters (`letters()`) are in
Blender's built-in font, Bfont (Inter since Blender 4.0, under the SIL Open Font License 1.1), as no font file is loaded: a
re-export on another version can change their shapes, so look at them after one. They are the glyphs' outlines made into a
mesh, as a picture of text is, not the font itself, so LICENSE needs no line for it.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / 'src/public/media/buildings'
FOOT = -3  # walls go this far into the ground, as landmark-kit.ts's do
DARK, GLASS, LAMP = '#2b2726', '#304d61', '#1c1a1a'
WHITE = '#f1efe8'  # the houses' white, HOUSE_WHITE in src/game/render/house-meshes.ts

faces = {}  # colour -> [corners of a face]


def poly(k, pts):
    faces.setdefault(k, []).append([tuple(p) for p in pts])


def hull(k, a, b, top=None):
    """A solid between two outlines with their corners in the same order, its faces turned outwards; `b` in the colour `top`."""
    n = len(a)
    sides = [(k, a[::-1]), (top or k, b)] + [(k, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]) for i in range(n)]
    volume = sum(Vector(f[0]).dot(Vector(f[i]).cross(Vector(f[i + 1]))) for _, f in sides for i in range(1, len(f) - 1))
    for c, f in sides:
        poly(c, f if volume > 0 else f[::-1])


def box(k, u0, u1, y0, y1, v0, v1):
    ring = lambda y: [(u0, y, v0), (u0, y, v1), (u1, y, v1), (u1, y, v0)]
    hull(k, ring(y0), ring(y1))


class Wall:
    """An upright plane: `s` along it (the frame's u or v), `out` from it. `side` is N, S, W or E."""

    def __init__(self, side, at):
        self.side, self.at0 = side, at

    def at(self, s, y, out):
        o = self.at0 + (out if self.side in 'SE' else -out)
        return (s, y, o) if self.side in 'NS' else (o, y, s)

    def panel(self, k, pts, out0, out1):
        """A flat shape, its corners given as (s, y), standing from `out0` to `out1`."""
        hull(k, [self.at(s, y, out0) for s, y in pts], [self.at(s, y, out1) for s, y in pts])

    def board(self, k, s0, s1, y0, y1, out1, out0=0.0):
        self.panel(k, [(s0, y0), (s1, y0), (s1, y1), (s0, y1)], out0, out1)

    def window(self, s, y, w, h, panes=(2, 1), frame=WHITE, glass=GLASS, bar=0.05):
        """`w` by `h`, its foot at `y` and its middle at `s`."""
        a, b = s - w / 2, s + w / 2
        self.board(glass, a + 0.08, b - 0.08, y + 0.08, y + h - 0.08, 0.04)
        for s0, s1, y0, y1 in ((a, a + 0.1, y, y + h), (b - 0.1, b, y, y + h), (a + 0.1, b - 0.1, y, y + 0.1), (a + 0.1, b - 0.1, y + h - 0.1, y + h)):
            self.board(frame, s0, s1, y0, y1, 0.09)
        for i in range(1, panes[0]):
            c = a + w * i / panes[0]
            self.board(frame, c - bar / 2, c + bar / 2, y, y + h, 0.075)
        for i in range(1, panes[1]):
            c = y + h * i / panes[1]
            self.board(frame, a + 0.1, b - 0.1, c - bar / 2, c + bar / 2, 0.07)

    def lamp(self, s, y):
        self.board(LAMP, s - 0.09, s + 0.09, y, y + 0.22, 0.2)


def gable(u0, u1, v0, v1, eave, rise, wall, roof, trim, along='v', over=0.45, verge=0.45, trim_m=0.28):
    """A house with two slopes, the ridge along `along`; `over` past the eaves and `verge` past the gables."""
    a0, a1, l0, l1 = (u0, u1, v0, v1) if along == 'v' else (v0, v1, u0, u1)
    pt = (lambda a, y, l: (a, y, l)) if along == 'v' else (lambda a, y, l: (l, y, a))
    mid, half = (a0 + a1) / 2, (a1 - a0) / 2
    end = lambda l: [pt(a0, FOOT, l), pt(a1, FOOT, l), pt(a1, eave, l), pt(mid, eave + rise, l), pt(a0, eave, l)]
    hull(wall, end(l0), end(l1))
    slope = rise / half
    thick = 0.2 * math.hypot(1, slope)  # upright, for a slab 0.2 m thick square to the slope
    for e in (-1, 1):
        low = lambda up: (mid + e * (half + over), eave - slope * over + up)
        top = lambda up: (mid, eave + rise + up)
        ring = lambda l, dn=0.02, up=thick: [pt(*p, l) for p in (low(dn), top(dn), top(up), low(up))]
        hull(roof, ring(l0 - verge), ring(l1 + verge))
        for l, d in ((l0 - verge, -0.07), (l1 + verge, 0.07)):  # the bargeboards, a little proud of the tiles
            hull(trim, ring(l, -trim_m, thick + 0.05), ring(l + d, -trim_m, thick + 0.05))
        g, gy = low(0)
        lo, hi = sorted((g, g + e * 0.1))
        if along == 'v':
            box(trim, lo, hi, gy - 0.05, gy + 0.16, l0 - verge, l1 + verge)
        else:
            box(trim, l0 - verge, l1 + verge, gy - 0.05, gy + 0.16, lo, hi)
    r = eave + rise + thick
    if along == 'v':
        box(roof, mid - 0.13, mid + 0.13, r - 0.12, r + 0.06, l0 - verge, l1 + verge)
    else:
        box(roof, l0 - verge, l1 + verge, r - 0.12, r + 0.06, mid - 0.13, mid + 0.13)


def rod(k, a, b, r=0.03):
    """A square rod between two points."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    p = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized() * r
    q = d.cross(p)
    ring = lambda c: [c + p + q, c - p + q, c - p - q, c + p - q]
    hull(k, ring(a), ring(b))


def letters(k, text, wall, s0, s1, y, h, out0, out1):
    """`text` as raised letters `h` high on a south wall, spread from `s0` to `s1`."""
    curve = bpy.data.curves.new('text', 'FONT')
    curve.body, curve.extrude, curve.resolution_u, curve.space_character = text, 0.5, 1, 1.15
    curve.offset = 0.02
    obj = bpy.data.objects.new('text', curve)
    mesh = obj.to_mesh()
    xs, ys = [p.co.x for p in mesh.vertices], [p.co.y for p in mesh.vertices]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    at = lambda c: wall.at(
        s0 + (c.x - x0) / (x1 - x0) * (s1 - s0), y + (c.y - y0) / (y1 - y0) * h, out0 if c.z < 0 else out1
    )
    for p in mesh.polygons:
        poly(k, [at(mesh.vertices[i].co) for i in p.vertices])
    obj.to_mesh_clear()


# ---------- Pingstkyrkan ----------
def pingstkyrkan():
    brick, tile, black, wood = '#ece9e1', '#5f4638', '#26252a', '#b9814c'
    NU0, NU1, NV0, NV1, EAVE, RISE = 0.2, 11.8, 0, 28.2, 2.9, 8.5
    mid, half = (NU0 + NU1) / 2, (NU1 - NU0) / 2
    gable(NU0, NU1, NV0, NV1, EAVE, RISE, brick, tile, black, over=0.35, verge=0.75, trim_m=0.5)
    roof_at = lambda u: EAVE + RISE * (1 - abs(u - mid) / half)

    # the front: dark glass from the canopy up into the gable's point, a strip of brick beside it, the cross to its left
    s = Wall('S', NV1)
    w = 1.15
    point = lambda half_m, foot, drop: [
        (mid - half_m, foot), (mid + half_m, foot), (mid + half_m, roof_at(mid + half_m) - drop),
        (mid, roof_at(mid) - drop), (mid - half_m, roof_at(mid - half_m) - drop),
    ]
    s.panel(black, point(w + 0.12, 3.2, 0.55), 0, 0.1)
    s.panel(GLASS, point(w - 0.04, 3.3, 0.85), 0, 0.13)
    for c in (-w / 3, w / 3):
        s.board(black, mid + c - 0.06, mid + c + 0.06, 3.3, roof_at(mid + c) - 0.8, 0.2)
    for y in (5.2, 6.9, 8.6):
        s.board(black, mid - w, mid + w, y - 0.06, y + 0.06, 0.18)
    s.board(brick, mid + w + 0.12, mid + w + 0.5, 3.2, roof_at(mid + w + 0.5) - 0.35, 0.3)
    s.board(wood, 2.52, 2.72, 3.95, 6.45, 0.2, 0.06)
    s.board(wood, 1.95, 3.29, 5.5, 5.7, 0.19, 0.07)

    # under the canopy: the black door, the notice board, lamps
    s.board(black, 3.0, 5.0, 0.05, 2.45, 0.08)
    for a in (3.1, 4.03):
        s.board(DARK, a, a + 0.87, 0.1, 2.35, 0.12)
    s.board('#c9c9c6', 3.93, 3.97, 0.95, 1.35, 0.2)
    s.board('#8f9294', 6.9, 8.4, 1.0, 2.1, 0.1)
    s.board('#e3e0d4', 7.0, 8.3, 1.1, 2.0, 0.12)
    for a in (2.3, 5.8, 9.2, 10.8):
        s.lamp(a, 1.95)

    # the low part to the east, its entrance set back and a splayed wall beside it
    WU1, WV1, WTOP = 19.7, 28.2, 3.3
    box(brick, NU1 - 0.3, 15.4, FOOT, WTOP, 0, WV1 - 1.2)
    hull(
        brick,
        [(15.3, FOOT, 0), (15.3, FOOT, WV1 - 1.2), (16.3, FOOT, WV1), (WU1, FOOT, WV1), (WU1, FOOT, 0)],
        [(15.3, WTOP, 0), (15.3, WTOP, WV1 - 1.2), (16.3, WTOP, WV1), (WU1, WTOP, WV1), (WU1, WTOP, 0)],
    )
    box(black, NU1 - 0.2, WU1 + 0.2, WTOP - 0.35, WTOP + 0.15, -0.2, WV1)
    e = Wall('S', WV1 - 1.2)
    e.board(black, 11.95, 15.2, 0.05, 2.7, 0.08)
    e.board(DARK, 12.05, 12.95, 0.1, 2.6, 0.12)
    for a in (13.1, 13.8, 14.5):
        e.board(GLASS, a, a + 0.58, 0.75, 2.55, 0.12)
    f = Wall('S', WV1)
    for a in (17.4, 18.0):
        f.window(a, 1.3, 0.34, 0.95, (1, 1), frame=black)
    for a in (16.7, 18.8):
        f.lamp(a, 1.95)
    ee = Wall('E', WU1)
    for a in (4, 8.5, 13, 17.5, 22):
        ee.window(a, 1.1, 1.5, 1.2, frame=black)

    # the canopy: black boards on five piers of rough white brick, each course a little in or out
    CU0, CU1, CV1 = 1.4, 20.1, 31.2
    box(black, CU0, CU1, 2.85, 3.85, NV1, CV1)
    c = Wall('S', CV1)
    for i in range(5):
        y = 2.87 + i * 0.2
        c.board(black, CU0 - 0.05, CU1 + 0.05, y, y + 0.17, 0.05)
        for side, u in (('W', CU0), ('E', CU1)):
            Wall(side, u).board(black, NV1 + (0.05 if side == 'W' else 0), CV1, y, y + 0.17, 0.05)
    for u in PIERS:
        box(brick, u - 0.24, u + 0.24, FOOT, 0, CV1 - 0.62, CV1 - 0.14)
        for i in range(10):
            o = 0.25 if i % 2 else 0.235
            box(brick, u - o, u + o, i * 0.286, (i + 1) * 0.286, CV1 - 0.38 - o, CV1 - 0.38 + o)
    letters(wood, 'PINGSTKYRKAN', c, 11.9, 18.4, 3.06, 0.58, 0.1, 0.22)

    # the west side, to the car park: two steep dormers, their dark glass down to the ground, and lower glass between
    west = Wall('W', NU0)
    for m in (12.5, 21):
        h, top = 1.35, 7.3
        slope = (top - EAVE) / h
        back = NU0 + (top - EAVE) * half / RISE  # where the ridge runs into the roof
        gab = lambda u: [(u, EAVE - 0.3, m - h), (u, EAVE - 0.3, m + h), (u, EAVE, m + h), (u, top, m), (u, EAVE, m - h)]
        hull(brick, gab(NU0 - 0.05), gab(NU0 + 0.4))
        for sgn in (-1, 1):
            # a slope from the front to the valley, where it meets the roof
            lo, hi = m + sgn * (h + 0.2), m
            ylo = EAVE - 0.2 * slope
            hull(
                tile,
                [(NU0 - 0.45, ylo, lo), (NU0 - 0.45, top, hi), (back, top, hi), (NU0 - 0.1, ylo, lo)],
                [(NU0 - 0.45, ylo + 0.5, lo), (NU0 - 0.45, top + 0.5, hi), (back + 0.35, top + 0.5, hi), (NU0 + 0.15, ylo + 0.5, lo)],
            )
            vg = lambda u: [(u, ylo - 0.3, lo), (u, top - 0.55, hi), (u, top + 0.55, hi), (u, ylo + 0.6, lo)]
            hull(black, vg(NU0 - 0.55), vg(NU0 - 0.45))
        west.panel(black, [(m - 1.1, 0.1), (m + 1.1, 0.1), (m + 1.1, EAVE + 0.1), (m, top - 0.75), (m - 1.1, EAVE + 0.1)], 0, 0.12)
        for i in range(3):
            a = m - 0.98 + i * 0.68
            tip = lambda q: EAVE + 0.1 + (1 - abs(q - m) / 1.1) * (top - 0.85 - EAVE)
            west.panel(GLASS, [(a, 0.35), (a + 0.6, 0.35), (a + 0.6, tip(a + 0.6) - 0.2), (a + 0.3, tip(a + 0.3) - 0.2), (a, tip(a) - 0.2)], 0, 0.16)
        for y in (1.2, EAVE):
            west.board(black, m - 1.05, m + 1.05, y - 0.05, y + 0.05, 0.2)
    for m in (4, 8.3, 16.8, 25.2):
        west.board(black, m - 1, m + 1, 0.1, 2.75, 0.08)
        for i in range(4):
            west.board(GLASS, m - 0.92 + i * 0.47, m - 0.92 + i * 0.47 + 0.42, 0.3, 2.65, 0.12)
    rod(WHITE, (NU0 - 0.12, 0, 27.9), (NU0 - 0.12, 2.6, 27.9), 0.05)

    # the chimney and the roof windows on the east slope
    box('#7a4436', 12.6, 13.3, WTOP, 6.2, 19.6, 20.3)
    box(black, 12.5, 13.4, 6.2, 6.35, 19.5, 20.4)
    for cu in (12.6, 13.3):
        for cv in (19.6, 20.3):
            rod(black, (cu, 6.35, cv), (cu, 7.0, cv), 0.025)
    box(black, 12.5, 13.4, 7.0, 7.06, 19.5, 20.4)
    for v in (17, 21):
        ring = lambda up: [(u, roof_at(u) + up, q) for u, q in ((9.2, v), (9.2, v + 0.9), (8.4, v + 0.9), (8.4, v))]
        hull(black, ring(0.2), ring(0.48))
        ring2 = lambda up: [(u, roof_at(u) + up, q) for u, q in ((9.12, v + 0.1), (9.12, v + 0.8), (8.48, v + 0.8), (8.48, v + 0.1))]
        hull('#9fb4bf', ring2(0.4), ring2(0.5))

    # the raised flower bed on the forecourt
    U0, U1, V0, V1 = BED
    for a in ((U0, U1, V0, V0 + 0.25), (U0, U1, V1 - 0.25, V1), (U0, U0 + 0.25, V0 + 0.25, V1 - 0.25), (U1 - 0.25, U1, V0 + 0.25, V1 - 0.25)):
        box('#8d8478', a[0], a[1], FOOT, 0.4, a[2], a[3])
    box('#4a3a2c', U0 + 0.2, U1 - 0.2, FOOT, 0.32, V0 + 0.2, V1 - 0.2)
    for i in range(26):
        u, v = U0 + 0.45 + (i * 0.618 % 1) * (U1 - U0 - 0.9), V0 + 0.4 + (i * 0.377 % 1) * (V1 - V0 - 0.8)
        box('#4f7a3a', u - 0.09, u + 0.09, 0.3, 0.52, v - 0.09, v + 0.09)
        box(('#c8283a', '#d9506a', '#e8b83a')[i % 3], u - 0.05, u + 0.05, 0.52, 0.64, v - 0.05, v + 0.05)


PIERS = (1.75, 6.2, 10.7, 15.2, 19.75)
BED = (4.2, 9.2, 33.6, 35.6)


# ---------- Missionskyrkan ----------
def missionskyrkan():
    wall, tile, house_tile, metal = '#e4d8c6', '#683d33', '#5c4b45', '#a5544f'

    # the nave and the lower chapel in front of it, both with their gables to the street
    NAVE = (0, 12, 5, 20.9, 3.2, 7.8)
    CHAPEL = (0.3, 9.7, 0, 10, 3, 5.6)
    gable(*NAVE, wall, tile, WHITE)
    gable(*CHAPEL, wall, tile, WHITE)
    mid = 5
    n = Wall('N', 0)
    top = lambda s: 3 + 5.6 * (1 - abs(s - mid) / 4.7)
    for a in (-2.2, -1.1, 0, 1.1, 2.2):  # tall dark glass, following the gable
        c = mid + a
        pts = lambda g, foot, drop: [(c - g, foot), (c + g, foot), (c + g, top(c + g) - drop), (c - g, top(c - g) - drop)]
        n.panel(DARK, pts(0.42, 0.1, 0.75), 0, 0.08)
        n.panel(GLASS, pts(0.33, 0.2, 0.85), 0, 0.12)
        n.board(DARK, c - 0.4, c + 0.4, 2.3, 2.4, 0.15)
    ea = Wall('E', 9.7)
    ea.lamp(0.8, 2.0)
    west = Wall('W', 0)
    for v in (8, 11.5, 15, 18.5):
        west.window(v, 1.0, 1.3, 1.8, (2, 2))
    roof_e = lambda u: 3.2 + 7.8 * (12 - u) / 6
    box('#8f9294', 8.5, 9.4, roof_e(9.4), roof_e(8.5) + 0.75, 8.2, 9.0)  # the vent on the nave's roof
    box('#6e7173', 8.4, 9.5, roof_e(8.5) + 0.75, roof_e(8.5) + 0.87, 8.1, 9.1)

    # the ramp up along the chapel's front, with its railing
    R0, R1, RV, LOW = 2.0, 10.2, -2.0, -0.62  # the ground falls away to the west: up to the floor at the chapel's door
    side = lambda v: [(R0, FOOT, v), (R1, FOOT, v), (R1, LOW, v), (4.0, 0, v), (R0, 0, v)]
    hull('#a9a49b', side(RV), side(-0.1))
    kerb = lambda v: [(R0, FOOT, v), (R1, FOOT, v), (R1, LOW + 0.3, v), (4.0, 0.3, v), (R0, 0.3, v)]
    hull(wall, kerb(RV - 0.15), kerb(RV))
    line = lambda u, up: (u, up + (0 if u <= 4 else LOW * (u - 4) / (R1 - 4)), RV - 0.07)
    for up in (1.1, 0.45):
        rod('#4d4f52', line(R0, up), line(4, up))
        rod('#4d4f52', line(4, up), line(R1, up))
    for i in range(34):
        u = R0 + (R1 - R0) * i / 33
        rod('#4d4f52', line(u, 0.25), line(u, 1.1), 0.03 if i % 8 == 0 else 0.013)

    # the two-storey house across, its gable to the car park
    HOUSE = (11, 24, 6, 15.5, 5.7, 3.6)
    gable(*HOUSE, wall, house_tile, WHITE, along='u')
    hn, he = Wall('N', 6), Wall('E', 24)
    for u in (14, 16.4, 18.8, 21.2):
        hn.window(u, 4.05, 1.0, 1.35, (2, 2))
    he.window(10.6, 4.55, 1.35, 1.35)
    he.window(10.6, 6.9, 1.35, 1.0)
    for v in (11.75, 12.15):
        rod('#5b5148', (24.12, 4.4, v), (24.12, 7.3, v), 0.02)
    for i in range(9):
        rod('#5b5148', (24.12, 4.6 + i * 0.32, 11.75), (24.12, 4.6 + i * 0.32, 12.15), 0.015)
    for u, v, w, t, k in ((21.6, 10.4, 1.1, 10.2, '#a86a4a'), (19.4, 10.4, 0.9, 9.95, '#8c3a34')):
        box(k, u - w / 2, u + w / 2, 8.2, t, v - 0.35, v + 0.35)
        box('#5d3a30', u - w / 2 - 0.07, u + w / 2 + 0.07, t, t + 0.12, v - 0.42, v + 0.42)
    rod('#8f9294', (23.7, 9.2, 10.75), (23.7, 10.4, 10.75), 0.03)
    dish = lambda r, u: [(u, 10.35 + r * math.cos(i * math.pi / 5), 10.75 + r * math.sin(i * math.pi / 5)) for i in range(10)]
    hull('#d8d8d4', dish(0.36, 23.8), dish(0.12, 23.72))

    # the entrance between them, under a low lean-to roof
    box(wall, 9.6, 21.4, FOOT, 2.95, 1.6, 6.2)
    lean = lambda up: [(9.6, 2.85 + up, 1.15), (21.9, 2.85 + up, 1.15), (21.9, 3.75 + up, 6.1), (9.6, 3.75 + up, 6.1)]
    hull(metal, lean(0), lean(0.18))
    hull(wall, [(21.3, 2.9, 1.65), (21.3, 2.9, 6.1), (21.3, 3.7, 6.1)], [(21.4, 2.9, 1.65), (21.4, 2.9, 6.1), (21.4, 3.7, 6.1)])
    en = Wall('N', 1.6)
    for u in (12.2, 14.2, 16.2):
        en.window(u, 0.55, 0.8, 1.95, (1, 1), frame=DARK)
    for u in (11, 17.4):
        en.lamp(u, 1.95)
    en.board(DARK, 18.3, 20.5, 1.85, 2.3, 0.08)  # the board with the church's name: blank, the photo is too coarse to read
    Wall('E', 21.4).board(DARK, 1.95, 3.35, 0.05, 2.3, 0.08)
    box('#a9a49b', 21.4, 22.6, FOOT, 0.02, 1.8, 3.4)  # the step at the door

    # the low part to the car park: red sheet metal with standing seams, and the wing with its big window
    A0, A1, AV0, AV1, AE, AR = 21.4, 33.8, 3.45, 13.5, 3.0, 1.35
    box(wall, A0, A1, FOOT, AE, AV0, 12.5)  # up to the wing's wall, not into it
    o = 0.45
    vm, ridge = (AV0 + AV1) / 2, A1 - (AV1 - AV0) / 2
    lo = lambda up: [(A0 - 0.3, AE - 0.1 + up, AV0 - o), (A0 - 0.3, AE - 0.1 + up, AV1 + o), (A1 + o, AE - 0.1 + up, AV1 + o), (A1 + o, AE - 0.1 + up, AV0 - o)]
    hull(WHITE, lo(-0.08), lo(0.1))
    a, b, c, d = lo(0.1)
    r0, r1 = (A0 - 0.3, AE + AR, vm), (ridge, AE + AR, vm)
    for f in ([a, d, r1, r0][::-1], [b, c, r1, r0], [c, d, r1], [a, b, r0]):
        poly(metal, f)
    span = (AV1 - AV0) / 2 + o
    for i in range(1, 17):
        u = A0 + (A1 + o - A0) * i / 17
        t = min(1, (A1 + o - u) / span)
        for sgn in (-1, 1):
            rod('#9c433d', (u, AE + 0.03, vm + sgn * span), (u, AE + 0.03 + (AR - 0.03) * t, vm + sgn * span * (1 - t)), 0.025)
    for i in range(1, 14):
        v = AV0 - o + 2 * span * i / 14
        t = 1 - abs(v - vm) / span
        rod('#9c433d', (A1 + o, AE + 0.03, v), (A1 + o - span * t, AE + 0.03 + (AR - 0.03) * t, v), 0.025)
    an, ae = Wall('N', AV0), Wall('E', A1)
    for u in (25.2, 28.6):
        an.window(u, 1.0, 1.0, 1.3)
    an.window(32, 0.95, 1.6, 1.35)
    ae.window(6.4, 1.0, 1.5, 1.3)
    ae.board(WHITE, 9.9, 11.0, 0.05, 2.25, 0.1)
    ae.board('#cfcac0', 10.0, 10.9, 0.1, 2.15, 0.13)
    ae.lamp(10.45, 2.45)
    rod('#8f9294', (27.5, 3.8, 6), (27.5, 4.75, 6), 0.16)
    rod(DARK, (27.5, 4.75, 6), (27.5, 4.95, 6), 0.26)
    for u, v in ((A1 + 0.1, AV0 - 0.1), (A0 + 0.6, AV0 - 0.1), (24.1, 5.9)):
        rod(WHITE, (u, 0, v), (u, 2.9, v), 0.05)

    WING = (11, 33.8, 12.5, 20.9, 3.0, 2.5)
    gable(*WING, wall, house_tile, WHITE, along='u')
    m = (12.5 + 20.9) / 2
    slope = lambda v: 3.0 + 2.5 * (1 - abs(v - m) / 4.2)
    pts = lambda g, drop, foot: [(m - g, foot), (m + g, foot), (m + g, slope(m + g) - drop), (m, slope(m) - drop), (m - g, slope(m - g) - drop)]
    ae.panel(WHITE, pts(2.2, 0.55, 0.75), 0, 0.09)
    for i in range(4):
        v0 = m - 2.08 + i * 1.06
        ae.board(GLASS, v0, v0 + 0.98, 0.87, 2.35, 0.12)
        ae.panel(GLASS, [(v0, 2.47), (v0 + 0.98, 2.47), (v0 + 0.98, slope(v0 + 0.98) - 0.7), (v0, slope(v0) - 0.7)], 0, 0.12)
    ws = Wall('S', 20.9)
    for u in (14.5, 18.5, 22.5, 26.5, 30.5):
        ws.window(u, 1.0, 1.5, 1.2)


# ---------- out ----------
def srgb(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c] + [1]


def build(name, model):
    faces.clear()
    model()
    verts, polys, slots = [], [], []
    mesh = bpy.data.meshes.new(name)
    for i, (k, fs) in enumerate(faces.items()):
        mat = bpy.data.materials.new(k)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Base Color'].default_value = mat.diffuse_color = srgb(k)
        bsdf.inputs['Roughness'].default_value = 0.25 if k == GLASS else 0.85
        mesh.materials.append(mat)
        for f in fs:
            polys.append(range(len(verts), len(verts) + len(f)))
            verts += [(u, -v, y) for u, y, v in f]  # Blender is z up; the exporter turns it back
            slots.append(i)
    mesh.from_pydata(verts, [], [list(p) for p in polys])
    mesh.polygons.foreach_set('material_index', slots)
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def render(obj, eye, target, path):
    scene = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    at = lambda p: Vector((p[0], -p[2], p[1]))
    cam.location = at(eye)
    cam.rotation_euler = (at(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 24
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy, sun.data.angle = 3, 0.05
    # from the camera's side, so the wall in view is lit
    sun.rotation_euler = (at(target) - at((eye[0] + 14, 26, eye[2]))).to_track_quat('-Z', 'Y').to_euler()
    ground = bpy.data.objects.new('ground', bpy.data.meshes.new('ground'))
    ground.data.from_pydata([(-200, -200, 0), (200, -200, 0), (200, 200, 0), (-200, 200, 0)], [], [(0, 1, 2, 3)])
    extras = (cam, sun, ground)
    for o in extras:
        scene.collection.objects.link(o)
    scene.camera = cam
    scene.world = scene.world or bpy.data.worlds.new('sky')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.62, 0.85, 1)
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = 960, 540
    scene.view_settings.view_transform = 'Standard'
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    for o in extras:
        bpy.data.objects.remove(o)


def main():
    args = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
    pictures = Path(args[args.index('--render') + 1]).resolve() if '--render' in args else None
    OUT.mkdir(parents=True, exist_ok=True)
    views = {  # where the photos were taken from, near enough
        'pingstkyrkan': (pingstkyrkan, {'front': ((9, 1.7, 45), (10, 4, 28)), 'west': ((-13, 1.7, 41), (6, 4.5, 22))}),
        'missionskyrkan': (missionskyrkan, {'east': ((49, 2.2, 2), (24, 4, 8)), 'street': ((9, 2.5, -18), (10, 4, 6))}),
    }
    for name, (model, shots) in views.items():
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        for m in list(bpy.data.materials):  # or the next church's are named `#304d61.001`, which is no colour
            bpy.data.materials.remove(m)
        obj = build(name, model)
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        # no normals: the game works out flat ones itself
        bpy.ops.export_scene.gltf(
            filepath=str(OUT / f'{name}.glb'), export_format='GLB', use_selection=True, export_normals=False,
            export_texcoords=False, export_yup=True, export_animations=False,
        )
        obj.data.calc_loop_triangles()
        print(f'{name}: {len(obj.data.loop_triangles)} triangles, {(OUT / f"{name}.glb").stat().st_size} bytes')
        for shot, (eye, target) in shots.items() if pictures else ():
            render(obj, eye, target, pictures / f'{name}-{shot}.png')


main()
