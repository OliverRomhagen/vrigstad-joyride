# Wagge, the tall raggare, modelled in Blender for the gritty look (docs/plans/npc-drafts/gritty-people.html): a first
# try at a person imported like the cars, on his own, before any shared skeleton. Not decided, not in the game.
#
# The body is one continuous mesh grown from a stick figure by the Skin modifier and smoothed, so there are no seams
# between parts; the stick figure is also his skeleton. The jacket is a shell over the torso, the quiff and the fox
# tail are metaballs, and the small parts (glasses, buckle, fälgkors) are simple solids. Every face is painted in its
# corners with a paint's number in COLOR_0's red (number / 255), and the paints themselves (colour, shade, grime,
# gloss, scratches, grain, mud, stain) go in the object's extras (its node in the glTF) as `palette`, with his stains as `stains`: the gritty
# material reads the number and looks the rest up. gltfpack keeps a colour and extras, where it drops custom
# attributes. Run headless, then compress as the cars are:
#   blender -b -P docs/plans/npc-drafts/blender/wagge.py -- /tmp/wagge.glb
#   npx gltfpack -i /tmp/wagge.glb -o docs/plans/npc-drafts/wagge.glb -cc -ke -vpf
# -vpf keeps the positions in metres: the material reads its noise and stains from them
# Coordinates below are written as the game's (x right, y up, z forward, metres) and turned into Blender's here.
import json
import sys

import bmesh
import bpy
from mathutils import Vector


def B(x, y, z):
    """The game's x, y up, z forward, as Blender's x, -y forward, z up (the glTF exporter turns it back)."""
    return Vector((x, -z, y))


def hexc(h):
    """sRGB hex as written: the gritty material uses colours as written."""
    h = h.lstrip('#')
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


# ---------- the paints (as gritty-people.ts) ----------
class Paint:
    count = 0
    every = []

    def __init__(self, color, shadow='#5d5470', grime=0.3, gloss=0, scratch=0, speckle=0, mud=0, stain=0):
        Paint.count += 1
        self.id = Paint.count
        self.color, self.shadow = hexc(color), hexc(shadow)
        self.look = (grime, gloss, scratch, speckle)
        self.mud, self.stain = mud, stain
        Paint.every.append(self)

    def as_json(self):
        return {
            'color': self.color,
            'shadow': self.shadow,
            'grime': self.look[0],
            'gloss': self.look[1],
            'scratch': self.look[2],
            'speckle': self.look[3],
            'mud': self.mud,
            'stain': self.stain,
        }


SKIN = Paint('#c99677', '#7a5a6a', grime=0.1)
STUBBLE = Paint('#a27c68', '#6a4f5c', grime=0.05, speckle=0.9)
HAIR = Paint('#1f1a17', '#6b6a80', grime=0, gloss=0.7)
TEE = Paint('#ddd3bd', '#8a7f99', grime=0.25, stain=1)
LEATHER = Paint('#3a3330', '#5f5876', grime=0.1, gloss=0.5, speckle=0.2)
LEATHER_WORN = Paint('#3a3330', '#5f5876', grime=0.1, gloss=0.5, scratch=-0.5, speckle=0.2)
DENIM = Paint('#4a6385', '#4f4d72', grime=0.4, mud=0.35, speckle=0.5, stain=2)
CUFF = Paint('#8fa3bd', '#5c5a80', grime=0.3, mud=0.5)
BOOT = Paint('#2e2826', '#5a5470', grime=0.2, mud=0.8, gloss=0.6, scratch=-0.6)
SOLE = Paint('#e6dcc4', grime=0.4, mud=1)
BELT = Paint('#262020', grime=0.1, gloss=0.4)
CHROME = Paint('#b7bcc0', '#55556a', grime=0.3, gloss=1, scratch=0.6)
RUST = Paint('#a24e27', '#5e4058', grime=0.2, speckle=0.6)
FUR_TIP = Paint('#e2d5bb', grime=0.3, speckle=0.6)
LENS = Paint('#24252c', '#33334a', grime=0, gloss=1)
LENS_CRACKED = Paint('#4a4d58', '#33334a', grime=0, gloss=1)
MOUTH = Paint('#5a352c', grime=0)
INK = Paint('#16110e', grime=0)


def paint_faces(obj, paint_of_face):
    """Writes each face's paint into its corners. `paint_of_face(centre)` gets the face's centre in game space."""
    me = obj.data
    if 'Col' in me.attributes:  # a shell copied from the body brings the body's
        me.attributes.remove(me.attributes['Col'])
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    mw = obj.matrix_world
    for poly in me.polygons:
        c = mw @ poly.center
        p = paint_of_face(Vector((c.x, c.z, -c.y)))
        for li in poly.loop_indices:
            col.data[li].color = (p.id / 255, 0, 0, 1)


def painted(obj, paint):
    paint_faces(obj, lambda _c: paint)
    return obj


# ---------- the scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
coll = bpy.context.scene.collection


def link(obj):
    coll.objects.link(obj)
    return obj


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new(name, me))


def select_only(obj):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_all(obj):
    select_only(obj)
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---------- the body: a stick figure the Skin modifier grows ----------
# name: (position, radius across, radius front to back, parent). The radii make the inverted triangle: a narrow
# waist, a wide chest; his weight on his left leg, the right a little out; the right arm hanging with the fälgkors,
# the left thumb hooked in his belt.
J = {
    'hips': ((0, 0.95, 0), 0.165, 0.125, None),
    'waist': ((0, 1.1, 0), 0.15, 0.11, 'hips'),
    'chest': ((0, 1.33, 0.01), 0.2, 0.125, 'waist'),
    'upper-chest': ((0, 1.45, 0), 0.17, 0.11, 'chest'),
    'neck': ((0.005, 1.58, 0.01), 0.062, 0.062, 'upper-chest'),
    'jaw': ((0.01, 1.7, 0.03), 0.092, 0.088, 'neck'),  # a lantern jaw
    'skull': ((0.01, 1.79, 0.015), 0.106, 0.11, 'jaw'),
    'crown': ((0.01, 1.86, 0.0), 0.075, 0.08, 'skull'),
    'thigh.L': ((0.1, 0.9, 0), 0.09, 0.09, 'hips'),
    'knee.L': ((0.115, 0.54, 0.025), 0.064, 0.064, 'thigh.L'),
    'ankle.L': ((0.12, 0.13, 0), 0.05, 0.05, 'knee.L'),
    'toe.L': ((0.125, 0.06, 0.15), 0.045, 0.05, 'ankle.L'),
    'thigh.R': ((-0.1, 0.9, 0), 0.09, 0.09, 'hips'),
    'knee.R': ((-0.145, 0.54, 0.025), 0.064, 0.064, 'thigh.R'),
    'ankle.R': ((-0.168, 0.13, 0), 0.05, 0.05, 'knee.R'),
    'toe.R': ((-0.185, 0.06, 0.15), 0.045, 0.05, 'ankle.R'),
    'shoulder.L': ((0.24, 1.46, -0.01), 0.075, 0.075, 'upper-chest'),
    'elbow.L': ((0.37, 1.2, -0.08), 0.052, 0.052, 'shoulder.L'),
    'wrist.L': ((0.2, 1.03, 0.12), 0.036, 0.03, 'elbow.L'),
    'hand.L': ((0.165, 0.975, 0.15), 0.05, 0.03, 'wrist.L'),
    'shoulder.R': ((-0.24, 1.46, -0.01), 0.075, 0.075, 'upper-chest'),
    'elbow.R': ((-0.31, 1.17, -0.02), 0.052, 0.052, 'shoulder.R'),
    'wrist.R': ((-0.335, 0.94, 0.03), 0.036, 0.03, 'elbow.R'),
    'fist.R': ((-0.34, 0.87, 0.035), 0.056, 0.052, 'wrist.R'),
}
names = list(J)
bm = bmesh.new()
verts = {n: bm.verts.new(B(*J[n][0])) for n in names}
for n, (_p, _rx, _ry, parent) in J.items():
    if parent:
        bm.edges.new((verts[parent], verts[n]))
body = mesh_obj('body', bm)
skin = body.modifiers.new('Skin', 'SKIN')
skin.use_smooth_shade = True
for i, n in enumerate(names):
    sv = body.data.skin_vertices[0].data[i]
    sv.radius = (J[n][1], J[n][2])
    sv.use_root = n == 'hips'
# the skeleton from the same stick figure, before the skin is applied
select_only(body)
bpy.ops.object.skin_armature_create(modifier='Skin')
rig = bpy.context.view_layer.objects.active
rig.name = 'wagge-rig'
select_only(body)
body.modifiers.remove(body.modifiers['Armature']) if 'Armature' in body.modifiers else None
sub = body.modifiers.new('Smooth', 'SUBSURF')
sub.levels = 1
apply_all(body)


def body_paint(c):
    x, y, z = c
    arm = abs(x) > 0.2 and y > 0.9
    if y > 1.66 or (y > 1.55 and abs(x) < 0.09):  # the head and neck
        if y < 1.73 and z > -0.02 and y > 1.62:
            return STUBBLE
        return SKIN
    if arm:
        return LEATHER if y > 1.25 and abs(x) < 0.34 and not (x > 0 and y < 1.25) else SKIN
    if y > 1.0:
        return TEE
    if y < 0.035:
        return SOLE
    if y < 0.17:
        return BOOT
    return DENIM


# the forearms bare, the upper arms in the sleeves: by distance along each arm from the shoulder to the elbow
def arm_paint(c):
    x, y, z = c
    for side in ('L', 'R'):
        s, e, w = (Vector(J[f'{j}.{side}'][0]) for j in ('shoulder', 'elbow', 'wrist'))
        p = Vector((x, y, z))
        seg = e - s
        t = max(0, min(1, (p - s).dot(seg) / seg.length_squared))
        if (p - (s + seg * t)).length < 0.11 and t < 0.92:
            return LEATHER
        seg2 = (Vector(J[f'{"hand" if side == "L" else "fist"}.{side}'][0])) - e
        t2 = max(0, min(1, (p - e).dot(seg2) / seg2.length_squared))
        if (p - (e + seg2 * t2)).length < 0.09:
            return SKIN
    return None


paint_faces(body, lambda c: arm_paint(c) or body_paint(c))
parts = [body]

# ---------- the jacket: a cropped shell over the chest, open in front, collar up ----------
bm = bmesh.new()
bm.from_mesh(body.data)
keep = []
for f in bm.faces:
    c = f.calc_center_median()
    x, y, z = c.x, c.z, -c.y
    on_torso = 1.13 < y < 1.6 and abs(x) < 0.27
    if on_torso and not (z > 0.03 and abs(x) < 0.085) and not (y > 1.52 and abs(x) < 0.07 and z > 0):
        keep.append(f)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
for v in bm.verts:
    v.co += v.normal * 0.022
jacket = mesh_obj('jacket', bm)
sol = jacket.modifiers.new('Thick', 'SOLIDIFY')
sol.thickness = 0.012
apply_all(jacket)


def jacket_paint(c):
    x, y, z = c
    # worn through to the grain where it creases: the shoulders' tops
    return LEATHER_WORN if y > 1.44 and abs(x) > 0.15 else LEATHER


paint_faces(jacket, jacket_paint)
parts.append(jacket)


# ---------- solids ----------
def box(name, size, at, paint, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector((size[0], size[2], size[1])), verts=bm.verts)
    o = mesh_obj(name, bm)
    o.location = B(*at)
    o.rotation_euler = (rot[0], -rot[2], rot[1])
    if bevel:
        bv = o.modifiers.new('Bevel', 'BEVEL')
        bv.width = bevel
        bv.segments = 2
        apply_all(o)
    painted(o, paint)
    parts.append(o)
    return o


def sphere(name, r, at, scale, paint, segs=(12, 8)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs[0], v_segments=segs[1], radius=r)
    o = mesh_obj(name, bm)
    o.location = B(*at)
    o.scale = (scale[0], scale[2], scale[1])
    for p in o.data.polygons:
        p.use_smooth = True
    painted(o, paint)
    parts.append(o)
    return o


def rod(name, a, b, r, paint, segs=6):
    a, b = B(*a), B(*b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=(b - a).length)
    o = mesh_obj(name, bm)
    o.location = (a + b) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    painted(o, paint)
    parts.append(o)
    return o


def ring(name, y, r, h, at_xz, paint, scale_z=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=14, radius1=r, radius2=r, depth=h)
    o = mesh_obj(name, bm)
    o.location = B(at_xz[0], y, at_xz[1])
    o.scale = (1, scale_z, 1)
    sol = o.modifiers.new('Thick', 'SOLIDIFY')
    sol.thickness = 0.01
    apply_all(o)
    for p in o.data.polygons:
        p.use_smooth = True
    painted(o, paint)
    parts.append(o)
    return o


def blobs(name, balls, paint, resolution=0.018):
    """Metaballs, melted into one smooth shape and turned into a mesh: the quiff, the fox tail."""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = resolution
    mb.render_resolution = resolution
    o = link(bpy.data.objects.new(name, mb))
    for at, r, scale in balls:
        e = mb.elements.new()
        e.co = B(*at)
        e.radius = r
        e.type = 'ELLIPSOID'
        e.size_x, e.size_y, e.size_z = scale[0], scale[2], scale[1]
    bpy.context.view_layer.update()
    select_only(o)
    bpy.ops.object.convert(target='MESH')
    m = bpy.context.view_layer.objects.active
    for p in m.data.polygons:
        p.use_smooth = True
    painted(m, paint)
    parts.append(m)
    return m


# the turn-ups and the belt
for x in (0.12, -0.168):
    ring('cuff', 0.215, 0.062, 0.06, (x, 0), CUFF)
ring('belt', 0.995, 0.172, 0.045, (0, 0), BELT, scale_z=0.76)
box('buckle', (0.09, 0.065, 0.02), (0.005, 1.0, 0.128), CHROME, bevel=0.006)
# the boots: a foot with a rounded toe, and the soles stepping out, so they ink
for x in (0.12, -0.168):
    box('boot', (0.11, 0.085, 0.25), (x, 0.06, 0.05), BOOT, rot=(0, 0.12 if x > 0 else -0.12, 0), bevel=0.03)
for x in (0.12, -0.168):
    box('sole', (0.12, 0.025, 0.29), (x + (0.004 if x > 0 else -0.01), 0.0125, 0.06), SOLE, rot=(0, 0.12 if x > 0 else -0.12, 0))

# the head: nose broken once, ears, the aviators (the left lens cracked), brows (the right one cocked), the smirk,
# sideburns
H = Vector((0.01, 1.75, 0.02))
box('nose', (0.032, 0.062, 0.04), (0.016, 1.775, 0.122), SKIN, rot=(-0.25, 0, 0.12), bevel=0.01)
for s in (-1, 1):
    sphere('ear', 0.026, (0.01 + s * 0.1, 1.775, 0.0), (0.45, 1.1, 0.8), SKIN, (8, 6))
    lens = sphere('lens', 0.035, (0.01 + s * 0.042, 1.795, 0.112), (1.05, 0.82, 0.32), LENS_CRACKED if s > 0 else LENS, (10, 6))
    lens.rotation_euler = (0, 0, s * 0.18)
    box('sideburn', (0.02, 0.075, 0.035), (0.01 + s * 0.092, 1.76, 0.04), HAIR)
box('bridge', (0.15, 0.008, 0.01), (0.01, 1.82, 0.12), CHROME)
box('brow', (0.05, 0.014, 0.02), (-0.032, 1.838, 0.113), HAIR, rot=(0, 0, 0.12))
box('brow', (0.05, 0.014, 0.02), (0.055, 1.85, 0.11), HAIR, rot=(0, 0, 0.3))
box('mouth', (0.056, 0.01, 0.012), (0.022, 1.705, 0.118), MOUTH, rot=(0, 0, 0.16))
# the quiff: greased flat over the back, swept up and forward to a hook over his face, melted into one
blobs(
    'quiff',
    [
        ((0.01, 1.81, -0.04), 0.165, (1.0, 0.85, 1.0)),  # greased flat over the back of the skull
        ((0.01, 1.87, 0.02), 0.14, (0.95, 0.8, 1.15)),
        ((0.012, 1.93, 0.08), 0.12, (0.85, 0.8, 1.2)),  # rising as it goes forward
        ((0.014, 1.955, 0.14), 0.1, (0.8, 0.75, 1.1)),
        ((0.016, 1.93, 0.19), 0.07, (0.75, 0.95, 0.8)),  # the hook, out past his brow and curling down
    ],
    HAIR,
)
# the fox tail off his belt at the back, rust with a pale tip, and the fox on the jacket's back, raised so it inks
blobs(
    'fox-tail',
    [
        ((0.12, 0.95, -0.15), 0.05, (1, 1, 1)),
        ((0.125, 0.86, -0.158), 0.07, (1, 1.4, 1)),
        ((0.132, 0.76, -0.166), 0.075, (1, 1.4, 1)),
        ((0.138, 0.68, -0.172), 0.06, (1, 1.2, 1)),
    ],
    RUST,
)
sphere('fur-tip', 0.03, (0.14, 0.645, -0.175), (1, 1.4, 1), FUR_TIP, (8, 6))
fox = [(0, -0.13), (0.13, 0.015), (0.12, 0.13), (0.055, 0.055), (-0.055, 0.055), (-0.12, 0.13), (-0.13, 0.015)]
bm = bmesh.new()
face = bm.faces.new([bm.verts.new(B(px, 1.33 + py, -0.172)) for px, py in fox])
ext = bmesh.ops.extrude_face_region(bm, geom=[face])
bmesh.ops.translate(bm, vec=B(0, 0, -0.015), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
parts.append(painted(mesh_obj('fox', bm), RUST))
for s in (-1, 1):
    box('fox-eye', (0.035, 0.016, 0.006), (s * 0.042, 1.35, -0.19), INK)
# the wallet chain: a loop of chrome off his hip
pts = [(-0.13, 0.99, 0.1), (-0.19, 0.86, 0.06), (-0.2, 0.85, -0.04), (-0.15, 0.93, -0.12)]
for a, b in zip(pts, pts[1:]):
    rod('chain', a, b, 0.007, CHROME, 4)
# the fälgkors swinging below his right fist: 25 mm rods, sockets at the ends
c = (-0.345, 0.66, 0.04)
for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
    end = (c[0] + dx * 0.2, c[1] + dy * 0.2, c[2])
    rod('brace', c, end, 0.0125, CHROME)
    rod('socket', end, (end[0] + dx * 0.045, end[1] + dy * 0.045, end[2]), 0.022, CHROME)

# ---------- one mesh, bound to the skeleton ----------
select_only(parts[0])
for p in parts:
    p.select_set(True)
bpy.ops.object.join()
wagge = bpy.context.view_layer.objects.active
wagge.name = 'wagge'
# each vertex follows the nearest bone, rigidly: the glasses go with the head, the fälgkors with the fist. Smooth
# weights are for the shared skeleton, later
bones = [(b.name, rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones]
wagge.vertex_groups.clear()  # the Skin modifier's own weights, which blend several bones
groups = {n: wagge.vertex_groups.new(name=n) for n, _h, _t in bones}
for v in wagge.data.vertices:
    p = wagge.matrix_world @ v.co
    best, dist = None, 1e9
    for n, h, t in bones:
        seg = t - h
        u = max(0, min(1, (p - h).dot(seg) / max(seg.length_squared, 1e-9)))
        d = (p - (h + seg * u)).length
        if d < dist:
            best, dist = n, d
    groups[best].add([v.index], 1.0, 'REPLACE')
mod = wagge.modifiers.new('Armature', 'ARMATURE')
mod.object = rig
wagge.parent = rig

# a material, so the exporter writes the corners' colour as COLOR_0; the page replaces it with the gritty one
mat = bpy.data.materials.new('gritty')
wagge.data.materials.clear()
wagge.data.materials.append(mat)
wagge.data.color_attributes.active_color = wagge.data.color_attributes['Col']

# the palette, in paint number order from 1, and the stains, in his own space (the game's axes)
wagge['palette'] = json.dumps([p.as_json() for p in Paint.every])
wagge['stains'] = json.dumps(
    [
        {'at': [0.05, 1.13, 0.115], 'radius': 0.08, 'color': '#4a3a2a', 'group': 1},  # a palm wiped on the belly
        {'at': [-0.145, 0.54, 0.085], 'radius': 0.065, 'color': '#8ea2bb', 'group': 2},  # knees worn pale
        {'at': [0.115, 0.54, 0.085], 'radius': 0.065, 'color': '#8ea2bb', 'group': 2},
    ]
)

tris = sum(len(p.vertices) - 2 for p in wagge.data.polygons)
print(f'wagge: {tris} triangles, {len(rig.data.bones)} bones')

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'wagge.glb'
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_skins=True,
    export_attributes=False,
    export_extras=True,
    export_vertex_color='ACTIVE',
    export_normals=True,
    export_texcoords=False,
    export_materials='EXPORT',
    export_animations=False,
)
bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb', '.blend'))
