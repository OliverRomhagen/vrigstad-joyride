# What the people modelled in Blender for the gritty look share (wagge.py, conny.py, epa_girl.py, epa_kid.py): their
# paints, the stick figure the Skin modifier grows a body from (and makes the skeleton of), the simple solids,
# metaballs, and the export. Not decided, not in the game.
#
# Every face is painted in its corners with a paint's number in COLOR_0's red (number / 255), and the paints
# themselves (colour, shade, grime, gloss, scratches, grain, mud, stain) go in the object's extras (its node in the
# glTF) as `palette`, with the person's stains as `stains`: the gritty material (gritty-look.ts, paintModel) reads the
# number and looks the rest up. gltfpack keeps a colour and a node's extras, where it drops custom attributes.
# Coordinates are written as the game's (x right, y up, z forward, metres) and turned into Blender's here.
import json
import math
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


class Paint:
    every = []

    def __init__(self, color, shadow='#5d5470', grime=0.3, gloss=0, scratch=0, speckle=0, mud=0, stain=0):
        Paint.every.append(self)
        self.id = len(Paint.every)
        self.color, self.shadow = hexc(color), hexc(shadow)
        self.look = (grime, gloss, scratch, speckle)
        self.mud, self.stain = mud, stain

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


# --armed after the output path builds the person holding their weapon
ARMED = '--armed' in sys.argv

# ---------- the scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = []


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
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


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


# ---------- the body ----------
def skin_body(joints, root, subsurf=1):
    """
    A body grown by the Skin modifier from a stick figure, and the skeleton made from the same figure. `joints` maps a
    name to (position, radius across, radius front to back, parent's name or None). Returns (body, rig).
    """
    names = list(joints)
    bm = bmesh.new()
    verts = {n: bm.verts.new(B(*joints[n][0])) for n in names}
    for n, (_p, _rx, _ry, parent) in joints.items():
        if parent:
            bm.edges.new((verts[parent], verts[n]))
    body = mesh_obj('body', bm)
    skin = body.modifiers.new('Skin', 'SKIN')
    skin.use_smooth_shade = True
    for i, n in enumerate(names):
        sv = body.data.skin_vertices[0].data[i]
        sv.radius = (joints[n][1], joints[n][2])
        sv.use_root = n == root
    select_only(body)
    bpy.ops.object.skin_armature_create(modifier='Skin')
    rig = bpy.context.view_layer.objects.active
    select_only(body)
    if 'Armature' in body.modifiers:
        body.modifiers.remove(body.modifiers['Armature'])
    if subsurf:
        body.modifiers.new('Smooth', 'SUBSURF').levels = subsurf
    apply_all(body)
    parts.append(body)
    return body, rig


def shell(source, keep, offset, thickness, name='shell'):
    """A garment over the body: the source's faces that `keep(centre)` keeps, pushed out and given a thickness."""
    bm = bmesh.new()
    bm.from_mesh(source.data)
    drop = []
    for f in bm.faces:
        c = f.calc_center_median()
        if not keep(Vector((c.x, c.z, -c.y))):
            drop.append(f)
    bmesh.ops.delete(bm, geom=drop, context='FACES')
    for v in bm.verts:
        v.co += v.normal * offset
    o = mesh_obj(name, bm)
    o.modifiers.new('Thick', 'SOLIDIFY').thickness = thickness
    apply_all(o)
    parts.append(o)
    return o


def near_segment(p, a, b, r):
    """Whether p lies within r of the segment from a to b, and how far along it (0 to 1)."""
    p, a, b = Vector(p), Vector(a), Vector(b)
    seg = b - a
    t = max(0, min(1, (p - a).dot(seg) / max(seg.length_squared, 1e-9)))
    return (p - (a + seg * t)).length < r, t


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
    o = smooth(mesh_obj(name, bm))
    o.location = B(*at)
    o.scale = (scale[0], scale[2], scale[1])
    painted(o, paint)
    parts.append(o)
    return o


def rod(name, a, b, r, paint, segs=6, r_end=None):
    """A cylinder (a cone, with r_end) from a to b, radius r at a."""
    a, b = B(*a), B(*b)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r_end is None else r_end, depth=(b - a).length
    )
    o = mesh_obj(name, bm)
    o.location = (a + b) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    painted(o, paint)
    parts.append(o)
    return o


def ring(name, y, r, h, at_xz, paint, scale_z=1.0, segments=14):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=segments, radius1=r, radius2=r, depth=h)
    o = mesh_obj(name, bm)
    o.location = B(at_xz[0], y, at_xz[1])
    o.scale = (1, scale_z, 1)
    o.modifiers.new('Thick', 'SOLIDIFY').thickness = 0.01
    apply_all(o)
    smooth(o)
    painted(o, paint)
    parts.append(o)
    return o


def blobs(name, balls, paint, resolution=0.018, paint_of_face=None):
    """
    Metaballs, melted into one smooth shape and turned into a mesh: a quiff, a tail, a puffer. A metaball's surface lies
    well inside its radius, at about 0.6 of it. `balls` is a list of (position, radius, scale).
    """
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
    m = smooth(bpy.context.view_layer.objects.active)
    paint_faces(m, paint_of_face) if paint_of_face else painted(m, paint)
    parts.append(m)
    return m


def plate(name, outline, y0, z, depth, paint, x0=0.0, side=False):
    """
    A flat shape (outline in x and y, around x0, y0) at depth z, extruded `depth` along z: a patch on a back. With
    `side`, it faces along x instead: the outline's x runs along z (around z), and it stands at x0, extruded along x.
    """
    bm = bmesh.new()
    at = (lambda px, py: B(x0, y0 + py, z + px)) if side else (lambda px, py: B(x0 + px, y0 + py, z))
    face = bm.faces.new([bm.verts.new(at(px, py)) for px, py in outline])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    push = B(depth, 0, 0) if side else B(0, 0, depth)
    bmesh.ops.translate(bm, vec=push, verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = painted(mesh_obj(name, bm), paint)
    parts.append(o)
    return o


def oriented_box(name, center, u, f, n, size, paint):
    """A box on its own axes (u across, f along, n through, each a unit vector in game space), size along each."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    c = Vector(center)
    for v in bm.verts:
        g = c + u * (v.co.x * size[0]) + f * (v.co.y * size[1]) + n * (v.co.z * size[2])
        v.co = B(*g)
    o = painted(mesh_obj(name, bm), paint)
    parts.append(o)
    return o


def oriented_plate(name, center, u, v, w, outline, depth, paint):
    """A flat shape on its own axes: the outline's points are along u and v from the centre, extruded `depth` along w."""
    c = Vector(center)
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new(B(*(c + u * px + v * py))) for px, py in outline])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=B(*(w * depth)), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = painted(mesh_obj(name, bm), paint)
    parts.append(o)
    return o


# The fingers, index to little: the two segments' lengths (m) and how far across the palm the knuckle sits.
FINGERS = ((0.045, 0.035, 0.03), (0.048, 0.037, 0.01), (0.045, 0.035, -0.01), (0.036, 0.028, -0.03))


def hand(name, wrist, along, palm, paint, thumb_side=1, curl=(0.75, 0.8), thumb=(0.6, 0.4, 0.3)):
    """
    A hand at the wrist: a palm, four fingers in two segments and a thumb, about 250 triangles. `along` points from the
    wrist to the knuckles, `palm` the way the palm faces; the fingers curl towards it, `curl` radians at each joint (1.5
    and 1.3 make a fist round a grip, 0.75 and 0.8 a hand at rest). `thumb_side` (1 or -1) puts the thumb on one side or
    the other of the palm; `thumb` is how much it points along, out and across the palm. Returns the middle of the grip.
    """
    f = Vector(along).normalized()
    n = Vector(palm)
    n = (n - f * n.dot(f)).normalized()
    u = n.cross(f)
    w = Vector(wrist)
    oriented_box(f'{name}-palm', w + f * 0.042, u, f, n, (0.08, 0.085, 0.03), paint)
    c1, c2 = curl
    for i, (l1, l2, x) in enumerate(FINGERS):
        knuckle = w + f * 0.082 + u * (x * thumb_side)
        d1 = f * math.cos(c1) + n * math.sin(c1)
        joint = knuckle + d1 * l1
        d2 = f * math.cos(c1 + c2) + n * math.sin(c1 + c2)
        rod(f'{name}-finger', knuckle, joint, 0.0095, paint, 6)
        rod(f'{name}-finger', joint, joint + d2 * l2, 0.009, paint, 6, r_end=0.0075)
    base = w + f * 0.02 + u * (thumb_side * 0.038)
    t1 = (f * thumb[0] + u * (thumb_side * thumb[1]) + n * thumb[2]).normalized()
    t2 = (t1 + n * 0.6).normalized()
    j = base + t1 * 0.04
    rod(f'{name}-thumb', base, j, 0.012, paint, 6)
    rod(f'{name}-thumb', j, j + t2 * 0.032, 0.0105, paint, 6, r_end=0.009)
    return w + f * 0.06 + n * 0.022


# ---------- one mesh, bound to the skeleton, exported ----------
def finish(name, rig, stains):
    """Joins every part into one mesh, binds it to the skeleton and exports it to the path after `--`."""
    select_only(parts[0])
    for p in parts:
        p.select_set(True)
    bpy.ops.object.join()
    person = bpy.context.view_layer.objects.active
    person.name = name
    rig.name = f'{name}-rig'
    # each vertex follows the nearest bone, rigidly: glasses go with the head, a tool with the hand. Smooth weights
    # are for a shared skeleton, later
    bones = [(b.name, rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones]
    person.vertex_groups.clear()  # the Skin modifier's own weights, which blend several bones
    groups = {n: person.vertex_groups.new(name=n) for n, _h, _t in bones}
    for v in person.data.vertices:
        p = person.matrix_world @ v.co
        best, dist = None, 1e9
        for n, h, t in bones:
            seg = t - h
            u = max(0, min(1, (p - h).dot(seg) / max(seg.length_squared, 1e-9)))
            d = (p - (h + seg * u)).length
            if d < dist:
                best, dist = n, d
        groups[best].add([v.index], 1.0, 'REPLACE')
    person.modifiers.new('Armature', 'ARMATURE').object = rig
    person.parent = rig
    # a material, so the exporter writes the corners' colour as COLOR_0; the page replaces it with the gritty one
    person.data.materials.clear()
    person.data.materials.append(bpy.data.materials.new('gritty'))
    person.data.color_attributes.active_color = person.data.color_attributes['Col']
    # the palette, in paint number order from 1, and the stains, in the person's own space (the game's axes)
    person['palette'] = json.dumps([p.as_json() for p in Paint.every])
    person['stains'] = json.dumps(stains)
    tris = sum(len(p.vertices) - 2 for p in person.data.polygons)
    print(f'{name}: {tris} triangles, {len(rig.data.bones)} bones')
    out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else f'{name}.glb'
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
