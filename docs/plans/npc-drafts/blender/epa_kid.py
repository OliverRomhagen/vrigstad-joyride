# EPA-lillebror, the EPA gang's youngest, modelled in Blender for the gritty look (docs/plans/npc-drafts/
# gritty-people.html). Not decided, not in the game. A quick one, to get a feel for the style across the cast.
#
# 1.17 m with the cap: the child's frame in his big brother's clothes, a hoodie to mid-thigh with the gang's green
# stripe, the cap on backwards and a size too big with its pink brim to the chase camera, spotless white trainers.
# Unarmed he has the gang's green can. With --armed he carries the Basbazookan (Dunken 3, ../../paintball-pistol/
# README.md) on his right shoulder: the sub out of the EPA's boot, bigger than he can hold, which is the joke; the cone
# at you with its dust cap in the gang's green, a 3000 W sticker, the bass remote on a BMX grip, and its cable down his
# back to a pink powerbank. He always steps aside for cars: children are never hit (README.md, Short adults).
#   blender -b -P docs/plans/npc-drafts/blender/epa_kid.py -- /tmp/epa-kid.glb [--armed]
import os
import sys

from mathutils import Vector

sys.path.append(os.path.dirname(__file__))
from gritty_kit import (  # noqa: E402
    ARMED,
    Paint,
    blobs,
    box,
    finish,
    hand,
    oriented_box,
    paint_faces,
    ring,
    rod,
    skin_body,
    sphere,
)

SKIN = Paint('#d9a688', '#86627a', grime=0.05)
HOODIE = Paint('#2e3036', '#55557a', grime=0.3, speckle=0.3)
GREEN = Paint('#3fbf4a', '#3a6a5a', grime=0.15)
JEANS = Paint('#3a3d44', '#55557a', grime=0.35, mud=0.25, speckle=0.4)
WHITE = Paint('#f2f0ea', '#a9a6c0', grime=0, gloss=0.3)  # spotless, like the rest of the gang
PINK = Paint('#f28dbb', '#9a6a9a', grime=0.1)
CAP = Paint('#1e1e22', '#4a4a66', grime=0.15, gloss=0.2)
HAIR = Paint('#c9a46a', '#8a7a7a', grime=0, speckle=0.4)
INK = Paint('#16110e', grime=0)
CARPET = Paint('#242428', '#44445a', grime=0.3, speckle=0.9)  # the sub box's black carpet
GRILLE = Paint('#3c3f46', '#2a2a3a', grime=0.1, gloss=0.4)
STICKER = Paint('#f2c230', '#9a7a3a', grime=0.2, gloss=0.5)
CABLE = Paint('#e4e4e0', grime=0.3)
STEEL = Paint('#b8bcc0', '#55556a', grime=0.2, gloss=0.8)

UP = Vector((0, 1, 0))
X, Z = Vector((1, 0, 0)), Vector((0, 0, 1))
SUB = Vector((-0.24, 1.03, 0.0))  # the box on his right shoulder, beside his head, its top over his cap

# a child's proportions: the head a quarter of his height
ARMS = (
    {'elbow.R': (-0.22, 0.72, 0.13), 'wrist.R': (-0.21, 0.8, 0.21), 'elbow.L': (0.17, 0.76, 0.14), 'wrist.L': (-0.03, 0.9, 0.19)}
    if ARMED
    else {'elbow.R': (-0.2, 0.66, 0.0), 'wrist.R': (-0.21, 0.5, 0.07), 'elbow.L': (0.2, 0.66, 0.0), 'wrist.L': (0.21, 0.48, 0.03)}
)
J = {
    'hips': ((0, 0.52, 0), 0.1, 0.08, None),
    'waist': ((0, 0.62, 0), 0.11, 0.085, 'hips'),
    'chest': ((0, 0.75, 0.01), 0.12, 0.09, 'waist'),
    'upper-chest': ((0, 0.84, 0), 0.115, 0.085, 'chest'),
    'neck': ((0, 0.9, 0.005), 0.05, 0.05, 'upper-chest'),
    'jaw': ((0, 0.97, 0.02), 0.085, 0.088, 'neck'),
    'skull': ((0, 1.04, 0.01), 0.105, 0.11, 'jaw'),
    'crown': ((0, 1.1, 0.0), 0.07, 0.075, 'skull'),
    'thigh.L': ((0.065, 0.5, 0), 0.062, 0.062, 'hips'),
    'knee.L': ((0.07, 0.28, 0.02), 0.046, 0.046, 'thigh.L'),
    'ankle.L': ((0.072, 0.1, 0), 0.04, 0.04, 'knee.L'),
    'thigh.R': ((-0.065, 0.5, 0), 0.062, 0.062, 'hips'),
    'knee.R': ((-0.07, 0.28, 0.02), 0.046, 0.046, 'thigh.R'),
    'ankle.R': ((-0.072, 0.1, 0), 0.04, 0.04, 'knee.R'),
    'shoulder.L': ((0.15, 0.84, -0.005), 0.055, 0.055, 'upper-chest'),
    'elbow.L': (ARMS['elbow.L'], 0.048, 0.048, 'shoulder.L'),  # the sleeves a size too big
    'wrist.L': (ARMS['wrist.L'], 0.042, 0.04, 'elbow.L'),
    'shoulder.R': ((-0.15, 0.84, -0.005), 0.055, 0.055, 'upper-chest'),
    'elbow.R': (ARMS['elbow.R'], 0.048, 0.048, 'shoulder.R'),
    'wrist.R': (ARMS['wrist.R'], 0.042, 0.04, 'elbow.R'),
}
body, rig = skin_body(J, 'hips')


def body_paint(c):
    x, y, z = c
    if y > 0.91:
        return SKIN
    if y > 0.4:
        return GREEN if 0.73 < y < 0.77 and abs(x) < 0.13 else HOODIE  # the stripe, round his chest
    if y < 0.11:
        return WHITE
    return JEANS


paint_faces(body, body_paint)
ring('hem', 0.42, 0.125, 0.04, (0, 0), HOODIE, scale_z=0.8)  # the hoodie down to mid-thigh
blobs('hood', [((0, 0.88, -0.09), 0.12, (1.3, 0.6, 0.8))], HOODIE, resolution=0.03)  # down behind his neck
# his face: bored eyes, a small flat mouth; the hair under the cap; the cap on backwards, its pink brim behind
for s in (-1, 1):
    box('eye', (0.02, 0.012, 0.01), (s * 0.034, 1.04, 0.112), INK)
box('mouth', (0.04, 0.008, 0.01), (0.0, 0.96, 0.104), INK)
blobs('hair', [((0, 1.05, -0.03), 0.17, (1.0, 0.9, 1.0))], HAIR, resolution=0.025)
sphere('cap', 0.122, (0, 1.09, -0.005), (1.02, 0.62, 1.05), CAP, (14, 7))
box('brim', (0.19, 0.016, 0.12), (0, 1.075, -0.165), PINK, rot=(-0.12, 0, 0), bevel=0.006)
# chunky white trainers, a pink sole stripe, the gang's green tab
for x in (0.072, -0.072):
    box('trainer', (0.085, 0.06, 0.18), (x, 0.065, 0.03), WHITE, bevel=0.022)
    box('platform', (0.092, 0.035, 0.2), (x, 0.018, 0.033), WHITE, bevel=0.008)
    box('sole-stripe', (0.098, 0.01, 0.206), (x, 0.038, 0.033), PINK)
    box('tab', (0.03, 0.035, 0.01), (x, 0.08, -0.06), GREEN)

W = {k: Vector(J[k][0]) for k in ('elbow.L', 'wrist.L', 'elbow.R', 'wrist.R')}
if not ARMED:
    hand('hand.L', W['wrist.L'], W['wrist.L'] - W['elbow.L'], (-1, 0, 0), SKIN, -1, (0.75, 0.8))
    grip = hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (1, 0, 0.3), SKIN, 1, (1.3, 1.1))
    # the gang's green can, a pink band on it
    rod('can', grip - UP * 0.05, grip + UP * 0.07, 0.03, GREEN, 10)
    rod('can-band', grip + UP * 0.03, grip + UP * 0.045, 0.031, PINK, 10)
else:
    # ---------- the Basbazookan ----------
    oriented_box('sub', SUB, X, UP, Z, (0.3, 0.3, 0.22), CARPET)
    front = SUB + Z * 0.11
    rod('surround', front, front + Z * 0.012, 0.125, GRILLE, 16)
    rod('cone', front + Z * 0.01, front + Z * 0.03, 0.1, GRILLE, 16, r_end=0.07)
    sphere('dust-cap', 0.045, front + Z * 0.03, (1, 1, 0.6), GREEN, (12, 6))
    oriented_box('sticker', SUB + X * -0.151 + UP * 0.07, Z, UP, X, (0.12, 0.05, 0.004), STICKER)  # 3000 W
    # the right hand on the BMX grip under it, the bass remote taped on; the left on its inner corner
    hand('hand.R', W['wrist.R'], Vector((0, 0.15, 1)), (1, 0, 0), SKIN, 1, (1.5, 1.3), (0.4, 0.3, 0.8))
    grip_at = W['wrist.R'] + Vector((0, 0.15, 1)).normalized() * 0.06 + X * 0.022
    rod('bmx-grip', grip_at - X * 0.05, grip_at + X * 0.05, 0.016, CAP, 8)
    rod('grip-post', grip_at, SUB - UP * 0.15 + Z * 0.08, 0.012, STEEL)
    oriented_box('remote', grip_at + UP * 0.03, X, UP, Z, (0.04, 0.02, 0.05), GREEN)
    hand('hand.L', W['wrist.L'], Vector((-1, 0.4, 0.1)), (0, 0, -1), SKIN, 1, (0.7, 0.6))
    # the power cable out of the box, down his back to a pink powerbank gaffer-taped to his hoodie
    back = [SUB + Z * -0.11 + UP * -0.1, Vector((-0.14, 0.75, -0.11)), Vector((-0.07, 0.55, -0.12))]
    for a, b in zip(back, back[1:]):
        rod('cable', a, b, 0.007, CABLE, 5)
    oriented_box('powerbank', Vector((-0.06, 0.52, -0.125)), X, UP, Z, (0.1, 0.06, 0.025), PINK)
    oriented_box('tape', Vector((-0.06, 0.52, -0.14)), X, UP, Z, (0.03, 0.08, 0.008), STEEL)

finish('epa-kid-armed' if ARMED else 'epa-kid', rig, [])
