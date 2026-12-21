# Wagge, the tall raggare, modelled in Blender for the gritty look (docs/plans/npc-drafts/gritty-people.html): a first
# try at a person imported like the cars, on his own, before any shared skeleton. Not decided, not in the game.
#
# The body is one continuous mesh grown from a stick figure by the Skin modifier and smoothed, so there are no seams
# between parts; the stick figure is also his skeleton. The jacket is a shell over the torso, the quiff and the fox
# tail are metaballs, and the small parts (glasses, buckle, hands) are simple solids. With --armed he rests
# Hjulkorset on his shoulder, the lug wrench in its full build (black lacquer, chrome, fox-rust flames, a fuzzy die:
# raggare-brawlers.md). gritty_kit.py has the paints, the parts and the export. Run headless, then compress as the
# cars are:
#   blender -b -P docs/plans/npc-drafts/blender/wagge.py -- /tmp/wagge.glb [--armed]
#   pnpm exec gltfpack -i /tmp/wagge.glb -o docs/plans/npc-drafts/wagge.glb -cc -ke -vpf
# -vpf keeps the positions in metres: the material reads its noise and stains from them.
import os
import sys

from mathutils import Vector

sys.path.append(os.path.dirname(__file__))
from gritty_kit import (  # noqa: E402
    ARMED,
    Paint,
    hand,
    blobs,
    box,
    finish,
    near_segment,
    paint_faces,
    plate,
    ring,
    rod,
    shell,
    skin_body,
    sphere,
)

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
LACQUER = Paint('#1e1b1b', '#5a5470', grime=0.1, gloss=0.9, scratch=-0.4)  # Hjulkorset's black lacquer
CREAM = Paint('#efe9dc', grime=0.3, speckle=0.8)  # the fuzzy die, the cream of the raggare's soles


# ---------- the body: a stick figure the Skin modifier grows ----------
# name: (position, radius across, radius front to back, parent). The radii make the inverted triangle: a narrow
# waist, a wide chest; his weight on his left leg, the right a little out; the left thumb hooked in his belt, the right
# arm hanging, or raised with the wrench on his shoulder. The arms end at the wrist: the hands are built on.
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
    'wrist.L': ((0.2, 1.03, 0.12), 0.034, 0.028, 'elbow.L'),
    'shoulder.R': ((-0.24, 1.46, -0.01), 0.075, 0.075, 'upper-chest'),
    'elbow.R': ((-0.35, 1.25, 0.1) if ARMED else (-0.31, 1.17, -0.02), 0.052, 0.052, 'shoulder.R'),
    'wrist.R': ((-0.27, 1.47, 0.14) if ARMED else (-0.335, 0.94, 0.03), 0.034, 0.028, 'elbow.R'),
}
body, rig = skin_body(J, 'hips')


def body_paint(c):
    x, y, z = c
    arm = abs(x) > 0.2 and y > 0.9
    if y > 1.66 or (y > 1.55 and abs(x) < 0.09):  # the head and neck
        if y < 1.73 and z > -0.02 and y > 1.62:
            return STUBBLE
        return SKIN
    if arm:
        return SKIN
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
        s, e = J[f'shoulder.{side}'][0], J[f'elbow.{side}'][0]
        near, t = near_segment((x, y, z), s, e, 0.11)
        if near and t < 0.92:
            return LEATHER
        if near_segment((x, y, z), e, J[f'wrist.{side}'][0], 0.09)[0]:
            return SKIN
    return None


paint_faces(body, lambda c: arm_paint(c) or body_paint(c))

# ---------- the jacket: a cropped shell over the chest, open in front, collar up ----------
def on_jacket(c):
    x, y, z = c
    on_torso = 1.13 < y < 1.6 and abs(x) < 0.27
    return on_torso and not (z > 0.03 and abs(x) < 0.085) and not (y > 1.52 and abs(x) < 0.07 and z > 0)


jacket = shell(body, on_jacket, 0.022, 0.012, 'jacket')


def jacket_paint(c):
    x, y, z = c
    # worn through to the grain where it creases: the shoulders' tops
    return LEATHER_WORN if y > 1.44 and abs(x) > 0.15 else LEATHER


paint_faces(jacket, jacket_paint)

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
box('nose', (0.032, 0.062, 0.04), (0.016, 1.775, 0.122), SKIN, rot=(-0.25, 0, 0.12), bevel=0.01)
for s in (-1, 1):
    sphere('ear', 0.026, (0.01 + s * 0.1, 1.775, 0.0), (0.45, 1.1, 0.8), SKIN, (8, 6))
    lens = sphere('lens', 0.035, (0.01 + s * 0.042, 1.795, 0.112), (1.05, 0.82, 0.32), LENS_CRACKED if s > 0 else LENS, (10, 6))
    lens.rotation_euler = (0, s * 0.18, 0)  # tilted in the face plane into a teardrop, as box() turns a roll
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
plate('fox', fox, 1.33, -0.172, -0.015, RUST)
for s in (-1, 1):
    box('fox-eye', (0.035, 0.016, 0.006), (s * 0.042, 1.35, -0.19), INK)
# the wallet chain: a loop of chrome off his hip
pts = [(-0.13, 0.99, 0.1), (-0.19, 0.86, 0.06), (-0.2, 0.85, -0.04), (-0.15, 0.93, -0.12)]
for a, b in zip(pts, pts[1:]):
    rod('chain', a, b, 0.007, CHROME, 4)
# ---------- the hands ----------
W = {k: Vector(J[k][0]) for k in ('elbow.L', 'wrist.L', 'elbow.R', 'wrist.R')}
# the left, its thumb hooked behind the belt and the fingers hanging over it
hand('hand.L', W['wrist.L'], W['wrist.L'] - W['elbow.L'], (-0.3, 0, -1), SKIN, 1, (0.5, 0.5), (0.3, 0.2, 1.0))
if not ARMED:
    # the right, hanging loose by his thigh
    hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (1, 0, 0.2), SKIN, -1, (0.75, 0.8))
else:
    # the right, a fist round Hjulkorset's handle, the wrench back over his shoulder
    grip = hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (0.4, 0, -1), SKIN, -1, (1.5, 1.3), (0.4, 0.3, 0.8))
    # ---------- Hjulkorset: the lug wrench, the full kit ----------
    back = Vector((0.05, 0.4, -1)).normalized()  # from his fist back over his shoulder
    across = back.cross(Vector((0, 1, 0))).normalized()
    centre = grip + back * 0.15
    sphere('hub', 0.026, centre, (1, 1, 1), CHROME, (8, 6))
    for d in (back, -back, across, -across):
        rod('arm', centre, centre + d * 0.2, 0.0135, LACQUER)
        rod('flame', centre, centre + d * 0.075, 0.021, RUST, 6, r_end=0.012)  # the fox-rust flames lick out of the hub
        rod('socket', centre + d * 0.2, centre + d * 0.245, 0.023, CHROME)
    # the fuzzy die on a short chain off one socket
    tip = centre + across * 0.245
    rod('die-chain', tip, tip + Vector((0, -0.05, 0)), 0.004, CHROME, 4)
    die = tip + Vector((0, -0.075, 0))
    box('die', (0.045, 0.045, 0.045), die, CREAM, rot=(0.3, 0.5, 0.2), bevel=0.01)
    for o in ((-0.01, 0.01), (0.01, -0.01)):
        box('pip', (0.009, 0.009, 0.006), (die.x + o[0], die.y + o[1], die.z + 0.026), INK, rot=(0.3, 0.5, 0.2))

# ---------- one mesh, bound to the skeleton ----------
finish(
    'wagge-armed' if ARMED else 'wagge',
    rig,
    [
        {'at': [0.05, 1.13, 0.115], 'radius': 0.08, 'color': '#4a3a2a', 'group': 1},  # a palm wiped on the belly
        {'at': [-0.145, 0.54, 0.085], 'radius': 0.065, 'color': '#8ea2bb', 'group': 2},  # knees worn pale
        {'at': [0.115, 0.54, 0.085], 'radius': 0.065, 'color': '#8ea2bb', 'group': 2},
    ],
)
