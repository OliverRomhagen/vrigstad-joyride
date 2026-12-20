#!/usr/bin/env python3
"""Splits the John Deere 6820's body into a paint mesh and the rest (#1065), so the garage can respray it.

The model came as one mesh with one textured material, its green baked into the texture. This reads it back (gltfpack
decodes the compressed file), sorts the body's triangles by the colour the texture has under them, and writes two meshes:

  body                   the green triangles, with one plain material the game recolours (a `paint_` part, as the cars' are)
  parts_unpainted        a child of body: the black, yellow and grey ones, still on the texture
  wheel_*                untouched

The wheels' meshes and the texture stay as they were. Needs numpy and Pillow (unlike the other scripts here) and `pnpm exec gltfpack`.

It reads only the unsplit model as it came, which is no longer in the tree: the committed jd6820.glb is this script's
output, and the script refuses it. Take the original from the commit that added it (#662), and write to the game's file:

    git show d376c6e6a:src/public/media/vehicles/jd6820.glb > /tmp/jd6820-unsplit.glb
    python3 tools/vehicles/jd6820_split_paint.py /tmp/jd6820-unsplit.glb src/public/media/vehicles/jd6820.glb
"""
import colorsys
import io
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

# #367c2b, the model's John Deere green and the type's first paint (src/game/sim/vehicle-spec.ts), in linear light
PAINT_LINEAR = [0.0369, 0.2016, 0.0242, 1.0]


def run(*args):
    subprocess.run(['pnpm', 'exec', 'gltfpack', *args], check=True, stderr=subprocess.DEVNULL)


def is_green(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in rgb))
    return 80 / 360 <= h <= 170 / 360 and s > 0.35 and v > 0.2


def main(source, target):
    with tempfile.TemporaryDirectory() as tmp:
        plain = os.path.join(tmp, 'plain.gltf')
        run('-i', source, '-o', plain, '-noq', '-kn', '-km', '-vpf')
        j = json.load(open(plain))
        # the indices below (meshes[0] the whole body, materials[0] its texture, nodes[1:] the four wheels) hold only there
        if any(n.get('name') == 'parts_unpainted' for n in j['nodes']):
            sys.exit(f'{source} is already split: give the unsplit model (see the docstring)')
        blob = open(os.path.join(tmp, 'plain.bin'), 'rb').read()

        def view(i):
            v = j['bufferViews'][i]
            return blob[v['byteOffset'] : v['byteOffset'] + v['byteLength']]

        def acc(i):
            a, v = j['accessors'][i], j['bufferViews'][j['accessors'][i]['bufferView']]
            dt = {5126: '<f4', 5123: '<u2'}[a['componentType']]
            n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
            return np.frombuffer(blob, dt, a['count'] * n, v['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, n)

        tex = np.asarray(Image.open(io.BytesIO(view(j['images'][0]['bufferView']))).convert('RGB'))
        t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['extensions']['KHR_texture_transform']
        prim = j['meshes'][0]['primitives'][0]
        pos, nor, uv, idx = (acc(prim['attributes']['POSITION']), acc(prim['attributes']['NORMAL']),
                             acc(prim['attributes']['TEXCOORD_0']), acc(prim['indices']).reshape(-1, 3))
        uv = uv * np.array(t['scale']) + np.array(t['offset'])
        h, w = tex.shape[:2]

        def sample(p):
            return tex[min(h - 1, int(p[1] * h)), min(w - 1, int(p[0] * w))]

        green = []
        for tri in idx:
            c = uv[tri].mean(0)
            pts = [c] + [c + (uv[k] - c) * 0.6 for k in tri]  # the middle, and near each corner, so an edge doesn't decide
            green.append(sum(is_green(sample(p)) for p in pts) >= 3)
        green = np.array(green)
        print(f'body: {green.sum()} green of {len(idx)} triangles', file=sys.stderr)

        def part(mask, with_uv):
            tris = idx[mask]
            used, inv = np.unique(tris, return_inverse=True)
            return pos[used], nor[used], uv_raw[used] if with_uv else None, inv.reshape(-1, 3).astype('<u2')

        uv_raw = acc(prim['attributes']['TEXCOORD_0'])
        out = bytearray()
        views, accs = [], []

        def add(data, target=None, **extra):
            data = np.ascontiguousarray(data)
            while len(out) % 4:
                out.append(0)
            views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': data.nbytes, **({'target': target} if target else {})})
            out.extend(data.tobytes())
            accs.append({'bufferView': len(views) - 1, **extra})
            return len(accs) - 1

        def primitive(p, n, u, ix, material):
            a = {'POSITION': add(p.astype('<f4'), 34962, componentType=5126, count=len(p), type='VEC3',
                                 min=p.min(0).tolist(), max=p.max(0).tolist()),
                 'NORMAL': add(n.astype('<f4'), 34962, componentType=5126, count=len(n), type='VEC3')}
            if u is not None:
                a['TEXCOORD_0'] = add(u.astype('<f4'), 34962, componentType=5126, count=len(u), type='VEC2')
            i = add(ix.reshape(-1), 34963, componentType=5123, count=ix.size, type='SCALAR')
            return {'primitives': [{'attributes': a, 'indices': i, 'material': material}]}

        meshes = [primitive(*part(green, False), 1), primitive(*part(~green, True), 0)]
        # the wheels' four meshes, copied over with their accessors
        for m in j['meshes'][1:]:
            pr = m['primitives'][0]
            a = {k: add(acc(v).astype('<f4'), 34962, componentType=5126, count=j['accessors'][v]['count'],
                        type=j['accessors'][v]['type']) for k, v in pr['attributes'].items()}
            for k, v in pr['attributes'].items():
                if k == 'POSITION':
                    accs[a[k]].update(min=j['accessors'][v]['min'], max=j['accessors'][v]['max'])
            i = add(acc(pr['indices']).reshape(-1), 34963, componentType=5123, count=j['accessors'][pr['indices']]['count'], type='SCALAR')
            meshes.append({'primitives': [{'attributes': a, 'indices': i, 'material': 0}]})

        image = len(views)
        views.append({'buffer': 0, 'byteOffset': (len(out) + 3) // 4 * 4, 'byteLength': len(view(j['images'][0]['bufferView']))})
        while len(out) % 4:
            out.append(0)
        out.extend(view(j['images'][0]['bufferView']))

        nodes = [{'name': 'body', 'mesh': 0, 'children': [5]}] + [
            {**n, 'mesh': i + 2} for i, n in enumerate(j['nodes'][1:])
        ] + [{'name': 'parts_unpainted', 'mesh': 1}]
        wheels = [n for n in range(1, 5)]
        g = {
            'asset': {'version': '2.0'},
            'extensionsUsed': ['KHR_texture_transform'],
            'scene': 0,
            'scenes': [{'nodes': [0, *wheels]}],
            'nodes': nodes,
            'meshes': meshes,
            'materials': [
                j['materials'][0],
                {'name': 'jd6820 paint', 'pbrMetallicRoughness': {'baseColorFactor': PAINT_LINEAR, 'metallicFactor': 0,
                                                                   'roughnessFactor': 0.6}, 'doubleSided': True},
            ],
            'textures': j['textures'],
            'samplers': j.get('samplers', []),
            'images': [{'bufferView': image, 'mimeType': 'image/jpeg'}],
            'accessors': accs,
            'bufferViews': views,
            'buffers': [{'uri': 'split.bin', 'byteLength': len(out)}],
        }
        split = os.path.join(tmp, 'split.gltf')
        json.dump(g, open(split, 'w'))
        open(os.path.join(tmp, 'split.bin'), 'wb').write(out)
        run('-i', split, '-o', target, '-c', '-kn', '-km', '-vpf', '-vt', '12', '-vn', '10')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: jd6820_split_paint.py <unsplit model.glb> <output.glb>')
    main(sys.argv[1], sys.argv[2])
