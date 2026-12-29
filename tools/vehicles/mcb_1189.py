#!/usr/bin/env python3
"""The MCB 1189 cargo moped as the game's glTF: `python3 tools/vehicles/mcb_1189.py <MCB-1189.glb>`.

The source is the Godot export of the procedural model in github.com/AxelTidehorn/open-walking-sim (game/world/flakmoped.gd,
commit cffd711), which faces +Z. This turns it to the game's -Z forward, names its nodes as the vehicle registry does
(`body`, `steering`, `wheel_fl`, `wheel_fr`, `wheel_rl`; `wheel_rr` is an empty node on the rear hub, as on the bike),
gives the head and tail lamps' triangles meshes of their own for the game to light, drops the unused tangents and compresses it with gltfpack into src/public/media/vehicles/mcb-1189.glb. The geometry and
vertex colours are otherwise the source's.
"""

import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/public/media/vehicles/mcb-1189.glb'
NAMES = {'Frame_and_bed': 'body', 'Handlebars': 'steering', 'Wheel_rear': 'wheel_rl',
         'Wheel_front_right': 'wheel_fr', 'Wheel_front_left': 'wheel_fl'}
LAMPS = {'lamp_headlamp': '#f3e8c5', 'lamp_tail_red': '#b4321e'}  # the colour flakmoped.gd paints each, and nothing else


def linear(colour: str):
    srgb = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def split_lamps(gltf: dict, data: bytearray) -> None:
    """Moves the body's triangles of each lamp colour into a mesh of their own, a child of the body."""
    body = next(n for n in gltf['nodes'] if n['name'] == 'body')
    primitive = gltf['meshes'][body['mesh']]['primitives'][0]

    def read(index, form, size):
        accessor = gltf['accessors'][index]
        view = gltf['bufferViews'][accessor['bufferView']]
        start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        stride = view.get('byteStride', size)
        return [struct.unpack_from(form, data, start + i * stride) for i in range(accessor['count'])]

    colours = read(primitive['attributes']['COLOR_0'], '<4f', 16)
    indices = [i for (i,) in read(primitive['indices'], '<H', 2)]
    triangles = [indices[i:i + 3] for i in range(0, len(indices), 3)]

    def add(found):
        flat = [i for triangle in found for i in triangle]
        data.extend(b'\0' * (-len(data) % 4))
        gltf['bufferViews'].append({'buffer': 0, 'byteOffset': len(data), 'byteLength': 2 * len(flat), 'target': 34963})
        data.extend(struct.pack(f'<{len(flat)}H', *flat))
        gltf['accessors'].append({'bufferView': len(gltf['bufferViews']) - 1, 'componentType': 5123,
                                  'count': len(flat), 'type': 'SCALAR'})
        return len(gltf['accessors']) - 1

    for name, colour in LAMPS.items():
        want = linear(colour)
        found = [t for t in triangles if all(max(abs(a - b) for a, b in zip(colours[i], want)) < 0.01 for i in t)]
        if not found:
            sys.exit(f'no triangles of {colour} for {name}')
        triangles = [t for t in triangles if t not in found]
        gltf['meshes'].append({'primitives': [{**primitive, 'indices': add(found)}]})
        body.setdefault('children', []).append(len(gltf['nodes']))
        gltf['nodes'].append({'name': name, 'mesh': len(gltf['meshes']) - 1})
    primitive['indices'] = add(triangles)
    gltf['buffers'][0]['byteLength'] = len(data)


def turn(source: bytes) -> bytes:
    size = struct.unpack_from('<I', source, 12)[0]
    gltf = json.loads(source[20:20 + size])
    data = bytearray(source[28 + size:])
    for mesh in gltf['meshes']:
        for primitive in mesh['primitives']:
            primitive['attributes'].pop('TANGENT', None)
    turned = set()
    for mesh in gltf['meshes']:
        for primitive in mesh['primitives']:
            for name in ('POSITION', 'NORMAL'):
                index = primitive['attributes'][name]
                if index in turned:
                    continue
                turned.add(index)
                accessor = gltf['accessors'][index]
                view = gltf['bufferViews'][accessor['bufferView']]
                start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
                stride = view.get('byteStride', 12)
                for i in range(accessor['count']):  # half a turn about +Y: x and z change sign
                    x, y, z = struct.unpack_from('<3f', data, start + i * stride)
                    struct.pack_into('<3f', data, start + i * stride, -x, y, -z)
                if 'min' in accessor:
                    low, high = accessor['min'], accessor['max']
                    accessor['min'], accessor['max'] = [-high[0], low[1], -high[2]], [-low[0], high[1], -low[2]]
    for node in gltf['nodes']:
        node['name'] = NAMES.get(node['name'], node['name'])
        if 'translation' in node:
            x, y, z = node['translation']
            node['translation'] = [-x, y, -z]
        if 'rotation' in node:  # the same half turn, as a quaternion's [x, y, z, w]
            x, y, z, w = node['rotation']
            node['rotation'] = [-x, y, -z, w]
    rear = next(n for n in gltf['nodes'] if n['name'] == 'wheel_rl')
    gltf['nodes'][0]['children'].append(len(gltf['nodes']))
    gltf['nodes'].append({'name': 'wheel_rr', 'translation': rear['translation']})
    split_lamps(gltf, data)
    data.extend(b'\0' * (-len(data) % 4))
    gltf['buffers'][0]['byteLength'] = len(data)
    text = json.dumps(gltf, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    total = 28 + len(text) + len(data)
    return (struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(text), b'JSON') + text
            + struct.pack('<I4s', len(data), b'BIN\0') + data)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with tempfile.TemporaryDirectory() as scratch:
        turned = Path(scratch) / 'mcb-1189.glb'
        turned.write_bytes(turn(Path(sys.argv[1]).read_bytes()))
        subprocess.run(['node', str(ROOT / 'node_modules/gltfpack/cli.js'), '-i', str(turned), '-o', str(OUT),
                        '-c', '-kn', '-km', '-vp', '16', '-vn', '10', '-vpf'], check=True)
    print(f'{OUT.name}: {OUT.stat().st_size} bytes')
