#!/usr/bin/env python3
"""The MCB 1189 cargo moped as the game's glTF: `python3 tools/vehicles/mcb_1189.py <MCB-1189.glb>`.

The source is the Godot export of the procedural model in github.com/AxelTidehorn/open-walking-sim (game/world/flakmoped.gd,
commit cffd711), which faces +Z. This turns it to the game's -Z forward, names its nodes as the vehicle registry does
(`body`, `steering`, `wheel_fl`, `wheel_fr`, `wheel_rl`; `wheel_rr` is an empty node on the rear hub, as on the bike),
drops the unused tangents and compresses it with gltfpack into src/public/media/vehicles/mcb-1189.glb. The geometry and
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
    rear = next(n for n in gltf['nodes'] if n['name'] == 'wheel_rl')
    gltf['nodes'][0]['children'].append(len(gltf['nodes']))
    gltf['nodes'].append({'name': 'wheel_rr', 'translation': rear['translation']})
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
