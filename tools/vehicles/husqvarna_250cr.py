#!/usr/bin/env python3
"""Husqvarna 250 CR (1983) as a glTF binary, from nothing but the standard library: `python3 tools/vehicles/husqvarna_250cr.py`.

Writes src/public/media/vehicles/husqvarna-250cr.glb. Metres, +Y up, -Z forward, x = 0 the bike's middle plane, z = 0 the
middle of the wheelbase, y = 0 the ground. The hard dimensions are the 1983 brochure's (docs/vehicle-fleet.md); they are
checked at the end, and the script fails if the model drifts off them.

Nodes: `body` (frame, engine, plastics), `steering` (fork, bars, front fender, plate; turns about the axis in its extras)
with `wheel_f` inside it, and `wheel_r`. Materials are named for their finish, as toon-style.ts reads them (rubber, alloy,
chrome). Not a driving model: nothing in the game rides it yet.
"""

import json
import math
import struct
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'src/public/media/vehicles/husqvarna-250cr.glb'

# ---------- the brochure's numbers (m) ----------
WHEELBASE, LENGTH, HEIGHT, SEAT, CLEARANCE = 1.480, 2.180, 1.240, 1.100, 0.360
FRONT_R, REAR_R = 0.350, 0.335  # outer radii: a 21" rim with 3.00 tyre, an 18" rim with 4.00
FRONT_RIM, REAR_RIM = 21 * 0.0254 / 2, 18 * 0.0254 / 2
RAKE = math.radians(29)
FZ, RZ = -WHEELBASE / 2, WHEELBASE / 2


# ---------- vector helpers ----------
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    l = math.sqrt(dot(a, a)) or 1
    return (a[0] / l, a[1] / l, a[2] / l)
def lerp(a, b, t): return a + (b - a) * t


def srgb(h):
    """sRGB hex to the linear factor glTF wants."""
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [round(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92, 4) for x in c]


# name -> (colour, metallic, roughness). The words in a name pick the toon ramp: rubber, alloy, chrome (finishOf).
MATERIALS = {
    'white plastic paint': ('#e9e7df', 0, 0.55),
    'frame white paint': ('#dcdad2', 0, 0.6),
    'seat blue vinyl rubber': ('#1c3a8c', 0, 0.8),
    'tank stripe yellow paint': ('#f0b81c', 0, 0.55),
    'tank stripe blue paint': ('#1f4aa8', 0, 0.55),
    'tyre black rubber': ('#17181a', 0, 0.9),
    'rim gold alloy': ('#b99a52', 0.6, 0.4),
    'spoke steel alloy': ('#9ea1a3', 0.6, 0.4),
    'hub silver alloy': ('#b4b7b9', 0.6, 0.35),
    'fork chrome': ('#c9ccce', 0.9, 0.2),
    'engine case alloy': ('#8e9193', 0.6, 0.45),
    'cylinder black paint': ('#26272a', 0, 0.6),
    'fin alloy': ('#aeb1b3', 0.6, 0.4),
    'exhaust silver alloy': ('#a3a6a8', 0.6, 0.4),
    'shock gold alloy': ('#c58b2a', 0.5, 0.4),
    'shock spring yellow paint': ('#e8b020', 0, 0.5),
    'grip black rubber': ('#101112', 0, 0.9),
    'plate white paint': ('#f2f0e8', 0, 0.5),
    'plate ring green paint': ('#1d6b4a', 0, 0.5),
}


# ---------- geometry ----------
parts = []  # finished (node, material, positions, indices)


def finish(node, material, rings, loop=False, caps=True, flip=False):
    """Turn rings of points into triangles with smooth normals; wind them to face outwards (signed volume)."""
    n = len(rings[0])
    pos, idx = [p for r in rings for p in r], []
    last = len(rings) if loop else len(rings) - 1
    for i in range(last):
        a, b = i * n, ((i + 1) % len(rings)) * n
        for j in range(n):
            k = (j + 1) % n
            idx += [a + j, b + j, b + k, a + j, b + k, a + k]
    if caps and not loop:
        for ring_i, base in ((0, 0), (len(rings) - 1, (len(rings) - 1) * n)):
            c = mul(tuple(map(sum, zip(*rings[ring_i]))), 1 / n)  # separate cap vertices: a flat edge
            ci = len(pos)
            pos.append(c)
            for j in range(n):
                pos.append(rings[ring_i][j])
            for j in range(n):
                k = (j + 1) % n
                idx += [ci, ci + 1 + j, ci + 1 + k] if ring_i == 0 else [ci, ci + 1 + k, ci + 1 + j]
    vol = sum(dot(pos[idx[t]], cross(pos[idx[t + 1]], pos[idx[t + 2]])) for t in range(0, len(idx), 3))
    if (vol < 0) != flip:
        idx = [idx[t + o] for t in range(0, len(idx), 3) for o in (0, 2, 1)]
    parts.append((node, material, pos, idx))


def tube(node, material, path, radii, sides=8, ref=(1, 0, 0), caps=True):
    """Sweep a ring along `path`; `radii` is a number, or per point a number or (rx, ry) along ref and across it."""
    rings = []
    for i, p in enumerate(path):
        t = norm(sub(path[min(i + 1, len(path) - 1)], path[max(i - 1, 0)]))
        u = ref if abs(dot(ref, t)) < 0.95 else (0, 0, 1) if abs(t[2]) < 0.95 else (1, 0, 0)
        u = norm(sub(u, mul(t, dot(u, t))))
        v = cross(t, u)
        r = radii[i] if isinstance(radii, list) else radii
        rx, ry = r if isinstance(r, tuple) else (r, r)
        rings.append(
            [
                add(p, add(mul(u, rx * math.cos(a)), mul(v, ry * math.sin(a))))
                for a in (2 * math.pi * k / sides for k in range(sides))
            ]
        )
    finish(node, material, rings, caps=caps)


def rod(node, material, a, b, r, sides=8, ref=(1, 0, 0)):
    tube(node, material, [a, b], r, sides, ref)


def obox(node, material, c, half, axes=((1, 0, 0), (0, 1, 0), (0, 0, 1))):
    """A box about c, half sizes along three axes."""
    ring = lambda s: [
        add(c, add(add(mul(axes[0], half[0] * sx), mul(axes[1], half[1] * sy)), mul(axes[2], half[2] * s)))
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    finish(node, material, [ring(-1), ring(1)])


def superellipse(cx, ylo, yhi, hw, n=14, p=3.0):
    """One cross-section, from its middle x, bottom, top and half width: a rounded box."""
    cy, hh = (ylo + yhi) / 2, (yhi - ylo) / 2
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        c, s = math.cos(a), math.sin(a)
        pts.append((cx + hw * math.copysign(abs(c) ** (2 / p), c), cy + hh * math.copysign(abs(s) ** (2 / p), s)))
    return pts


def loft(node, material, stations, n=14, p=3.0):
    """Stations (z, ylo, yhi, hw[, cx]) front to back, each a rounded section."""
    rings = []
    for st in stations:
        z, ylo, yhi, hw = st[:4]
        cx = st[4] if len(st) > 4 else 0
        rings.append([(x, y, z) for x, y in superellipse(cx, ylo, yhi, hw, n, p)])
    finish(node, material, rings)


def revolve_x(node, material, centre, profile, steps=36, flip=False):
    """Revolve a (radius, x-offset) profile (a closed loop) about the X axis through `centre`."""
    rings = []
    for k in range(steps):
        a = 2 * math.pi * k / steps
        rings.append([(centre[0] + x, centre[1] + r * math.cos(a), centre[2] + r * math.sin(a)) for r, x in profile])
    finish(node, material, rings, loop=True, flip=flip)


def disc_x(node, material, centre, radius, x0, x1, steps=24):
    revolve_x(node, material, centre, [(0.0001, x0), (radius, x0), (radius, x1), (0.0001, x1)], steps)


# ---------- the bike ----------
AX_F = (0, FRONT_R, FZ)
AX_R = (0, REAR_R, RZ)
D = (0, math.cos(RAKE), math.sin(RAKE))  # up the steering axis, leaning back
S0 = add(AX_F, (0, 0, 0.045))  # the axis passes just behind the front axle (trail)


def S(t):
    return add(S0, mul(D, t))


def L(t):
    """Along a fork leg, which is parallel to the axis and a little ahead of it."""
    return add(AX_F, mul(D, t))


def wheel(node, hub, outer, rim_r, width, sprocket, drum, spokes=18):
    # tyre: a rounded section swept round the axle
    half_w, hh = width / 2, (outer - rim_r) / 2
    mid = rim_r + hh
    section = [(mid + hh * math.copysign(abs(math.sin(a)) ** 0.8, math.sin(a)), half_w * math.copysign(abs(math.cos(a)) ** 0.8, math.cos(a))) for a in (2 * math.pi * k / 14 for k in range(14))]
    revolve_x(node, 'tyre black rubber', hub, section, 40)
    # knobs: blocks standing on the tread, staggered from side to side
    knobs = 32
    for k in range(knobs):
        a = 2 * math.pi * k / knobs
        up = (0, math.cos(a), math.sin(a))
        fwd = (0, -math.sin(a), math.cos(a))
        side = (1, 0, 0)
        off = (0.28 if k % 2 else -0.28) * width
        c = add(add(hub, mul(up, outer - 0.002)), (off, 0, 0))
        obox(node, 'tyre black rubber', c, (0.2 * width, 0.012, 0.022), (side, up, fwd))
    # rim: a ring with a lip, in gold
    revolve_x(node, 'rim gold alloy', hub, [(rim_r - 0.012, -0.036), (rim_r + 0.004, -0.04), (rim_r + 0.004, 0.04), (rim_r - 0.012, 0.036)], 40)
    # hub and brake drum
    revolve_x(node, 'hub silver alloy', hub, [(0.012, -0.062), (0.026, -0.062), (0.04, -0.045), (0.04, 0.045), (0.026, 0.062), (0.012, 0.062)], 20)
    revolve_x(node, 'hub silver alloy', hub, [(0.001, drum[0]), (drum[1], drum[0]), (drum[1], drum[0] + 0.07), (0.001, drum[0] + 0.07)], 24)
    if sprocket:
        revolve_x(node, 'hub silver alloy', hub, [(0.05, -0.066), (sprocket, -0.066), (sprocket, -0.058), (0.05, -0.058)], 28)
    # spokes: two crossed sets from each hub flange to the rim's middle
    for side in (-1, 1):
        for k in range(spokes):
            a = 2 * math.pi * k / spokes
            b = a + side * 0.55
            p0 = (hub[0] + side * 0.034, hub[1] + 0.045 * math.cos(a), hub[2] + 0.045 * math.sin(a))
            p1 = (hub[0], hub[1] + (rim_r - 0.008) * math.cos(b), hub[2] + (rim_r - 0.008) * math.sin(b))
            rod(node, 'spoke steel alloy', p0, p1, 0.0032, 4)


# frame: a white steel backbone and cradle
tube('body', 'frame white paint', [S(0.58), S(0.86)], 0.024, 10)  # head tube
tube('body', 'frame white paint', [add(S(0.80), (0, -0.01, 0.02)), (0, 0.935, -0.02), (0, 0.925, 0.20)], [(0.026, 0.022), (0.03, 0.026), (0.03, 0.026)], 10)  # backbone, under the tank
for sx in (-1, 1):
    # down tube, splitting into the cradle that runs under the engine and up behind it
    tube('body', 'frame white paint', [add(S(0.66), (sx * 0.02, -0.02, -0.02)), (sx * 0.05, 0.70, -0.24), (sx * 0.11, 0.48, -0.25), (sx * 0.135, 0.40, -0.19), (sx * 0.135, 0.385, 0.05), (sx * 0.125, 0.40, 0.2), (sx * 0.1, 0.5, 0.275)], 0.016, 8)
    # seat tube and the rails that carry the tail
    tube('body', 'frame white paint', [(sx * 0.1, 0.5, 0.275), (sx * 0.08, 0.72, 0.23), (sx * 0.075, 0.93, 0.17)], 0.016, 8)
    tube('body', 'frame white paint', [(sx * 0.075, 0.93, 0.17), (sx * 0.075, 0.97, 0.5), (sx * 0.06, 0.985, 0.8)], 0.0145, 8)
    tube('body', 'frame white paint', [(sx * 0.1, 0.62, 0.29), (sx * 0.075, 0.82, 0.55), (sx * 0.075, 0.97, 0.6)], 0.013, 8)
    # swingarm
    PIV = (sx * 0.1, 0.43, 0.285)
    tube('body', 'frame white paint', [PIV, (sx * 0.09, 0.40, 0.5), (sx * 0.075, AX_R[1] + 0.01, RZ)], [(0.012, 0.022), (0.011, 0.022), (0.011, 0.022)], 8)
    obox('body', 'hub silver alloy', (sx * 0.08, AX_R[1], RZ), (0.006, 0.03, 0.03))  # axle plates
    # footpeg
    obox('body', 'engine case alloy', (sx * 0.2, 0.395, 0.08), (0.055, 0.007, 0.012))
    rod('body', 'frame white paint', (sx * 0.135, 0.395, 0.08), (sx * 0.16, 0.395, 0.08), 0.01, 6)
    # twin shocks: a gold body with a yellow spring round its lower part
    top, bot = (sx * 0.125, 0.88, 0.21), (sx * 0.105, 0.47, 0.44)
    rod('body', 'shock gold alloy', top, bot, 0.0135, 8, (1, 0, 0))
    ax = norm(sub(bot, top))
    u = norm(cross(ax, (1, 0, 0)))
    v = cross(ax, u)
    helix = []
    for k in range(10 * 8 + 1):
        t = 0.14 + 0.76 * k / 80
        a = 2 * math.pi * k / 8
        base = add(top, mul(sub(bot, top), t))
        helix.append(add(base, add(mul(u, 0.027 * math.cos(a)), mul(v, 0.027 * math.sin(a)))))
    tube('body', 'shock spring yellow paint', helix, 0.0038, 4)
    rod('body', 'fork chrome', top, add(top, mul(ax, 0.1)), 0.0075, 6)
pivot_brace = ((-0.1, 0.43, 0.285), (0.1, 0.43, 0.285))
rod('body', 'frame white paint', *pivot_brace, 0.011, 6)

# engine: cases, a tilted finned cylinder, carb, clutch and flywheel covers, skid plate
obox('body', 'engine case alloy', (0, 0.51, 0.04), (0.105, 0.105, 0.145))
obox('body', 'engine case alloy', (0, 0.375, 0.0), (0.125, 0.006, 0.24))  # skid plate, bottom at 0.369
CYL = (0, 0.60, 0.0)
cd = (0, math.cos(math.radians(12)), -math.sin(math.radians(12)))
tube('body', 'cylinder black paint', [CYL, add(CYL, mul(cd, 0.2))], 0.058, 12)
for k in range(9):
    c = add(CYL, mul(cd, 0.03 + 0.0185 * k))
    tube('body', 'fin alloy', [sub(c, mul(cd, 0.004)), add(c, mul(cd, 0.004))], 0.082 - 0.002 * (k % 2), 14, (1, 0, 0), True)
tube('body', 'fin alloy', [add(CYL, mul(cd, 0.2)), add(CYL, mul(cd, 0.245))], [0.05, 0.038], 12)
rod('body', 'engine case alloy', add(CYL, add(mul(cd, 0.225), (-0.05, 0, 0))), add(CYL, add(mul(cd, 0.225), (-0.09, 0.03, 0))), 0.007, 6)  # spark plug
tube('body', 'engine case alloy', [(0, 0.69, 0.08), (0, 0.69, 0.2)], 0.027, 10)  # carburettor
tube('body', 'grip black rubber', [(0, 0.69, 0.2), (0, 0.72, 0.32)], [0.03, 0.036], 10)  # its boot to the airbox
disc_x('body', 'engine case alloy', (0, 0.49, 0.06), 0.075, 0.105, 0.14)  # clutch cover, right
disc_x('body', 'engine case alloy', (0, 0.51, -0.01), 0.07, -0.14, -0.105)  # flywheel cover, left
# chain from the front sprocket to the rear one: a top and a bottom run
FSP, RSP = (-0.095, 0.455, 0.14), (-0.062, REAR_R, RZ)
run = norm(sub(RSP, FSP))
perp = norm(cross((1, 0, 0), run))
for sign, r0, r1 in ((1, 0.036, 0.1), (-1, 0.036, 0.1)):
    p0, p1 = add(FSP, mul(perp, sign * r0)), add(RSP, mul(perp, sign * r1))
    rod('body', 'grip black rubber', p0, p1, (0.007, 0.004), 4, (1, 0, 0))
disc_x('body', 'hub silver alloy', FSP, 0.036, -0.012, 0.004)

# exhaust, on the left: a header, an expansion chamber round the front of the engine, a silencer along the tail
tube('body', 'exhaust silver alloy', [(0, 0.725, -0.1), (-0.04, 0.7, -0.2), (-0.14, 0.58, -0.26), (-0.17, 0.5, -0.22), (-0.175, 0.5, -0.12)], [0.02, 0.02, 0.024, 0.03, 0.045], 10)
tube('body', 'exhaust silver alloy', [(-0.175, 0.5, -0.12), (-0.18, 0.56, 0.05), (-0.17, 0.64, 0.2), (-0.15, 0.72, 0.3)], [0.04, 0.047, 0.047, 0.032], 12)
tube('body', 'exhaust silver alloy', [(-0.15, 0.72, 0.3), (-0.14, 0.8, 0.52), (-0.135, 0.86, 0.8)], [0.032, 0.042, 0.042], 12)

# tank, seat, tail
TANK = [(-0.38, 0.99, 1.075, 0.04), (-0.32, 0.955, 1.12, 0.085), (-0.14, 0.925, 1.125, 0.108), (0.02, 0.95, 1.105, 0.1), (0.14, 0.99, 1.09, 0.09)]
loft('body', 'white plastic paint', TANK, 16, 3.2)
SEATS = [(-0.12, 0.98, 1.1, 0.075), (-0.05, 0.96, 1.105, 0.11), (0.2, 0.955, 1.1, 0.125), (0.45, 0.965, 1.075, 0.11), (0.62, 0.985, 1.045, 0.085)]
loft('body', 'seat blue vinyl rubber', SEATS, 14, 3.0)
TAIL = [(0.58, 0.96, 0.995, 0.09), (0.8, 0.965, 1.0, 0.095), (0.95, 0.98, 1.025, 0.09), (1.09, 1.015, 1.07, 0.075)]
loft('body', 'white plastic paint', TAIL, 12, 2.6)
for sx in (-1, 1):
    # stripes down the tank's sides: yellow over blue, following its curve
    for y0, mat, w in ((0.0, 'tank stripe yellow paint', 0.012), (-0.026, 'tank stripe blue paint', 0.012)):
        path = []
        for z, y in ((-0.34, 1.02), (-0.24, 1.0), (-0.14, 0.98), (-0.02, 1.0), (0.1, 1.04)):
            ytop, ybot, hw = 1.125, 0.925, 0.108  # a close fit to the tank's mid section
            yy = y + y0
            k = max(0.0, 1 - (abs((yy - (ytop + ybot) / 2) / ((ytop - ybot) / 2))) ** 3.2) ** (1 / 3.2)
            zk = 1 - min(1, abs(z + 0.14) / 0.3) ** 2 * 0.55
            path.append((sx * (hw * k * zk + 0.0015), yy, z))
        tube('body', mat, path, [(0.002, w)] * len(path), 4, ref=(1, 0, 0))
    # round side plates, under the seat
    revolve_x('body', 'plate white paint', (sx * 0.09, 0.84, 0.43), [(0.13, 0.0), (0.13, 0.012), (0.125, 0.014), (0.0001, 0.014), (0.0001, 0.0)], 28)

# ---------- steering: fork, triples, bars, fender, front plate ----------
for sx in (-1, 1):
    c = (sx * 0.095, 0, 0)
    tube('steering', 'frame white paint', [add(L(0.0), c), add(L(0.42), c)], 0.0185, 10)  # lower leg
    tube('steering', 'fork chrome', [add(L(0.4), c), add(L(0.86), c)], 0.0155, 10)  # stanchion
    obox('steering', 'hub silver alloy', add(add(AX_F, c), (sx * 0.006, 0, 0)), (0.012, 0.025, 0.025))  # axle lug
    # bars: from the clamp, up and back to the grip
    clamp = S(0.9)
    bar = [add(clamp, (sx * 0.02, 0.01, -0.02)), add(clamp, (sx * 0.07, 0.03, -0.03)), add(clamp, (sx * 0.2, 0.065, 0.0)), add(clamp, (sx * 0.31, 0.085, 0.055)), add(clamp, (sx * 0.4, 0.09, 0.09))]
    tube('steering', 'fork chrome', bar, 0.0112, 8, (0, 1, 0))
    tube('steering', 'grip black rubber', [add(clamp, (sx * 0.28, 0.081, 0.047)), add(clamp, (sx * 0.4, 0.09, 0.09))], 0.0165, 8, (0, 1, 0))
    lever = add(clamp, (sx * 0.27, 0.09, 0.02))
    rod('steering', 'fork chrome', lever, add(lever, (sx * 0.1, 0.012, -0.1)), 0.006, 6)
tube('steering', 'fork chrome', [add(S(0.9), (-0.2, 0.062, 0)), add(S(0.9), (0.2, 0.062, 0))], 0.008, 6, (0, 1, 0))  # crossbar
obox('steering', 'hub silver alloy', add(S(0.74), (0, 0, -0.045)), (0.13, 0.014, 0.028), ((1, 0, 0), D, cross((1, 0, 0), D)))  # lower triple
obox('steering', 'hub silver alloy', add(S(0.86), (0, 0, -0.045)), (0.13, 0.012, 0.03), ((1, 0, 0), D, cross((1, 0, 0), D)))  # upper triple
# the front plate, a round number board in front of the head tube, with its ring
plate_c = add(S(0.74), (0, 0.045, -0.12))
pa = norm(cross((1, 0, 0), (0, 1, 0.55)))
for mat, r, t0, t1 in (('plate ring green paint', 0.135, 0.0, 0.012), ('plate white paint', 0.118, -0.006, 0.008)):
    pts = [(plate_c[0] + r * math.cos(a), plate_c[1] + 1.15 * r * math.sin(a) * 0.9, plate_c[2] - 0.45 * r * math.sin(a) * 0.9) for a in (2 * math.pi * k / 28 for k in range(28))]
    ring_a = [add(p, mul(pa, t0)) for p in pts]
    ring_b = [add(p, mul(pa, t1)) for p in pts]
    finish('steering', mat, [ring_a, ring_b])
# front fender: a high white arch over the tyre, a beak at the front
fen = []
for a_deg in (-78, -62, -42, -20, 0, 20, 38):
    a = math.radians(a_deg)
    r = 0.385 + (0.045 * ((-42 - a_deg) / 36) if a_deg < -42 else 0)
    fen.append([(x, AX_F[1] + r * math.cos(a), AX_F[2] - r * math.sin(a)) for x in (-0.062, -0.04, 0.04, 0.062)])
rings = []
for st in fen:
    # a thin curved shell as a closed ring: top surface along x, then back under it
    top = [(x, y + 0.006, z) for x, y, z in st]
    bot = [(x, y - 0.006, z) for x, y, z in reversed(st)]
    rings.append(top + bot)
finish('steering', 'white plastic paint', rings)

# ---------- wheels ----------
wheel('wheel_f', AX_F, FRONT_R, FRONT_RIM, 0.092, None, (0.0, 0.085))
wheel('wheel_r', AX_R, REAR_R, REAR_RIM, 0.1, 0.1, (0.0, 0.082))

# ---------- check the brochure's numbers against what was built ----------
def bounds(skip=()):
    lo, hi = [9] * 3, [-9] * 3
    for node, _, pos, _ in parts:
        if node in skip:
            continue
        for p in pos:
            for i in range(3):
                lo[i], hi[i] = min(lo[i], p[i]), max(hi[i], p[i])
    return lo, hi


lo, hi = bounds()
length, height = hi[2] - lo[2], hi[1]
assert abs(length - LENGTH) < 0.015 and abs(height - HEIGHT) < 0.015, 'off the brochure'
print(f'length {length*1000:.0f} mm (brochure {LENGTH*1000:.0f}), height {height*1000:.0f} (brochure {HEIGHT*1000:.0f}), wheelbase {WHEELBASE*1000:.0f}', file=sys.stderr)

# ---------- write the glb ----------
def hub_of(node):
    return {'wheel_f': AX_F, 'wheel_r': AX_R, 'steering': AX_F}.get(node, (0, 0, 0))


by_node = {}
for node, mat, pos, idx in parts:
    by_node.setdefault(node, {}).setdefault(mat, []).append((pos, idx))

bin_chunks, views, accessors, materials, meshes, nodes = [], [], [], [], [], []
mat_index = {}
for name, (hexcol, metal, rough) in MATERIALS.items():
    mat_index[name] = len(materials)
    materials.append({'name': name, 'pbrMetallicRoughness': {'baseColorFactor': srgb(hexcol) + [1], 'metallicFactor': metal, 'roughnessFactor': rough}})


def buf(data, target):
    off = sum(len(b) for b in bin_chunks)
    bin_chunks.append(data + b'\0' * (-len(data) % 4))
    views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data), 'target': target})
    return len(views) - 1


def normals_of(pos, idx):
    nrm = [(0.0, 0.0, 0.0)] * len(pos)
    for t in range(0, len(idx), 3):
        a, b, c = idx[t : t + 3]
        n = cross(sub(pos[b], pos[a]), sub(pos[c], pos[a]))
        for i in (a, b, c):
            nrm[i] = add(nrm[i], n)
    return [norm(n) for n in nrm]


mesh_of = {}
for node, mats in by_node.items():
    origin, prims = hub_of(node), []
    for mat, items in mats.items():
        pos, idx = [], []
        for p, i in items:
            idx += [x + len(pos) for x in i]
            pos += [sub(q, origin) for q in p]
        nrm = normals_of(pos, idx)
        lo_, hi_ = [min(p[i] for p in pos) for i in range(3)], [max(p[i] for p in pos) for i in range(3)]
        pv = buf(b''.join(struct.pack('<3f', *p) for p in pos), 34962)
        nv = buf(b''.join(struct.pack('<3f', *n) for n in nrm), 34962)
        iv = buf(struct.pack(f'<{len(idx)}I', *idx), 34963)
        accessors += [
            {'bufferView': pv, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3', 'min': lo_, 'max': hi_},
            {'bufferView': nv, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3'},
            {'bufferView': iv, 'componentType': 5125, 'count': len(idx), 'type': 'SCALAR'},
        ]
        a = len(accessors) - 3
        prims.append({'attributes': {'POSITION': a, 'NORMAL': a + 1}, 'indices': a + 2, 'material': mat_index[mat]})
    meshes.append({'name': node, 'primitives': prims})
    mesh_of[node] = len(meshes) - 1

steer_axis = [round(c, 5) for c in D]
nodes = [
    {'name': 'husqvarna_250cr', 'children': [1, 2, 4], 'extras': {'wheelbase': WHEELBASE, 'rakeDeg': 29, 'seatHeight': SEAT, 'groundClearance': CLEARANCE, 'steeringAxis': steer_axis, 'frontRadius': FRONT_R, 'rearRadius': REAR_R}},
    {'name': 'body', 'mesh': mesh_of['body']},
    {'name': 'steering', 'translation': list(AX_F), 'mesh': mesh_of['steering'], 'children': [3]},
    {'name': 'wheel_f', 'mesh': mesh_of['wheel_f']},  # at the steering node's origin: the front axle
    {'name': 'wheel_r', 'translation': list(AX_R), 'mesh': mesh_of['wheel_r']},
]
doc = {
    'asset': {'version': '2.0', 'generator': 'tools/vehicles/husqvarna_250cr.py'},
    'scene': 0,
    'scenes': [{'nodes': [0]}],
    'nodes': nodes,
    'meshes': meshes,
    'materials': materials,
    'accessors': accessors,
    'bufferViews': views,
    'buffers': [{'byteLength': sum(len(b) for b in bin_chunks)}],
}
js = json.dumps(doc, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
binary = b''.join(bin_chunks)
OUT.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(binary)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(binary), b'BIN\0') + binary)
print(f'{OUT} {OUT.stat().st_size // 1024} kB, {sum(len(i) for *_, i in parts) // 3} triangles', file=sys.stderr)
