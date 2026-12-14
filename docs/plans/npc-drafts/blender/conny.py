# Conny, Wagge's sidekick, modelled in Blender for the gritty look (docs/plans/npc-drafts/gritty-people.html). Not
# decided, not in the game. A quick one, to get a feel for the style across the cast.
#
# 1.70 m with the mullet, a pear where Wagge is an inverted triangle: wide at the hips, the belly out front, short
# legs. The pair's cream tee, too short now, so a strip of belly shows over the belt; a dark denim vest that won't close
# over it, with the rust fox of Wagge's tail sewn on its back; a grin. With --armed he swings Domkraften overhead
# (raggare-brawlers.md): the car jack, its brass screw the part that visibly works.
#   blender -b -P docs/plans/npc-drafts/blender/conny.py -- /tmp/conny.glb [--armed]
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
    near_segment,
    oriented_box,
    paint_faces,
    plate,
    ring,
    rod,
    shell,
    skin_body,
    sphere,
)

SKIN = Paint('#d4a07e', '#7e5a6a', grime=0.12)
TEE = Paint('#ddd3bd', '#8a7f99', grime=0.4, stain=1)  # never washed: broken in
VEST = Paint('#2b3f60', '#4a4a70', grime=0.35, speckle=0.5)
DENIM = Paint('#3d5a85', '#4f4d72', grime=0.45, mud=0.4, speckle=0.5)
CUFF = Paint('#8fa3bd', '#5c5a80', grime=0.35, mud=0.5)
BOOT = Paint('#2e2826', '#5a5470', grime=0.3, mud=0.8, gloss=0.5, scratch=-0.6)
SOLE = Paint('#e6dcc4', grime=0.5, mud=1)
BELT = Paint('#262020', grime=0.2, gloss=0.4)
HAIR = Paint('#b89a62', '#7a6a6a', grime=0, gloss=0.3, speckle=0.4)  # the mullet
RUST = Paint('#a24e27', '#5e4058', grime=0.2, speckle=0.6)
TEETH = Paint('#efe6cf', grime=0.1)
MOUTH = Paint('#5a352c', grime=0)
INK = Paint('#16110e', grime=0)
JACK = Paint('#8e959b', '#4a4a60', grime=0.5, gloss=0.4, scratch=-0.5)  # the jack's steel, scuffed
BRASS = Paint('#b8913f', '#6a5a3a', grime=0.2, gloss=0.9)  # its screw, the part that works

ARMS = (
    {'elbow.L': (0.33, 1.6, 0.04), 'wrist.L': (0.19, 1.83, 0.08), 'elbow.R': (-0.33, 1.6, 0.04), 'wrist.R': (-0.19, 1.83, 0.08)}
    if ARMED
    else {'elbow.L': (0.32, 1.07, 0.0), 'wrist.L': (0.33, 0.84, 0.06), 'elbow.R': (-0.32, 1.07, 0.0), 'wrist.R': (-0.32, 0.84, 0.07)}
)
J = {
    'hips': ((0, 0.8, 0), 0.2, 0.15, None),  # the pear's bottom
    'waist': ((0, 0.94, 0.03), 0.2, 0.17, 'hips'),
    'belly': ((0, 1.06, 0.07), 0.19, 0.18, 'waist'),  # out front
    'chest': ((0, 1.24, 0.02), 0.17, 0.13, 'belly'),
    'upper-chest': ((0, 1.35, 0), 0.155, 0.11, 'chest'),
    'neck': ((0, 1.42, 0.01), 0.072, 0.072, 'upper-chest'),  # hardly a neck
    'jaw': ((0, 1.49, 0.03), 0.095, 0.09, 'neck'),
    'skull': ((0, 1.56, 0.01), 0.105, 0.108, 'jaw'),
    'crown': ((0, 1.62, 0.0), 0.075, 0.078, 'skull'),
    'thigh.L': ((0.12, 0.74, 0), 0.1, 0.1, 'hips'),
    'knee.L': ((0.13, 0.42, 0.02), 0.07, 0.07, 'thigh.L'),
    'ankle.L': ((0.13, 0.13, 0), 0.055, 0.055, 'knee.L'),
    'thigh.R': ((-0.12, 0.74, 0), 0.1, 0.1, 'hips'),
    'knee.R': ((-0.13, 0.42, 0.02), 0.07, 0.07, 'thigh.R'),
    'ankle.R': ((-0.13, 0.13, 0), 0.055, 0.055, 'knee.R'),
    'shoulder.L': ((0.22, 1.34, -0.01), 0.075, 0.075, 'upper-chest'),
    'elbow.L': (ARMS['elbow.L'], 0.058, 0.058, 'shoulder.L'),
    'wrist.L': (ARMS['wrist.L'], 0.036, 0.03, 'elbow.L'),
    'shoulder.R': ((-0.22, 1.34, -0.01), 0.075, 0.075, 'upper-chest'),
    'elbow.R': (ARMS['elbow.R'], 0.058, 0.058, 'shoulder.R'),
    'wrist.R': (ARMS['wrist.R'], 0.036, 0.03, 'elbow.R'),
}
body, rig = skin_body(J, 'hips')


def body_paint(c):
    x, y, z = c
    for side in ('L', 'R'):  # the arms: the tee's short sleeves near the shoulder, then bare
        near, t = near_segment(c, J[f'shoulder.{side}'][0], J[f'elbow.{side}'][0], 0.1)
        if near:
            return TEE if t < 0.35 else SKIN
        if near_segment(c, J[f'elbow.{side}'][0], J[f'wrist.{side}'][0], 0.08)[0]:
            return SKIN
    if y > 1.43:
        return SKIN
    if y > 0.93:
        return TEE
    if y > 0.87 and z > 0.08:
        return SKIN  # the tee rides up: a strip of belly over the belt
    if y < 0.035:
        return SOLE
    if y < 0.17:
        return BOOT
    return DENIM


paint_faces(body, body_paint)


# the vest, open in front, that won't close over the belly
def on_vest(c):
    x, y, z = c
    return 0.92 < y < 1.42 and abs(x) < 0.25 and not (z > 0.02 and abs(x) < 0.11)


paint_faces(shell(body, on_vest, 0.015, 0.01, 'vest'), lambda _c: VEST)
fox = [(0, -0.1), (0.1, 0.012), (0.092, 0.1), (0.042, 0.042), (-0.042, 0.042), (-0.092, 0.1), (-0.1, 0.012)]
plate('fox', fox, 1.16, -0.19, -0.012, RUST)  # Wagge's fox on his back, where the chase camera sees it
for s in (-1, 1):
    box('fox-eye', (0.026, 0.012, 0.005), (s * 0.032, 1.175, -0.204), INK)
ring('belt', 0.875, 0.2, 0.045, (0, 0.035), BELT, scale_z=0.85)
for x in (0.13, -0.13):
    ring('cuff', 0.21, 0.068, 0.06, (x, 0), CUFF)
    box('boot', (0.12, 0.085, 0.25), (x, 0.06, 0.05), BOOT, bevel=0.03)
    box('sole', (0.13, 0.025, 0.29), (x, 0.0125, 0.06), SOLE)
# the face: a grin with teeth, small eyes, a nose, brows; the mullet down to the vest's collar
for s in (-1, 1):
    box('eye', (0.02, 0.014, 0.01), (s * 0.038, 1.565, 0.112), INK)
    box('brow', (0.045, 0.012, 0.016), (s * 0.038, 1.59, 0.11), HAIR)
box('nose', (0.035, 0.045, 0.04), (0, 1.535, 0.125), SKIN, bevel=0.012)
box('grin', (0.075, 0.025, 0.012), (0, 1.49, 0.122), MOUTH, bevel=0.004)
box('teeth', (0.06, 0.012, 0.01), (0, 1.495, 0.127), TEETH)
blobs(
    'mullet',
    [
        ((0, 1.6, -0.02), 0.175, (1.05, 0.7, 1.0)),  # flat on top
        ((0, 1.5, -0.1), 0.15, (1.1, 1.2, 0.6)),
        ((0, 1.4, -0.12), 0.12, (1.0, 1.1, 0.5)),  # down to the collar, business in front
    ],
    HAIR,
    resolution=0.025,
)

W = {k: Vector(J[k][0]) for k in ('elbow.L', 'wrist.L', 'elbow.R', 'wrist.R')}
if not ARMED:
    hand('hand.L', W['wrist.L'], W['wrist.L'] - W['elbow.L'], (-1, 0, 0), SKIN, -1, (0.75, 0.8))
    hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (1, 0, 0), SKIN, 1, (0.75, 0.8))
else:
    # ---------- Domkraften, overhead ----------
    # a scissor jack seen side-on above his head: four bars in a diamond, the brass screw through its waist, a base and
    # a saddle; his hands round the bars below the screw
    c = Vector((0, 1.91, 0.09))  # low enough that the bars run through his fists
    left, right = c + Vector((-0.2, 0, 0)), c + Vector((0.2, 0, 0))
    top, bottom = c + Vector((0, 0.11, 0)), c + Vector((0, -0.11, 0))
    for a, b in ((left, top), (top, right), (right, bottom), (bottom, left)):
        d = (b - a).normalized()
        oriented_box('bar', (a + b) / 2, d.cross(Vector((0, 0, 1))), d, Vector((0, 0, 1)), (0.024, (b - a).length + 0.02, 0.03), JACK)
    rod('screw', left - Vector((0.08, 0, 0)), right + Vector((0.03, 0, 0)), 0.011, BRASS, 8)
    sphere('crank-eye', 0.022, left - Vector((0.09, 0, 0)), (1, 1, 0.6), BRASS, (8, 6))
    box('base', (0.13, 0.025, 0.08), tuple(bottom - Vector((0, 0.02, 0))), JACK)
    box('saddle', (0.08, 0.03, 0.06), tuple(top + Vector((0, 0.02, 0))), JACK, bevel=0.006)
    for side, w in (('L', W['wrist.L']), ('R', W['wrist.R'])):
        hand(f'hand.{side}', w, Vector((0, 1, 0.1)), (-1 if side == 'L' else 1, 0, 0), SKIN, 1 if side == 'L' else -1, (1.5, 1.3), (0.4, 0.3, 0.8))

finish(
    'conny-armed' if ARMED else 'conny',
    rig,
    [{'at': [0.04, 1.06, 0.24], 'radius': 0.09, 'color': '#6a5a3a', 'group': 1}],  # where the belly meets everything
)
