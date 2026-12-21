# Plåt-Pelle, Skroten's owner, modelled in Blender for the gritty look (docs/plans/npc-drafts/gritty-people.html), as
# Wagge and Conny are. Not decided, not in the game. His look is the game's (src/game/cast/plat-pelle.ts, #1152): the
# yard's boss sizing up your car, arms crossed on his belly, a red work cap with a patch where his yard's logo
# would go, a blåställ with a name tag on it, a big grey beard (his dog Bulten's grey), darker bushy brows with one raised, a welded patch in
# Skroten's orange on his left knee, and work boots. Red is his household's colour: his cap, and Bulten's collar.
#
# The body is grown by the Skin modifier from a stick figure, a pear with the belly out front as Conny's; the beard and
# the moustache are metaballs, the cap a bevelled box with a peak. gritty_kit.py has the paints, the parts and the
# export. He has no weapon. Run headless, then compress as the cars are:
#   blender -b -P docs/plans/npc-drafts/blender/plat_pelle.py -- /tmp/plat-pelle.glb
#   pnpm exec gltfpack -i /tmp/plat-pelle.glb -o docs/plans/npc-drafts/plat-pelle.glb -cc -ke -vpf
import os
import sys

from mathutils import Vector

sys.path.append(os.path.dirname(__file__))
from gritty_kit import (  # noqa: E402
    Paint,
    blobs,
    box,
    finish,
    hand,
    near_segment,
    paint_faces,
    plate,
    ring,
    skin_body,
    sphere,
)

SKIN = Paint('#d9a582', '#7a5a6a', grime=0.15)
WEATHERED = Paint('#c98f72', '#74546a', grime=0.2, speckle=0.4)  # the nose and cheeks, out in the yard all year
BEARD = Paint('#bdb6a8', '#6f6a80', grime=0.1, speckle=0.8)  # Bulten's grey
BROW = Paint('#8a857b', '#5a566e', grime=0, speckle=0.6)  # darker than the beard, so they read on his skin
OVERALL = Paint('#2f4f7f', '#3f3d66', grime=0.5, mud=0.5, speckle=0.4, stain=1)  # the blåställ, oily
LINING = Paint('#3d5e90', '#4a4a72', grime=0.4, mud=0.6)  # the collar and the turned-up cuffs
CAP = Paint('#b8322a', '#5e3a52', grime=0.6, speckle=0.5, stain=2)  # the household's red, oily and sun-worn
TAG = Paint('#ece3cf', '#8a8296', grime=0.5, speckle=0.6, stain=2)  # his name tag, cream gone grey with oil
ORANGE = Paint('#d2692f', '#6a4a52', grime=0.3, scratch=0.3, speckle=0.5)  # Skroten's orange
BOOT = Paint('#3a3d44', '#55526e', grime=0.3, mud=0.9, gloss=0.4, scratch=-0.6)
SOLE = Paint('#5a4a3a', grime=0.4, mud=1)  # brown rubber
INK = Paint('#16110e', grime=0)

# ---------- the body: a stick figure the Skin modifier grows ----------
# name: (position, radius across, radius front to back, parent). Stocky and a little shorter than Wagge: wide in the
# hips, the belly out front, broad shoulders; arms crossed, each forearm resting on the belly's top, the left over the
# right, the hands gripping the other arm. The arms end at the wrist: the hands are built on.
J = {
    'hips': ((0, 0.86, 0), 0.19, 0.15, None),
    'waist': ((0, 1.0, 0.04), 0.2, 0.18, 'hips'),
    'belly': ((0, 1.12, 0.08), 0.2, 0.19, 'waist'),  # out front
    'chest': ((0, 1.3, 0.03), 0.2, 0.14, 'belly'),
    'upper-chest': ((0, 1.42, 0), 0.18, 0.12, 'chest'),
    'neck': ((0, 1.5, 0.01), 0.075, 0.075, 'upper-chest'),  # thick, short
    'jaw': ((0, 1.57, 0.03), 0.096, 0.09, 'neck'),
    'skull': ((0, 1.65, 0.01), 0.105, 0.108, 'jaw'),
    'crown': ((0, 1.71, 0.0), 0.075, 0.078, 'skull'),
    'thigh.L': ((0.11, 0.8, 0), 0.1, 0.1, 'hips'),
    'knee.L': ((0.12, 0.46, 0.02), 0.072, 0.072, 'thigh.L'),
    'ankle.L': ((0.125, 0.13, 0), 0.058, 0.058, 'knee.L'),
    'thigh.R': ((-0.11, 0.8, 0), 0.1, 0.1, 'hips'),
    'knee.R': ((-0.12, 0.46, 0.02), 0.072, 0.072, 'thigh.R'),
    'ankle.R': ((-0.125, 0.13, 0), 0.058, 0.058, 'knee.R'),
    'shoulder.L': ((0.235, 1.42, -0.01), 0.085, 0.085, 'upper-chest'),
    'elbow.L': ((0.31, 1.15, 0.12), 0.062, 0.062, 'shoulder.L'),
    'wrist.L': ((-0.21, 1.24, 0.25), 0.042, 0.036, 'elbow.L'),  # over the other, in front, to his right elbow
    'shoulder.R': ((-0.235, 1.42, -0.01), 0.085, 0.085, 'upper-chest'),
    'elbow.R': ((-0.31, 1.12, 0.11), 0.062, 0.062, 'shoulder.R'),
    'wrist.R': ((0.21, 1.17, 0.24), 0.042, 0.036, 'elbow.R'),  # under it, to his left elbow
}
body, rig = skin_body(J, 'hips')


def body_paint(c):
    x, y, z = c
    if y > 1.53 or (y > 1.46 and abs(x) < 0.08 and z > -0.02):  # the head and the neck
        if 1.6 < y < 1.66 and z > 0.07:
            return WEATHERED
        return SKIN
    if y < 0.035:
        return SOLE
    if y < 0.17:
        return BOOT
    return OVERALL


def arm_paint(c):
    # the sleeves to the wrist: he works in his blåställ with the sleeves down
    for side in ('L', 'R'):
        s, e, w = (J[f'{k}.{side}'][0] for k in ('shoulder', 'elbow', 'wrist'))
        if near_segment(c, s, e, 0.12)[0] or near_segment(c, e, w, 0.1)[0]:
            return OVERALL
    return None


paint_faces(body, lambda c: arm_paint(c) or body_paint(c))

# the collar round his neck, the cuffs turned up over his boots
ring('collar', 1.47, 0.115, 0.05, (0, 0.0), LINING, scale_z=0.9)
for x in (0.125, -0.125):
    ring('cuff', 0.2, 0.068, 0.07, (x, 0), LINING)
# the welded patch on his left knee, in Skroten's orange, raised so it inks
plate('knee-patch', [(-0.055, -0.055), (0.055, -0.055), (0.055, 0.055), (-0.055, 0.055)], 0.46, 0.075, 0.012, ORANGE, x0=0.12)
# a name tag sewn on his chest, on his left, between the beard and the arm: cream, so it reads on the blue
plate('tag', [(-0.05, -0.03), (0.05, -0.03), (0.05, 0.03), (-0.05, 0.03)], 1.33, 0.15, 0.01, TAG, x0=0.12)
plate('tag-name', [(-0.032, -0.006), (0.032, -0.006), (0.032, 0.006), (-0.032, 0.006)], 1.333, 0.16, 0.004, INK, x0=0.12)

# work boots: a foot with a rounded steel toe, and the soles stepping out, so they ink
for x in (0.125, -0.125):
    box('boot', (0.13, 0.1, 0.27), (x, 0.065, 0.05), BOOT, rot=(0, 0.08 if x > 0 else -0.08, 0), bevel=0.035)
    box('sole', (0.145, 0.025, 0.3), (x, 0.0125, 0.055), SOLE, rot=(0, 0.08 if x > 0 else -0.08, 0))

# ---------- the head ----------
# a broad nose gone red in the cold, ears, a squint, bushy brows with the left one raised: he's sizing up your car
box('nose', (0.045, 0.06, 0.045), (0, 1.635, 0.12), WEATHERED, rot=(-0.2, 0, 0), bevel=0.014)
for s in (-1, 1):
    sphere('ear', 0.028, (s * 0.103, 1.64, 0.0), (0.45, 1.1, 0.8), SKIN, (8, 6))
    box('eye', (0.03, 0.009, 0.01), (s * 0.042, 1.664, 0.106), INK)
box('brow', (0.06, 0.024, 0.026), (-0.044, 1.68, 0.104), BROW, rot=(0, 0, -0.1))
box('brow', (0.06, 0.024, 0.026), (0.046, 1.692, 0.102), BROW, rot=(0, 0, 0.18))  # raised, up to the peak
# the beard: full, round and grey, from the sideburns down over his chin onto his chest, melted into one
blobs(
    'beard',
    [
        ((-0.088, 1.62, 0.03), 0.07, (0.55, 1.3, 0.8)),  # the sideburns
        ((0.088, 1.62, 0.03), 0.07, (0.55, 1.3, 0.8)),
        ((0, 1.55, 0.09), 0.15, (1.1, 0.9, 0.8)),  # round the jaw
        ((0, 1.47, 0.13), 0.13, (1.0, 1.0, 0.7)),  # over the chin
        ((0, 1.4, 0.16), 0.1, (0.9, 1.0, 0.6)),  # onto his chest, to a blunt point
    ],
    BEARD,
)
blobs('moustache', [((-0.03, 1.598, 0.12), 0.055, (1.2, 0.55, 0.6)), ((0.03, 1.598, 0.12), 0.055, (1.2, 0.55, 0.6))], BEARD)
# the cap: a work cap with a flat front, fitted to his head, not a round one, a straight peak, and a patch in
# Skroten's orange where his yard's logo would go: square and flat, so a red dome with a white badge (a plumber's) is
# nowhere near
box('cap', (0.21, 0.092, 0.212), (0, 1.738, -0.005), CAP, bevel=0.033)  # snug: no bigger than his head needs
box('peak', (0.18, 0.015, 0.12), (0, 1.696, 0.163), CAP, rot=(0.04, 0, 0), bevel=0.006)  # just over his brows
box('patch', (0.068, 0.04, 0.012), (0, 1.745, 0.107), ORANGE, bevel=0.003)
box('logo', (0.04, 0.009, 0.006), (0, 1.749, 0.114), INK)  # a stand-in for the yard's name

# ---------- the hands, each gripping the other arm ----------
W = {k: Vector(J[k][0]) for k in ('elbow.L', 'wrist.L', 'elbow.R', 'wrist.R')}
hand('hand.L', W['wrist.L'], W['wrist.L'] - W['elbow.L'], (0, 0, -1), SKIN, 1, (1.2, 1.0), (0.5, 0.3, 0.6))
hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (0, 0.3, -1), SKIN, -1, (1.2, 1.0), (0.5, 0.3, 0.6))

# ---------- one mesh, bound to the skeleton ----------
finish(
    'plat-pelle',
    rig,
    [
        {'at': [0.06, 1.08, 0.27], 'radius': 0.09, 'color': '#2a2a30', 'group': 1},  # oil where he wipes his hands
        {'at': [-0.12, 0.46, 0.09], 'radius': 0.07, 'color': '#24242a', 'group': 1},  # and where he kneels
        {'at': [0.1, 0.25, 0.07], 'radius': 0.06, 'color': '#5a4a3a', 'group': 1},  # the yard's mud
        {'at': [0.06, 1.785, 0.1], 'radius': 0.06, 'color': '#3a2a26', 'group': 2},  # an oily thumbprint on the cap
    ],
)
