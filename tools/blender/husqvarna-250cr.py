"""Husqvarna 250 CR (1983) motocross bike for VJR, built from the reference specs.

Run: blender -b -P tools/blender/husqvarna-250cr.py -- <out_dir>
(Blender 5.x; then compress the GLB as docs/vehicle-fleet.md says).

Units: metres. Blender is Z-up and the bike points along +Y (the glTF exporter
turns that into -Z forward, +Y up); +X is the bike's right side. Origin: the
midpoint of the wheelbase, on the ground.

References (used for tracing only, not shipped):
- Dimensions and tyres: Husqvarna 125/250/500 CR 1983 brochure.
- Layout and livery: the brochure's 250 CR photos.
- Side-on proportions: a 1970s Husqvarna on Wikimedia Commons
  (File:Husqvarna_250_WR_Ohlins.jpg).

Wheel sizes are rim sizes: 21 in and 18 in are bead-seat diameters. The tyres
(3.00-21 front, 4.25-18 rear on the 250 CR) add their section height, taken
equal to the section width, as on motocross tyres of the era.

Outputs: husqvarna-250cr.blend (one object per part, for editing),
husqvarna-250cr.glb (joined into body + two wheels, for the game) and
preview renders.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

# ---- reference specs (metres) --------------------------------------------
IN = 0.0254
LENGTH = 2.180
HEIGHT = 1.240
WHEELBASE = 1.480
SEAT_H = 1.100
CLEARANCE = 0.360
FRONT_RIM_D = 21 * IN
REAR_RIM_D = 18 * IN
FRONT_SECTION = 3.00 * IN  # Trelleborg 3.00-21
REAR_SECTION = 4.25 * IN  # Pirelli 4.25-18 Sand Cross
FRONT_TYRE_D = FRONT_RIM_D + 2 * FRONT_SECTION
REAR_TYRE_D = REAR_RIM_D + 2 * REAR_SECTION

FH = Vector((0.0, WHEELBASE / 2, FRONT_TYRE_D / 2))  # front hub
RH = Vector((0.0, -WHEELBASE / 2, REAR_TYRE_D / 2))  # rear hub

X = Vector((1.0, 0.0, 0.0))
Y = Vector((0.0, 1.0, 0.0))
Z = Vector((0.0, 0.0, 1.0))
# Steering: the fork axis runs through the front axle, raked 28 degrees.
RAKE = math.radians(28)
D = Vector((0.0, -math.sin(RAKE), math.cos(RAKE)))  # up the fork
N = Vector((0.0, math.cos(RAKE), math.sin(RAKE)))  # forward, square to the fork
FORK_OFFSET = 0.05  # fork axis ahead of the steering axis

OUT_DIR = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.getcwd()
os.makedirs(OUT_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


# ---- materials ---------------------------------------------------------------
def material(name, rgb, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    # Workbench (the preview renderer) reads the viewport colour, not the nodes.
    mat.diffuse_color = (*rgb, 1.0)
    mat.roughness = roughness
    mat.metallic = metallic
    return mat


# Livery from the 1983 brochure: white frame, plastics and fork sliders,
# yellow plates, blue seat and shocks, gold rims, black engine and pipe.
MAT = {
    "frame": material("frame_white", (0.93, 0.93, 0.91), 0.35),
    "white": material("plastic_white", (0.95, 0.95, 0.93), 0.3),
    "yellow": material("plastic_yellow", (0.98, 0.80, 0.04), 0.35),
    "stripe_blue": material("stripe_blue", (0.04, 0.24, 0.72), 0.35),
    "seat": material("seat_blue", (0.06, 0.22, 0.62), 0.7),
    "shock": material("shock_blue", (0.08, 0.30, 0.80), 0.3, 0.4),
    "chrome": material("chrome", (0.90, 0.90, 0.92), 0.2, 0.6),
    "alu": material("aluminium", (0.74, 0.74, 0.76), 0.35, 0.5),
    "engine": material("engine_black", (0.035, 0.035, 0.04), 0.55),
    "case": material("engine_case", (0.09, 0.09, 0.10), 0.45, 0.3),
    "fins": material("engine_fins", (0.11, 0.11, 0.12), 0.5, 0.4),
    "rubber": material("rubber", (0.025, 0.025, 0.025), 0.9),
    "rim": material("rim_gold", (0.93, 0.72, 0.26), 0.3, 0.5),
    "hub": material("hub", (0.16, 0.16, 0.17), 0.45, 0.5),
    "chain": material("chain", (0.22, 0.22, 0.22), 0.5, 1.0),
    "red": material("plug_lead_red", (0.80, 0.05, 0.03), 0.5),
    "pipe": material("pipe_black", (0.03, 0.03, 0.03), 0.6, 0.2),
}


# ---- geometry helpers --------------------------------------------------------
def place(obj, name, mat_key, parent=None):
    obj.name = name
    obj.data.materials.append(MAT[mat_key])
    if parent is not None:
        # Pivots are plain empties at their hub, so the inverse is a translation.
        obj.parent = parent
        obj.matrix_parent_inverse = Matrix.Translation(-parent.location)
    return obj


def tube(name, mat_key, a, b, radius, verts=16, parent=None):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=d.length, location=(a + b) / 2
    )
    obj = bpy.context.active_object
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Z.rotation_difference(d.normalized())
    return place(obj, name, mat_key, parent)


def disc(name, mat_key, centre, radius, depth, verts=40, parent=None):
    """Cylinder on an axle-parallel (X) axis."""
    c = Vector(centre)
    return tube(name, mat_key, c - X * depth / 2, c + X * depth / 2, radius, verts, parent)


def block(name, mat_key, centre, axes, size, parent=None):
    """Box of full size `size` along the three (right-handed) axes."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=centre)
    obj = bpy.context.active_object
    obj.scale = size
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Matrix(axes).transposed().to_quaternion()
    return place(obj, name, mat_key, parent)


def sec(centre, u, v, rx, rz, p=2.0, sag=0.0):
    """One loft section: a superellipse (exponent p; 2 is an ellipse, higher is
    boxier) in the plane of u and v, radius rx along u and rz along v. `sag`
    bends it down at the u ends, which turns a thin section into an arch."""
    return (Vector(centre), Vector(u), Vector(v), rx, rz, p, sag)


def _cr(p0, p1, p2, p3, t):
    """Catmull-Rom: a smooth curve through p1 and p2."""
    t2, t3 = t * t, t * t * t
    return 0.5 * (
        (2 * p1)
        + (p2 - p0) * t
        + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
        + (3 * p1 - p0 - 3 * p2 + p3) * t3
    )


def _interpolate(sections, steps):
    if steps <= 1:
        return sections
    out = []
    n = len(sections)
    for i in range(n - 1):
        s0, s1 = sections[max(i - 1, 0)], sections[i]
        s2, s3 = sections[i + 1], sections[min(i + 2, n - 1)]
        for k in range(steps):
            t = k / steps
            out.append((
                _cr(s0[0], s1[0], s2[0], s3[0], t),
                s1[1].lerp(s2[1], t).normalized(),
                s1[2].lerp(s2[2], t).normalized(),
                max(_cr(s0[3], s1[3], s2[3], s3[3], t), 0.002),
                max(_cr(s0[4], s1[4], s2[4], s3[4], t), 0.0015),
                s1[5] + (s2[5] - s1[5]) * t,
                max(_cr(s0[6], s1[6], s2[6], s3[6], t), 0.0),
            ))
    out.append(sections[-1])
    return out


def loft(name, mat_key, sections, n=40, steps=1, parent=None):
    """Closed surface through superellipse sections, smoothed between them."""
    bm = bmesh.new()
    rings = []
    for c, u, v, rx, rz, p, sag in _interpolate(sections, steps):
        e = 2.0 / p
        ring = []
        for i in range(n):
            t = 2 * math.pi * i / n
            ct, st = math.cos(t), math.sin(t)
            x = rx * math.copysign(abs(ct) ** e, ct)
            z = rz * math.copysign(abs(st) ** e, st) - sag * (x / rx) ** 2
            ring.append(bm.verts.new(c + u * x + v * z))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return place(obj, name, mat_key, parent)


def path_loft(name, mat_key, pts, half_w, thick, sag=0.0, p=2.0, x0=0.0, steps=4, n=40):
    """Loft along a side-view path of (y, z) points: width along X, thickness
    square to the path. Points must run in +Y so the arch faces up."""
    pts = [Vector((x0, y, z)) for y, z in pts]
    sections = []
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        v = X.cross(t).normalized()
        sg = sag[i] if isinstance(sag, (list, tuple)) else sag
        th = thick[i] if isinstance(thick, (list, tuple)) else thick
        sections.append(sec(c, X, v, half_w[i], th, p, sg))
    return loft(name, mat_key, sections, n=n, steps=steps)


def pipe(name, mat_key, pts, radius, radii=None, fillet=0.35, parent=None, res=3):
    """Bent round tube through the points; corners are rounded by quadratic
    fillets, which never dip below their corner (so the frame keeps its
    clearance). `radii` tapers it, e.g. an expansion chamber."""
    pts = [Vector(p) for p in pts]
    radii = radii or [radius] * len(pts)
    dense = [(pts[0], radii[0])]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        ra, rb, rc = radii[i - 1], radii[i], radii[i + 1]
        if fillet <= 0:
            dense.append((b, rb))
            continue
        s, e = b.lerp(a, fillet), b.lerp(c, fillet)
        rs, re = rb + (ra - rb) * fillet, rb + (rc - rb) * fillet
        for k in range(9):
            t = k / 8
            w0, w1, w2 = (1 - t) ** 2, 2 * (1 - t) * t, t * t
            dense.append((s * w0 + b * w1 + e * w2, rs * w0 + rb * w1 + re * w2))
    dense.append((pts[-1], radii[-1]))

    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    spline = cu.splines.new("POLY")
    spline.points.add(len(dense) - 1)
    for point, (q, r) in zip(spline.points, dense):
        point.co = (q.x, q.y, q.z, 1.0)
        point.radius = r / radius
    obj = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(obj)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    return place(bpy.context.view_layer.objects.active, name, mat_key, parent)


def mirror(fn):
    """Build a left (-1) and right (+1) copy."""
    for s in (-1, 1):
        fn(s)


# ---- wheels ----------------------------------------------------------------
def wheel(name, hub, rim_d, section, rim_half_w, hub_r, hub_w, knobs):
    """Tyre, gold rim, drum hub, 36 spokes and knobs around a pivot empty at the
    hub. The axle runs along X, so the wheel spins about the pivot's X."""
    pivot = bpy.data.objects.new(name, None)
    pivot.location = hub
    bpy.context.collection.objects.link(pivot)
    pivot.empty_display_type = "PLAIN_AXES"
    pivot.empty_display_size = 0.1

    rim_r, minor = rim_d / 2, section / 2
    major = rim_r + minor  # tyre bead sits on the rim; outer radius = rim + section
    bpy.ops.mesh.primitive_torus_add(
        major_segments=96, minor_segments=24, major_radius=major, minor_radius=minor, location=hub
    )
    tyre = bpy.context.active_object
    tyre.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.transform_apply(rotation=True)
    place(tyre, f"tyre_{name}", "rubber", pivot)

    ring = 0.010  # rim profile radius; widened along the axle to the rim width
    bpy.ops.mesh.primitive_torus_add(
        major_segments=96, minor_segments=10, major_radius=rim_r - ring, minor_radius=ring, location=hub
    )
    rim = bpy.context.active_object
    rim.scale = (1, 1, rim_half_w / ring)
    rim.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.transform_apply(rotation=True, scale=True)
    place(rim, f"rim_{name}", "rim", pivot)

    disc(f"hub_{name}", "hub", hub, hub_r, hub_w, 32, pivot)

    # Spokes from both hub flanges, crossing to the middle of the rim.
    for i in range(36):
        a = 2 * math.pi * i / 36
        side = 1 if i % 2 else -1
        b = a + side * 0.32
        p = hub + X * side * (hub_w / 2 - 0.012) + Vector((0, math.cos(a), math.sin(a))) * hub_r * 0.85
        q = hub + X * side * 0.005 + Vector((0, math.cos(b), math.sin(b))) * (rim_r - 2 * ring)
        tube(f"spoke_{name}_{i}", "alu", p, q, 0.0018, 6, pivot)

    # Knobs: a centre knob, then a pair of shoulder knobs, alternating.
    shoulder = math.asin(0.62)
    for i in range(knobs):
        a = 2 * math.pi * i / knobs
        radial = Vector((0, math.cos(a), math.sin(a)))
        along = Vector((0, math.sin(a), -math.cos(a)))  # tangent, picked so the axes are right-handed
        rows = ((0.0, 0.55),) if i % 2 == 0 else ((shoulder, 0.30), (-shoulder, 0.30))
        for j, (phi, width) in enumerate(rows):
            out = radial * math.cos(phi) + X * math.sin(phi)
            across = X * math.cos(phi) - radial * math.sin(phi)
            centre = hub + radial * (major + minor * math.cos(phi)) + X * (minor * math.sin(phi)) - out * 0.002
            block(f"knob_{name}_{i}_{j}", "rubber", centre, (across, along, out),
                  (width * section, 0.022, 0.016), pivot)
    return pivot


wheel_front = wheel("wheel_front", FH, FRONT_RIM_D, FRONT_SECTION, 0.020, 0.075, 0.11, 52)
wheel_rear = wheel("wheel_rear", RH, REAR_RIM_D, REAR_SECTION, 0.027, 0.068, 0.12, 50)
disc("sprocket_rear", "alu", RH + X * 0.075, 0.105, 0.005, 48, wheel_rear)


# ---- front end: forks, clamps, bars, plate, fender ---------------------------
def fork_at(z):
    return FH + D * ((z - FH.z) / D.z)


def steer_at(z):
    base = FH - N * FORK_OFFSET
    return base + D * ((z - base.z) / D.z)


def build_fork(s):
    o = X * s * 0.085
    tube(f"fork_slider_{s}", "white", FH + o - D * 0.03, FH + o + D * 0.40, 0.027, 20)
    tube(f"fork_tube_{s}", "chrome", FH + o + D * 0.36, FH + o + D * 0.775, 0.019, 20)
    tube(f"fork_cap_{s}", "alu", FH + o + D * 0.775, FH + o + D * 0.79, 0.016)


mirror(build_fork)
tube("fork_axle", "alu", FH - X * 0.11, FH + X * 0.11, 0.009)
tube("head_tube", "frame", steer_at(0.79), steer_at(0.995), 0.027, 24)
for z, nm in ((0.80, "clamp_lower"), (0.99, "clamp_upper")):
    block(nm, "alu", (fork_at(z) + steer_at(z)) / 2, (X, N, D), (0.25, 0.10, 0.03))

# Handlebar: clamped on the top clamp, bent up and back to the grips.
CLAMP_Y = (fork_at(0.99).y + steer_at(0.99).y) / 2
mirror(lambda s: tube(f"bar_clamp_{s}", "alu", (s * 0.05, CLAMP_Y, 1.005), (s * 0.05, CLAMP_Y - 0.01, 1.08), 0.014))
pipe("handlebar", "chrome", [
    (-0.40, 0.285, 1.222), (-0.25, 0.30, 1.212), (-0.13, 0.355, 1.09),
    (0.13, 0.355, 1.09), (0.25, 0.30, 1.212), (0.40, 0.285, 1.222),
], 0.011)
tube("bar_brace", "chrome", (-0.16, 0.34, 1.15), (0.16, 0.34, 1.15), 0.008)
tube("bar_pad", "rubber", (-0.08, 0.34, 1.15), (0.08, 0.34, 1.15), 0.022)
# Grip tops land on the spec's total height.
mirror(lambda s: tube(f"grip_{s}", "rubber", (s * 0.30, 0.295, 1.2153), (s * 0.40, 0.285, 1.222), 0.017))
mirror(lambda s: pipe(f"lever_{s}", "pipe", [(s * 0.28, 0.31, 1.225), (s * 0.33, 0.36, 1.222), (s * 0.42, 0.37, 1.205)], 0.006))

# Front number plate: yellow, ahead of the forks, raked with them.
plate_c = fork_at(0.96) + N * 0.075
loft("number_plate_front", "yellow", [
    sec(plate_c - N * 0.003, X, D, 0.115, 0.15, 3.2),
    sec(plate_c + N * 0.003, X, D, 0.115, 0.15, 3.2),
], n=48)

# Front fender: high-mounted under the lower clamp, clear of the tyre for the
# 300 mm of fork travel; its nose ends the bike's length at the front.
path_loft("front_fender", "white",
          [(0.36, 0.745), (0.47, 0.785), (0.60, 0.795), (0.76, 0.78), (0.92, 0.75), (1.03, 0.715), (1.09, 0.685)],
          half_w=[0.045, 0.060, 0.068, 0.075, 0.070, 0.055, 0.030],
          thick=0.0045, sag=[0.02, 0.03, 0.035, 0.035, 0.032, 0.025, 0.012])

# ---- frame: white chromoly cradle ---------------------------------------------
pipe("frame_backbone", "frame", [steer_at(0.90), (0, 0.16, 0.87), (0, -0.16, 0.83)], 0.022)
pipe("frame_downtube", "frame", [steer_at(0.81), (0, 0.36, 0.64), (0, 0.315, 0.53)], 0.020)


def build_frame_side(s):
    # Cradle: splits from the down tube, runs under the engine (its bottom is
    # the spec's ground clearance), up behind the gearbox to the backbone.
    pipe(f"frame_cradle_{s}", "frame", [
        (0, 0.315, 0.53), (s * 0.07, 0.255, CLEARANCE + 0.016), (s * 0.07, -0.08, CLEARANCE + 0.016),
        (s * 0.07, -0.155, 0.46), (s * 0.07, -0.16, 0.66), (s * 0.04, -0.16, 0.83),
    ], 0.016, fillet=0.3)
    pipe(f"frame_seat_rail_{s}", "frame", [(s * 0.04, -0.16, 0.835), (s * 0.085, -0.40, 0.875), (s * 0.085, -0.82, 0.905)], 0.014)
    pipe(f"frame_strut_{s}", "frame", [(s * 0.07, -0.16, 0.62), (s * 0.085, -0.64, 0.893)], 0.013)
    block(f"frame_pivot_plate_{s}", "frame", (s * 0.075, -0.155, 0.47), (X, Y, Z), (0.01, 0.08, 0.10))
    tube(f"frame_shock_mount_{s}", "frame", (s * 0.055, -0.22, 0.845), (s * 0.15, -0.22, 0.79), 0.011)


mirror(build_frame_side)
tube("frame_rail_cross", "frame", (-0.085, -0.82, 0.905), (0.085, -0.82, 0.905), 0.012)

# ---- swingarm and twin Ohlins ITC shocks ------------------------------------
PIVOT = Vector((0.0, -0.155, 0.47))
SHOCK_LOW_Y = -0.45
shock_low_z = PIVOT.z + (RH.z - PIVOT.z) * (SHOCK_LOW_Y - PIVOT.y) / (RH.y - PIVOT.y)


def build_swingarm_side(s):
    path_loft(f"swingarm_{s}", "frame",
              [(PIVOT.y, PIVOT.z), (SHOCK_LOW_Y, shock_low_z), (RH.y, RH.z)],
              half_w=[0.012] * 3, thick=[0.026, 0.022, 0.018], p=4.0, x0=s * 0.10, steps=2)
    block(f"swingarm_end_{s}", "alu", (s * 0.10, RH.y + 0.005, RH.z), (X, Y, Z), (0.03, 0.06, 0.04))
    tube(f"swingarm_shock_bracket_{s}", "frame",
         (s * 0.105, SHOCK_LOW_Y, shock_low_z + 0.01), (s * 0.15, SHOCK_LOW_Y, shock_low_z + 0.04), 0.012)


def build_shock(s):
    a = Vector((s * 0.135, SHOCK_LOW_Y, shock_low_z + 0.037))
    b = Vector((s * 0.135, -0.22, 0.79))
    axis = (b - a).normalized()
    length = (b - a).length
    tube(f"shock_body_{s}", "shock", a.lerp(b, 0.45), a.lerp(b, 0.97), 0.024, 20)
    tube(f"shock_shaft_{s}", "chrome", a.lerp(b, 0.03), a.lerp(b, 0.50), 0.009)
    tube(f"shock_collar_{s}", "shock", a.lerp(b, 0.10), a.lerp(b, 0.12), 0.040, 20)
    disc(f"shock_eye_low_{s}", "alu", a, 0.014, 0.03, 12)
    disc(f"shock_eye_top_{s}", "alu", b, 0.014, 0.03, 12)
    # White coil spring: ten turns of a helix around the shock.
    e1, e2 = X, Vector((0.0, axis.z, -axis.y))
    turns, per_turn = 10, 16
    coil = []
    for k in range(turns * per_turn + 1):
        f = k / (turns * per_turn)
        ang = 2 * math.pi * turns * f
        coil.append(a + axis * (length * (0.12 + 0.76 * f)) + (e1 * math.cos(ang) + e2 * math.sin(ang)) * 0.034)
    pipe(f"shock_spring_{s}", "white", coil, 0.0055, fillet=0.0, res=2)


mirror(build_swingarm_side)
mirror(build_shock)
tube("swingarm_brace", "frame", (-0.10, -0.22, 0.455), (0.10, -0.22, 0.455), 0.014)
tube("swingarm_pivot", "alu", PIVOT - X * 0.12, PIVOT + X * 0.12, 0.010)
tube("swingarm_axle", "alu", RH - X * 0.125, RH + X * 0.125, 0.010)

# ---- engine: air-cooled 250 cc single two-stroke --------------------------------
loft("engine_crankcase", "engine", [
    sec((0, 0.21, 0.50), X, Z, 0.08, 0.06, 3.5),
    sec((0, 0.14, 0.4925), X, Z, 0.10, 0.0925, 3.5),
    sec((0, 0.02, 0.4925), X, Z, 0.10, 0.0925, 3.5),
    sec((0, -0.09, 0.485), X, Z, 0.10, 0.085, 3.5),
    sec((0, -0.13, 0.48), X, Z, 0.06, 0.06, 3.5),
], steps=3)
disc("engine_clutch_cover", "case", (0.112, 0.01, 0.49), 0.085, 0.026, 48)
disc("engine_ignition_cover", "case", (-0.112, 0.10, 0.49), 0.07, 0.026, 48)

CYL_A, CYL_B = Vector((0, 0.10, 0.565)), Vector((0, 0.15, 0.725))  # barrel axis, leaning forward
cyl_axis = (CYL_B - CYL_A).normalized()
cyl_fwd = Vector((0.0, cyl_axis.z, -cyl_axis.y))
tube("engine_barrel", "engine", CYL_A, CYL_B, 0.05, 24)
for i in range(10):
    t = 0.12 + i * 0.088
    block(f"engine_fin_{i}", "fins", CYL_A.lerp(CYL_B, t), (X, cyl_fwd, cyl_axis),
          (0.165 + 0.035 * t, 0.125 + 0.04 * t, 0.0055))
block("engine_head", "engine", CYL_B, (X, cyl_fwd, cyl_axis), (0.15, 0.14, 0.016))
tube("engine_plug", "alu", CYL_B, CYL_B + cyl_axis * 0.035, 0.008)
tube("engine_plug_cap", "rubber", CYL_B + cyl_axis * 0.03, CYL_B + cyl_axis * 0.058, 0.012)
pipe("engine_plug_lead", "red", [CYL_B + cyl_axis * 0.055, (0.05, 0.14, 0.79), (0.11, 0.09, 0.765), (0.13, 0.03, 0.70)], 0.0045)

tube("carb", "alu", (0, 0.04, 0.645), (0, -0.07, 0.665), 0.034, 20)
tube("carb_top", "alu", (0, -0.02, 0.66), (0, -0.025, 0.735), 0.022)
pipe("intake_boot", "rubber", [(0, -0.07, 0.665), (0, -0.15, 0.71), (0, -0.21, 0.76)], 0.03)
block("airbox", "engine", (0, -0.33, 0.84), (X, Y, Z), (0.14, 0.26, 0.24))

# Expansion chamber: out of the front of the cylinder, up past the head and
# back along the right side under the tank into the silencer.
port = CYL_A.lerp(CYL_B, 0.35) + cyl_fwd * 0.05
pipe("exhaust_chamber", "pipe",
     [port, (0.03, 0.25, 0.60), (0.09, 0.31, 0.65), (0.13, 0.31, 0.74), (0.155, 0.20, 0.79),
      (0.155, 0.04, 0.80), (0.15, -0.10, 0.825), (0.14, -0.25, 0.86)],
     0.045, radii=[0.020, 0.026, 0.034, 0.040, 0.045, 0.042, 0.030, 0.019], fillet=0.4, res=4)
tube("exhaust_silencer", "alu", (0.14, -0.27, 0.865), (0.14, -0.74, 0.905), 0.036, 24)
tube("exhaust_tip", "pipe", (0.14, -0.74, 0.905), (0.14, -0.79, 0.909), 0.014)

# Drive chain on the right: front sprocket to the rear one, along the two
# outer tangents of the sprocket circles.
disc("sprocket_front", "alu", (0.075, -0.06, 0.465), 0.034, 0.006, 24)
c1, c2 = Vector((-0.06, 0.465)), Vector((RH.y, RH.z))
r1, r2 = 0.036, 0.107
u = (c2 - c1).normalized()
perp = Vector((-u.y, u.x))
k = (r1 - r2) / (c2 - c1).length
for sign, nm in ((1, "chain_top"), (-1, "chain_bottom")):
    nrm = u * k + perp * (sign * math.sqrt(1 - k * k))
    t1, t2 = c1 + nrm * r1, c2 + nrm * r2
    tube(nm, "chain", (0.075, t1.x, t1.y), (0.075, t2.x, t2.y), 0.0045, 8)

# Controls
mirror(lambda s: tube(f"footpeg_{s}", "alu", (s * 0.115, -0.115, 0.455), (s * 0.225, -0.115, 0.455), 0.013, 12))
pipe("brake_pedal", "alu", [(0.10, -0.13, 0.47), (0.125, 0.02, 0.43), (0.13, 0.10, 0.44)], 0.008)
pipe("gear_lever", "alu", [(-0.12, 0.00, 0.53), (-0.13, 0.09, 0.50), (-0.135, 0.12, 0.505)], 0.007)
pipe("kickstart", "alu", [(0.125, -0.03, 0.50), (0.15, -0.12, 0.56), (0.16, -0.21, 0.63)], 0.009)

# ---- bodywork ------------------------------------------------------------------
# Tank: white, full at the knees, flanks dropping beside the cylinder head.
tank = loft("fuel_tank", "white", [
    sec((0, 0.36, 0.99), X, Z, 0.05, 0.045, 2.6),
    sec((0, 0.30, 0.96), X, Z, 0.12, 0.12, 2.6),
    sec((0, 0.21, 0.96), X, Z, 0.155, 0.16, 2.6),
    sec((0, 0.10, 0.9675), X, Z, 0.15, 0.1575, 2.6),
    sec((0, -0.01, 0.98), X, Z, 0.13, 0.12, 2.6),
    sec((0, -0.10, 0.985), X, Z, 0.10, 0.085, 2.6),
    sec((0, -0.16, 0.985), X, Z, 0.055, 0.055, 2.6),
], n=96, steps=12)

# The brochure's stripe: blue under yellow, low along the tank's rear, then
# an S-bend up to the top at the front.
tank.data.materials.append(MAT["stripe_blue"])
tank.data.materials.append(MAT["yellow"])
STRIPE_LOW, STRIPE_RISE = 0.885, 0.19
for poly in tank.data.polygons:
    c = poly.center
    if abs(c.x) < 0.05:
        continue
    t = min(max((c.y - 0.04) / 0.20, 0.0), 1.0)
    zs = STRIPE_LOW + STRIPE_RISE * t * t * (3 - 2 * t)
    if zs <= c.z < zs + 0.014:
        poly.material_index = 2
    elif zs - 0.024 <= c.z < zs:
        poly.material_index = 1

# Seat: long and flat at the spec height, its nose riding up onto the tank.
loft("seat", "seat", [
    sec((0, 0.14, 1.1225), X, Z, 0.045, 0.0125, 3.0),
    sec((0, 0.06, 1.105), X, Z, 0.08, 0.025, 3.0),
    sec((0, -0.04, 1.065), X, Z, 0.12, 0.045, 3.0),
    sec((0, -0.14, 1.05), X, Z, 0.13, 0.05, 3.0),
    sec((0, -0.30, 1.045), X, Z, 0.135, 0.055, 3.0),
    sec((0, -0.60, 1.045), X, Z, 0.125, 0.055, 3.0),
    sec((0, -0.72, 1.0475), X, Z, 0.10, 0.0475, 3.0),
    sec((0, -0.79, 1.04), X, Z, 0.05, 0.03, 3.0),
], n=48, steps=4)

# Rear fender: runs under the seat and out to a pointed tail, which ends the
# bike's length at the back. Path runs in +Y so the arch faces up.
path_loft("rear_fender", "white",
          [(-1.09, 1.005), (-0.96, 0.982), (-0.80, 0.965), (-0.60, 0.958), (-0.38, 0.95), (-0.22, 0.93)],
          half_w=[0.02, 0.07, 0.105, 0.11, 0.10, 0.08],
          thick=0.0045, sag=[0.01, 0.025, 0.03, 0.03, 0.025, 0.02])


def build_side_cover(s):
    # White side cover under the seat, with the yellow number plate on it and
    # the tank stripe carried back along its top.
    def outline(name, mat_key, x, rows):
        # rows: (y, top, bottom); a thin plate whose edge follows them.
        loft(name, mat_key, [sec((x, y, (t + b) / 2), X, Z, 0.002, (t - b) / 2, 6.0) for y, t, b in rows],
             n=24, steps=4)

    outline(f"side_cover_{s}", "white", s * 0.178, [
        (-0.16, 0.975, 0.74), (-0.30, 0.98, 0.71), (-0.50, 0.98, 0.73),
        (-0.68, 0.975, 0.79), (-0.80, 0.97, 0.87), (-0.84, 0.965, 0.93),
    ])
    outline(f"side_plate_{s}", "yellow", s * 0.183, [
        (-0.42, 0.92, 0.86), (-0.45, 0.94, 0.77), (-0.60, 0.945, 0.77), (-0.70, 0.94, 0.81), (-0.74, 0.925, 0.87),
    ])
    block(f"side_stripe_blue_{s}", "stripe_blue", (s * 0.181, -0.30, 0.873), (X, Y, Z), (0.003, 0.24, 0.024))
    block(f"side_stripe_yellow_{s}", "yellow", (s * 0.181, -0.30, 0.892), (X, Y, Z), (0.003, 0.24, 0.014))


mirror(build_side_cover)

for obj in bpy.context.scene.objects:
    if obj.type == "MESH":
        obj.data.shade_smooth()
        obj.data.set_sharp_from_angle(angle=math.radians(35))

# ---- checks: the spec numbers the model must hit ---------------------------------


def bounds(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def height_of(name):
    lo, hi = bounds([bpy.data.objects[name]])
    return hi.z - lo.z


bpy.context.view_layer.update()  # matrix_world is stale until the depsgraph runs
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
body = [o for o in meshes if o.parent is None]
# The swingarm, forks and chain reach down to the axles, so clearance is
# measured on the chassis and engine only.
chassis = [o for o in body if not o.name.startswith(("swingarm", "fork", "chain"))]
lo, hi = bounds(meshes)
tyre_lows = [bounds([bpy.data.objects[f"tyre_{w}"]])[0].z for w in ("wheel_front", "wheel_rear")]

checks = {
    "total length": (hi.y - lo.y, LENGTH),
    "total height": (hi.z, HEIGHT),
    "seat height": (max(v.co.z for v in bpy.data.objects["seat"].data.vertices if v.co.y < -0.15), SEAT_H),
    "ground clearance": (bounds(chassis)[0].z, CLEARANCE),
    "wheelbase": (wheel_front.location.y - wheel_rear.location.y, WHEELBASE),
    "front rim 21 in": (height_of("rim_wheel_front"), FRONT_RIM_D),
    "rear rim 18 in": (height_of("rim_wheel_rear"), REAR_RIM_D),
    "front tyre 3.00-21 diameter": (height_of("tyre_wheel_front"), FRONT_TYRE_D),
    "rear tyre 4.25-18 diameter": (height_of("tyre_wheel_rear"), REAR_TYRE_D),
    "tyres touch ground": (min(tyre_lows), 0.0),
}
failed = []
for label, (got, want) in checks.items():
    ok = abs(got - want) <= 0.005
    print(f"{'ok  ' if ok else 'FAIL'} {label} (m): {got:.4f} (spec {want:.4f})")
    if not ok:
        failed.append(label)
assert not failed, f"spec checks failed: {failed}"

# ---- save, join for the game, export ----------------------------------------------
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, "husqvarna-250cr.blend"))


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = joined.data.name = name


# One mesh per moving part keeps draw calls down: the body, and each wheel
# under its pivot.
groups = [([o for o in meshes if o.parent == p], f"{p.name}_geo") for p in (wheel_front, wheel_rear)]
groups.append((body, "body"))
for objs, name in groups:  # gathered first: each join deletes the objects it merges
    join(objs, name)
# The game names a car's four wheels (WHEEL_NODES in src/game/render/vehicle-registry.ts): the bike's two are the
# left pair, and the right pair are empty nodes on the same hubs, which turn and spin nothing.
for pivot, left, right in ((wheel_front, "wheel_fl", "wheel_fr"), (wheel_rear, "wheel_rl", "wheel_rr")):
    pivot.name = left
    twin = bpy.data.objects.new(right, None)
    twin.location = pivot.location
    bpy.context.scene.collection.objects.link(twin)
glb = os.path.join(OUT_DIR, "husqvarna-250cr.glb")
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_yup=True)

# ---- preview renders (not part of the exports) ---------------------------------------
scene = bpy.context.scene
world = bpy.data.worlds.new("backdrop")
world.color = (0.92, 0.92, 0.94)
scene.world = world
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
bpy.context.active_object.data.materials.append(material("floor", (0.86, 0.86, 0.87), 0.9))
scene.render.engine = "BLENDER_WORKBENCH"
scene.view_settings.view_transform = "Standard"
shading = scene.display.shading
shading.light = "STUDIO"
shading.color_type = "MATERIAL"
shading.show_cavity = True
shading.cavity_type = "BOTH"
shading.show_shadows = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 900


def shoot(filename, location, target, lens=45, ortho=None):
    data = bpy.data.cameras.new(filename)
    cam = bpy.data.objects.new(filename, data)
    bpy.context.collection.objects.link(cam)
    cam.location = location
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y")
    if ortho:
        data.type = "ORTHO"
        data.ortho_scale = ortho
    else:
        data.lens = lens
    scene.camera = cam
    scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)


shoot("preview.png", (2.7, 2.5, 1.25), (0, 0.05, 0.62))
shoot("preview_side.png", (5.0, 0.0, 0.62), (0, 0, 0.62), ortho=2.5)  # right side, front to the right
shoot("preview_left.png", (-2.6, -2.6, 1.3), (0, 0, 0.6))
print("wrote", glb)
