#!/usr/bin/env python3
"""The camping's hire jetski (#2786) as a glTF binary, from the standard library and the pinned gltfpack: `python3 tools/vehicles/jetski.py`.

Writes src/public/media/vehicles/jetski.glb. Metres, +Y up, -Z forward, x = 0 the middle plane, z = 0 the middle of its
length, y = 0 the waterline it floats at (where a car's model has the ground). A three-seat sit-down jetski of the kind
a camping hires out, about 3.1 m by 1.2 m: no one maker's, drawn to the usual proportions. The length and width are
checked at the end, and the script fails if the model drifts off its spec (src/game/sim/vehicle-spec.ts `jetski`).

Nodes: `body` (hull, deck, seat, hood) and `steering` (the column's cover, bars, grips and throttle), whose origin is the
foot of the column on the hood, so it turns about the axis its registry `rakeDeg` gives, leaning back towards the rider.
It has no wheels, but the game names a car's four: `wheel_fl`, `wheel_fr`, `wheel_rl` and `wheel_rr` are empty nodes at
the registry's wheelbase, on the waterline. Materials are named for their finish, as toon-style.ts reads them (rubber,
alloy, chrome); its livery is modelled (`bakedPaint` in the registry), white with a teal deck.
"""

import json
import math
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/public/media/vehicles/jetski.glb'

# ---------- its numbers (m) ----------
LENGTH, WIDTH = 3.10, 1.20  # vehicle-spec.ts lengthM, widthM
WHEELBASE, REAR_AXLE = 1.6, 0.8  # its handling's, where the empty wheel nodes go: a hull turns about no axle
RAKE = math.radians(25)  # the steering column leans back towards the rider
COLUMN_FOOT = (0, 0.80, -0.62)  # where the column comes out of the hood: the steering node's origin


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
    'hull white paint': ('#eeede6', 0, 0.45),
    'deck teal paint': ('#1a9e9a', 0, 0.45),
    'stripe teal paint': ('#127a77', 0, 0.45),
    'keel grey paint': ('#5b6064', 0, 0.6),
    'seat black vinyl rubber': ('#1c1d1f', 0, 0.8),
    'seat piping teal paint': ('#1a9e9a', 0, 0.5),
    'footwell grey rubber': ('#3a3f45', 0, 0.9),
    'rail grey rubber': ('#4a4f54', 0, 0.85),
    'visor smoke plastic paint': ('#2a3236', 0, 0.3),
    'grip black rubber': ('#101112', 0, 0.9),
    'bar alloy': ('#9ea1a3', 0.6, 0.4),
    'nozzle alloy': ('#8e9193', 0.6, 0.45),
    'cleat chrome': ('#c9ccce', 0.9, 0.2),
    'mirror black paint': ('#1a1b1d', 0, 0.5),
    'mirror glass chrome': ('#b9c4cc', 0.9, 0.15),
    'number white paint': ('#f6f6f2', 0, 0.5),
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
        rings.append([add(p, add(mul(u, rx * math.cos(a)), mul(v, ry * math.sin(a)))) for a in (2 * math.pi * k / sides for k in range(sides))])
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
    """Stations (z, ylo, yhi, hw) front to back, each a rounded section."""
    finish(node, material, [[(x, y, st[0]) for x, y in superellipse(0, st[1], st[2], st[3], n, p)] for st in stations])


def revolve_x(node, material, centre, profile, steps=24):
    """Revolve a (radius, x-offset) profile (a closed loop) about the X axis through `centre`."""
    rings = []
    for k in range(steps):
        a = 2 * math.pi * k / steps
        rings.append([(centre[0] + x, centre[1] + r * math.cos(a), centre[2] + r * math.sin(a)) for r, x in profile])
    finish(node, material, rings, loop=True)


def disc_x(node, material, centre, radius, x0, x1, steps=20):
    revolve_x(node, material, centre, [(0.0001, x0), (radius, x0), (radius, x1), (0.0001, x1)], steps)


# ---------- the hull: a deep V forward, flattening aft, with a chine and a flared gunwale ----------
# stations front to back: (z, keel y, gunwale y, half width). The keel rises to the bow's tip; the deck is the gunwale's top
HULL = [
    (-1.55, 0.30, 0.40, 0.05),
    (-1.45, 0.17, 0.47, 0.22),
    (-1.25, 0.04, 0.52, 0.40),
    (-0.95, -0.07, 0.53, 0.52),
    (-0.55, -0.14, 0.52, 0.585),
    (-0.10, -0.165, 0.51, 0.60),
    (0.50, -0.17, 0.50, 0.60),
    (1.10, -0.165, 0.48, 0.585),
    (1.45, -0.15, 0.46, 0.56),
    (1.55, -0.12, 0.45, 0.545),
]


def hull_at(z):
    """(keel y, gunwale y, half width) at z, between the stations."""
    for a, b in zip(HULL, HULL[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / (b[0] - a[0])
            return tuple(lerp(a[i], b[i], t) for i in (1, 2, 3))
    raise ValueError(z)


def hull_section(z, yk, yg, hw):
    """The V: keel, up the bottom to the chine, out to the flared side, up to the gunwale and over onto the deck."""
    ych = yk + 0.42 * (yg - yk)  # the chine, where the V's bottom meets the side
    right = [
        (0.0, yk),
        (0.32 * hw, yk + 0.22 * (ych - yk)),
        (0.78 * hw, ych),
        (0.95 * hw, ych + 0.03),
        (hw, ych + 0.45 * (yg - ych)),
        (0.985 * hw, yg - 0.015),
        (0.9 * hw, yg),
    ]
    left = [(-x, y) for x, y in reversed(right[1:])]
    return [(x, y, z) for x, y in right + left]


finish('body', 'hull white paint', [hull_section(z, yk, yg, hw) for z, yk, yg, hw in HULL])
# a grey keel strip and bottom, up to a little below the chine, a hair outside the hull so it shows
rings = []
for z, yk, yg, hw in HULL[1:]:
    ych = yk + 0.42 * (yg - yk)
    pts = [(0.0, yk - 0.004), (0.32 * hw + 0.004, yk + 0.22 * (ych - yk) - 0.002), (0.6 * hw + 0.004, yk + 0.7 * (ych - yk))]
    pts = pts + [(-x, y) for x, y in reversed(pts[1:])]
    rings.append([(x, y, z) for x, y in pts] + [(x * 0.95, y + 0.012, z) for x, y in reversed(pts)])
finish('body', 'keel grey paint', rings)

# a teal stripe down each side, from the bow back along the hull's flank, and the hire number on the bow
for sx in (-1, 1):
    path = []
    for z in [-1.32 + 0.25 * k for k in range(12)]:
        yk, yg, hw = hull_at(z)
        y = yk + 0.42 * (yg - yk) + 0.45 * (yg - (yk + 0.42 * (yg - yk))) + 0.04
        path.append((sx * (hw + 0.006), y, z))
    tube('body', 'stripe teal paint', path, [(0.004, 0.035)] * len(path), 4, ref=(1, 0, 0))
    yk, yg, hw = hull_at(-0.95)
    obox('body', 'number white paint', (sx * (hw * 0.99 + 0.004), yg - 0.08, -0.85), (0.003, 0.045, 0.14), ((1, 0, 0), (0, 1, 0), (0, 0, 1)))

# the rubber rail round the gunwale, and a bumper on the bow
for sx in (-1, 1):
    path = [(sx * (hull_at(z)[2] * 0.99), hull_at(z)[1] - 0.012, z) for z in [-1.3 + 0.2 * k for k in range(15)]]
    tube('body', 'rail grey rubber', path, 0.022, 6, ref=(0, 1, 0))
tube('body', 'rail grey rubber', [(-0.15, 0.46, -1.45), (0, 0.43, -1.51), (0.15, 0.46, -1.45)], 0.024, 6, ref=(0, 1, 0))

# ---------- the deck: hood, visor, mirrors, seat on its pedestal, footwells, grab handle, platform ----------
HOOD = [(-1.42, 0.44, 0.54, 0.16), (-1.22, 0.48, 0.70, 0.36), (-0.98, 0.5, 0.80, 0.45), (-0.72, 0.5, 0.83, 0.44), (-0.52, 0.5, 0.78, 0.34), (-0.44, 0.5, 0.66, 0.24)]
loft('body', 'deck teal paint', HOOD, 18, 2.6)
# the smoked visor on the hood's top, ahead of the column
finish('body', 'visor smoke plastic paint', [
    [(x, 0.78 + 0.07 * (1 - (x / 0.3) ** 2), -0.98) for x in (-0.3, -0.15, 0, 0.15, 0.3)] + [(x, 0.775, -0.98) for x in (0.3, 0.15, 0, -0.15, -0.3)],
    [(x, 0.86 + 0.06 * (1 - (x / 0.26) ** 2), -0.8) for x in (-0.26, -0.13, 0, 0.13, 0.26)] + [(x, 0.82, -0.8) for x in (0.26, 0.13, 0, -0.13, -0.26)],
])
for sx in (-1, 1):
    base = (sx * 0.34, 0.8, -0.82)
    rod('body', 'mirror black paint', base, (sx * 0.42, 0.93, -0.8), 0.012, 6)
    obox('body', 'mirror black paint', (sx * 0.45, 0.95, -0.8), (0.06, 0.035, 0.015))
    obox('body', 'mirror glass chrome', (sx * 0.45, 0.95, -0.784), (0.05, 0.027, 0.002))
# the pedestal the seat stands on, teal, between the footwells
loft('body', 'deck teal paint', [(-0.5, 0.46, 0.56, 0.22), (-0.3, 0.46, 0.6, 0.26), (0.6, 0.46, 0.6, 0.26), (1.05, 0.44, 0.56, 0.22)], 14, 3.2)
# the saddle: long and stepped for three, its front where the rider sits (the spec's hips, at z 0.25)
SEAT = [(-0.44, 0.58, 0.8, 0.17), (-0.3, 0.58, 0.88, 0.22), (0.05, 0.58, 0.91, 0.235), (0.45, 0.58, 0.9, 0.235), (0.62, 0.58, 0.94, 0.23), (0.95, 0.58, 0.93, 0.2), (1.06, 0.58, 0.85, 0.15)]
loft('body', 'seat black vinyl rubber', SEAT, 16, 3.0)
for sx in (-1, 1):
    tube('body', 'seat piping teal paint', [(sx * 0.236, 0.75, z) for z in (-0.25, 0.1, 0.45, 0.9)], 0.007, 4)
# the footwells either side of the pedestal, standing proud of the deck
for sx in (-1, 1):
    obox('body', 'footwell grey rubber', (sx * 0.4, 0.52, 0.28), (0.14, 0.012, 0.72))
# the grab handle across the seat's back, and the swim platform with its step
tube('body', 'bar alloy', [(-0.17, 0.6, 1.0), (-0.17, 0.72, 1.1), (0.17, 0.72, 1.1), (0.17, 0.6, 1.0)], 0.016, 8, ref=(0, 1, 0))
obox('body', 'footwell grey rubber', (0, 0.465, 1.42), (0.47, 0.014, 0.12))
obox('body', 'bar alloy', (0, 0.2, 1.5), (0.1, 0.012, 0.04))  # the reboarding step
# a mooring cleat on each side aft
for sx in (-1, 1):
    obox('body', 'cleat chrome', (sx * 0.42, 0.495, 1.25), (0.012, 0.012, 0.05))
# the jet's nozzle under the stern, inside the hull's length
tube('body', 'nozzle alloy', [(0, 0.02, 1.36), (0, 0.02, 1.53)], [0.085, 0.07], 14, ref=(0, 1, 0))

# ---------- steering: the column's cover, the bars, the grips and the throttle ----------
D = (0, math.cos(RAKE), math.sin(RAKE))  # up the column, leaning back towards the rider


def C(t):
    return add(COLUMN_FOOT, mul(D, t))


tube('steering', 'deck teal paint', [C(-0.02), C(0.16)], [(0.09, 0.07), (0.075, 0.06)], 10, ref=(1, 0, 0))
top = C(0.2)
for sx in (-1, 1):
    bar = [add(top, (sx * 0.02, 0, 0)), add(top, (sx * 0.16, 0.012, 0.02)), add(top, (sx * 0.3, 0.03, 0.045)), add(top, (sx * 0.42, 0.04, 0.06))]
    tube('steering', 'bar alloy', bar, 0.013, 8, (0, 1, 0))
    tube('steering', 'grip black rubber', [add(top, (sx * 0.3, 0.03, 0.045)), add(top, (sx * 0.43, 0.04, 0.062))], 0.019, 8, (0, 1, 0))
    obox('steering', 'grip black rubber', add(top, (sx * 0.47, 0.04, 0.062)), (0.008, 0.022, 0.022))  # bar ends
tube('steering', 'mirror black paint', [add(top, (0, -0.03, -0.02)), add(top, (0, 0.04, -0.01))], [(0.06, 0.04), (0.05, 0.035)], 10, (1, 0, 0))  # the bar pad
rod('steering', 'grip black rubber', add(top, (0.26, 0.03, 0.03)), add(top, (0.27, -0.03, 0.1)), 0.009, 6)  # throttle lever, right

# ---------- check its numbers against what was built ----------
lo, hi = [9] * 3, [-9] * 3
for _, _, pos, _ in parts:
    for p in pos:
        for i in range(3):
            lo[i], hi[i] = min(lo[i], p[i]), max(hi[i], p[i])
length, width, centre = hi[2] - lo[2], 2 * max(hi[0], -lo[0]), (hi[2] + lo[2]) / 2
print(f'length {length*1000:.0f} mm, width {width*1000:.0f}, height {hi[1]*1000:.0f} over the water, draft {-lo[1]*1000:.0f}, middle {centre*1000:+.0f}', file=sys.stderr)
assert abs(length - LENGTH) < 0.005, 'off its length'
assert abs(width - WIDTH) < 0.08, 'off its width'
assert abs(centre) < 0.004, 'not centred on its length'

# ---------- write the glb ----------
by_node = {}
for node, mat, pos, idx in parts:
    by_node.setdefault(node, {}).setdefault(mat, []).append((pos, idx))

bin_chunks, views, accessors, materials, meshes = [], [], [], [], []
used = [m for m in MATERIALS if any(m in mats for mats in by_node.values())]
mat_index = {}
for name in used:
    hexcol, metal, rough = MATERIALS[name]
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
    origin, prims = (COLUMN_FOOT if node == 'steering' else (0, 0, 0)), []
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

half_track = 0.3  # the empty wheel nodes' x: a car's left wheels are at negative x
nodes = [
    {'name': 'jetski', 'children': [1, 2, 3, 4, 5, 6], 'extras': {'length': LENGTH, 'width': WIDTH, 'rakeDeg': 25, 'steeringAxis': [round(c, 5) for c in D]}},
    {'name': 'body', 'mesh': mesh_of['body']},
    # at the foot of the column, so turning it about the column's axis turns the bars as on the jetski
    {'name': 'steering', 'translation': list(COLUMN_FOOT), 'mesh': mesh_of['steering']},
    {'name': 'wheel_fl', 'translation': [-half_track, 0, -WHEELBASE / 2]},
    {'name': 'wheel_fr', 'translation': [half_track, 0, -WHEELBASE / 2]},
    {'name': 'wheel_rl', 'translation': [-half_track, 0, REAR_AXLE]},
    {'name': 'wheel_rr', 'translation': [half_track, 0, REAR_AXLE]},
]
doc = {
    'asset': {'version': '2.0', 'generator': 'tools/vehicles/jetski.py'},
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
glb = struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(binary)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(binary), b'BIN\0') + binary
# compressed as the other models are (docs/vehicle-fleet.md, Compression), keeping the names and materials the game reads
with tempfile.TemporaryDirectory() as scratch:
    raw = Path(scratch) / 'jetski.glb'
    raw.write_bytes(glb)
    subprocess.run(['node', str(ROOT / 'node_modules/gltfpack/cli.js'), '-i', str(raw), '-o', str(OUT), '-c', '-kn', '-km', '-vp', '16', '-vn', '10', '-vpf'], check=True)
print(f'{OUT} {OUT.stat().st_size // 1024} kB, {sum(len(i) for *_, i in parts) // 3} triangles', file=sys.stderr)
