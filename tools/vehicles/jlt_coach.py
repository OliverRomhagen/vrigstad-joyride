#!/usr/bin/env python3
"""The JLT regional coach as the game's glTF: `python3 tools/vehicles/jlt_coach.py <jonkoping_coach.glb>`.

The source is game/assets/buses/jonkoping_coach.glb in github.com/AxelTidehorn/open-walking-sim (commit d4fdc31, made by
its game/tools/regional_buses.py), which faces +Z. This turns it to the game's -Z forward, names its nodes as the vehicle
registry does (the third axle's wheels are `wheel_tl` and `wheel_tr`), gives the lamps' triangles meshes of their own for
the game to light, writes the line on the blank destination boards (the source's Board_* nodes, +Z out and +Y up) and
compresses it with gltfpack into src/public/media/vehicles/jlt-coach.glb. The geometry and vertex colours are otherwise
the source's.
"""

import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/public/media/vehicles/jlt-coach.glb'
WHEELS = {'Wheel_1_L': 'wheel_fl', 'Wheel_1_R': 'wheel_fr', 'Wheel_2_L': 'wheel_rl', 'Wheel_2_R': 'wheel_rr',
          'Wheel_3_L': 'wheel_tl', 'Wheel_3_R': 'wheel_tr'}
LINE, CITY = '364', 'SÄVSJÖ'  # the line through Vrigstad (#194)
LED = 'ffbf52'
# five columns by seven rows, as in the source's regional_buses.py (the 6 is added here)
FONT = {
    '3': [30, 1, 1, 14, 1, 1, 30], '4': [2, 6, 10, 18, 31, 2, 2], '6': [14, 16, 16, 30, 17, 17, 14],
    'S': [15, 16, 16, 14, 1, 1, 30], 'Ä': [10, 0, 14, 17, 31, 17, 17], 'V': [17, 17, 17, 17, 17, 10, 4],
    'J': [7, 2, 2, 2, 2, 18, 12], 'Ö': [10, 0, 14, 17, 17, 17, 14],
}
# each board's texts: the text, the middle of it along the board and the size of a dot (m)
BOARDS = {'Board_F': [(LINE, -0.764, 0.037), (CITY, 0.329, 0.033)], 'Board_B': [(LINE, 0, 0.039)],
          'Board_L': [(LINE, 0, 0.033)], 'Board_R': [(LINE, 0, 0.033)]}
NOSE_M = 7  # a lamp's middle is further out than this from the bus's own, which a door's handrail and sign aren't
FORMATS = {5121: ('B', 255), 5123: ('H', 65535), 5125: ('I', 1), 5126: ('f', 1)}
SIZES = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}


def linear(colour: str):
    srgb = [v / 255 for v in bytes.fromhex(colour)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


WHITE, DAY, RED, LIGHT, AMBER = map(linear, ('fff9dd', 'd4eef4', 'ee303d', 'd8dedb', 'ff9927'))


def lamp_of(colour, x, y, z):
    """The lamp mesh a source triangle of this colour, with its middle at (x, y, z), belongs to, or None."""
    def is_(want):
        return max(abs(a - b) for a, b in zip(colour, want)) < 0.004
    if z > NOSE_M and (is_(WHITE) or is_(DAY)) and abs(x) > 0.6:
        return 'lamp_head'
    if z < -NOSE_M and is_(RED):
        return 'lamp_rear_red'
    if z < -NOSE_M and is_(LIGHT) and abs(x) > 0.9 and 0.8 < y < 1:  # not the number plate or the roof
        return 'lamp_reverse'
    if abs(z) > NOSE_M and is_(AMBER):
        return 'lamp_indicator'
    return None


def read(gltf, data, index):
    accessor = gltf['accessors'][index]
    view = gltf['bufferViews'][accessor['bufferView']]
    form, scale = FORMATS[accessor['componentType']]
    form = '<' + form * SIZES[accessor['type']]
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    stride = view.get('byteStride', struct.calcsize(form))
    if not accessor.get('normalized'):
        scale = 1
    return [tuple(v / scale for v in struct.unpack_from(form, data, start + i * stride)) if scale != 1
            else struct.unpack_from(form, data, start + i * stride) for i in range(accessor['count'])]


def triangles(gltf, data, mesh):
    """The mesh's triangles, each three (position, normal, colour) corners."""
    primitive = gltf['meshes'][mesh]['primitives'][0]
    columns = [read(gltf, data, primitive['attributes'][name]) for name in ('POSITION', 'NORMAL', 'COLOR_0')]
    corners = [(p, n, c[:3]) for p, n, c in zip(*columns)]
    order = [i for (i,) in read(gltf, data, primitive['indices'])]
    return [tuple(corners[i] for i in order[k:k + 3]) for k in range(0, len(order), 3)]


def rotate(q, v):
    x, y, z, w = q
    tx, ty, tz = 2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])
    return (v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx)


def lettering(board):
    """The board's texts as triangles in the source's frame: a quad for each run of lit dots in a row."""
    found, colour = [], linear(LED)
    normal = rotate(board['rotation'], (0, 0, 1))

    def corner(x, y):
        p = rotate(board['rotation'], (x, y, 0))
        return (tuple(a + b for a, b in zip(p, board['translation'])), normal, colour)

    for text, middle, dot in BOARDS[board['name']]:
        left = middle - (len(text) * 6 - 1) * dot / 2
        for k, char in enumerate(text):
            for row, bits in enumerate(FONT[char]):
                lit = [j for j in range(5) if (bits << j) & 16]
                for start in [j for j in lit if j - 1 not in lit]:
                    end = start
                    while end in lit:
                        end += 1
                    x0, x1 = (left + (k * 6 + j) * dot for j in (start, end))
                    y0, y1 = (2.5 - row) * dot, (3.5 - row) * dot
                    a, b, c, d = corner(x0, y0), corner(x1, y0), corner(x1, y1), corner(x0, y1)
                    found += [(a, b, c), (a, c, d)]
    return found


def convert(source: bytes) -> bytes:
    size = struct.unpack_from('<I', source, 12)[0]
    gltf, data = json.loads(source[20:20 + size]), source[28 + size:]
    nodes = {n['name']: n for n in gltf['nodes']}
    parts = {'body': []}
    for triangle in triangles(gltf, data, nodes['Body']['mesh']):
        middle = [sum(corner[0][i] for corner in triangle) / 3 for i in range(3)]
        parts.setdefault(lamp_of(triangle[0][2], *middle) or 'body', []).append(triangle)
    if len(parts) != 5:
        sys.exit(f'lamps missing: found only {sorted(parts)}')
    for name in BOARDS:
        parts['body'] += lettering(nodes[name])
    parts['wheel'] = triangles(gltf, data, nodes['Wheel_1_L']['mesh'])

    out = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'materials': gltf['materials'],
           'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': []}
    buffer = bytearray()
    for found in parts.values():
        corners = {}  # each different corner once
        order = [corners.setdefault(corner, len(corners)) for triangle in found for corner in triangle]
        # half a turn about +Y: x and z change sign
        turned = [[(-x, y, -z) for x, y, z in column] for column in list(zip(*corners))[:2]]
        columns = [(turned[0], 'VEC3'), (turned[1], 'VEC3'), ([c[2] for c in corners], 'VEC3'), ([(i,) for i in order], 'SCALAR')]
        first = len(out['accessors'])
        for values, kind in columns:
            indices = kind == 'SCALAR'
            packed = b''.join(struct.pack('<' + ('I' if indices else 'f') * SIZES[kind], *v) for v in values)
            out['bufferViews'].append({'buffer': 0, 'byteOffset': len(buffer), 'byteLength': len(packed)})
            out['accessors'].append({'bufferView': len(out['bufferViews']) - 1, 'componentType': 5125 if indices else 5126,
                                     'count': len(values), 'type': kind})
            buffer += packed
        out['accessors'][first] |= {'min': [min(c) for c in zip(*turned[0])], 'max': [max(c) for c in zip(*turned[0])]}
        out['meshes'].append({'primitives': [{'attributes': {'POSITION': first, 'NORMAL': first + 1, 'COLOR_0': first + 2},
                                              'indices': first + 3, 'material': 0}]})
    out['nodes'] = [{'name': 'jlt-coach', 'children': [1, *range(6, 12)]}, {'name': 'body', 'mesh': 0, 'children': [2, 3, 4, 5]}]
    out['nodes'] += [{'name': name, 'mesh': i} for i, name in enumerate(parts) if name not in ('body', 'wheel')]
    for name, ours in WHEELS.items():
        x, y, z = nodes[name]['translation']
        out['nodes'].append({'name': ours, 'mesh': 5, 'translation': [-x, y, -z]})
    out['buffers'] = [{'byteLength': len(buffer)}]
    text = json.dumps(out, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    return (struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(buffer)) + struct.pack('<I4s', len(text), b'JSON') + text
            + struct.pack('<I4s', len(buffer), b'BIN\0') + buffer)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with tempfile.TemporaryDirectory() as scratch:
        converted = Path(scratch) / 'jlt-coach.glb'
        converted.write_bytes(convert(Path(sys.argv[1]).read_bytes()))
        # 16-bit colours: the black trim is a few thousandths in linear light, which 8 bits round off
        subprocess.run(['node', str(ROOT / 'node_modules/gltfpack/cli.js'), '-i', str(converted), '-o', str(OUT),
                        '-c', '-kn', '-km', '-vp', '16', '-vn', '10', '-vc', '16', '-vpf'], check=True)
    print(f'{OUT.name}: {OUT.stat().st_size} bytes')
