# EPA-tjej, the EPA gang's girl in her green balaclava, modelled in Blender for the gritty look
# (docs/plans/npc-drafts/gritty-people.html), the second person after wagge.py. Not decided, not in the game.
#
# Short and round on top on sticks and blocks, a hook at the back (the ponytail) where Wagge's is in front. Dark in
# the middle, bright at both ends: the balaclava in the gang's green and the white platform trainers, spotless, the
# gang's joke. She is nobody real, and no act's look. Liberties taken in this round: she's filming you on her phone,
# its case wearing an LGF sign (the orange slow-vehicle triangle every EPA tractor carries), blowing a pink bubble
# through the balaclava's mouth hole, the other hand on her cocked hip; a quilted puffer with its hood down. With
# --armed she fires Dunken 1 from the hip instead (the weapon drafts, ../../paintball-pistol/README.md): a Bluetooth
# speaker taped to a plastic pipe, its pink dans in an upside-down PET bottle, the gang's green LEDs and the LGF sign.
# gritty_kit.py has the paints, the parts and the export. Run headless, then compress as the cars are:
#   blender -b -P docs/plans/npc-drafts/blender/epa_girl.py -- /tmp/epa-girl.glb [--armed]
#   pnpm exec gltfpack -i /tmp/epa-girl.glb -o docs/plans/npc-drafts/epa-girl.glb -cc -ke -vpf
import math
import os
import sys

from mathutils import Vector

sys.path.append(os.path.dirname(__file__))
from gritty_kit import (  # noqa: E402
    ARMED,
    Paint,
    hand,
    oriented_box,
    oriented_plate,
    rod,
    blobs,
    box,
    finish,
    paint_faces,
    plate,
    ring,
    skin_body,
    sphere,
)

KNIT = Paint('#3fbf4a', '#3a6a5a', grime=0.1, speckle=0.5)  # the balaclava: the gang's green, knitted
SKIN = Paint('#e0b394', '#8a6a78', grime=0)
PUFFER = Paint('#3c4048', '#5c5a7a', grime=0.25, gloss=0.45)  # nylon, lifted off the ink
GREEN = Paint('#3fbf4a', '#3a6a5a', grime=0.15)  # the gang's stripe
LEGGINGS = Paint('#34363d', '#55557a', grime=0.3, mud=0.15, speckle=0.3)
WHITE = Paint('#f2f0ea', '#a9a6c0', grime=0, gloss=0.3)  # spotless
SOLE = Paint('#3fbf4a', '#3a6a5a', grime=0)
HAIR = Paint('#e2c27e', '#8a7a7a', grime=0, gloss=0.6, speckle=0.3)
BUBBLE = Paint('#ff9fd0', '#b06a9a', grime=0, gloss=1)
PHONE = Paint('#24262c', '#33334a', grime=0, gloss=1)
LGF = Paint('#ee6a1c', '#9a4a3a', grime=0.1, gloss=0.6)  # the slow-vehicle triangle, reflective orange
LGF_RIM = Paint('#b8322a', '#6a2a3a', grime=0.1)
INK = Paint('#16110e', grime=0)
EPA_BLACK = Paint('#2a2c31', '#4a4a66', grime=0.15, gloss=0.3)  # matte black plastic
PVC = Paint('#c9ced1', '#6e7088', grime=0.35, scratch=0.4)
TAPE = Paint('#9fa2a5', '#5e6074', grime=0.4, gloss=0.4, speckle=0.4)  # duct tape
GRILLE = Paint('#4a4d55', '#33334a', grime=0.1, speckle=0.8)
DANS = Paint('#f2a9d0', '#a06a90', grime=0, gloss=1)  # the dans ammo's pink, through the bottle
CAP = Paint('#d23a2a', '#7a2a3a', grime=0.1, gloss=0.5)
LED = Paint('#4ef05a', '#3fbf4a', grime=0, gloss=1)

TRI = [(0, 0.032), (0.03, -0.02), (-0.03, -0.02)]  # the LGF sign's outline, point up
UP = Vector((0, 1, 0))

# ---------- the body ----------
# Her weight on her right leg, the hip cocked out to that side, the left knee bent and forward. Unarmed, her right hand
# is up at her chest with the phone and her left on her hip; armed, her right holds Dunken's grip at her hip and her
# left steadies the pipe. The arms end at the wrist: the hands are built on.
if ARMED:
    AIM = Vector((0.08, 0.0, 1)).normalized()  # Dunken points a little across her body
    R_ALONG, R_PALM = Vector((0, -0.3, 1)).normalized(), Vector((1, 0, 0))
    WRIST_R = Vector((-0.24, 0.98, 0.1))
    GRIP = WRIST_R + R_ALONG * 0.06 + R_PALM * 0.022  # as hand() puts it
    PIPE = GRIP + UP * 0.085  # the pipe's line, along AIM from here
    L_ALONG, L_PALM = Vector((-0.5, 0.1, 0.85)).normalized(), Vector((0, 1, 0))
    WRIST_L = PIPE + AIM * 0.23 - UP * 0.05 - L_ALONG * 0.045  # the palm under the pipe
    ARMS = {
        'elbow.L': (0.06, 1.08, 0.12),
        'wrist.L': tuple(WRIST_L),
        'elbow.R': (-0.3, 1.1, -0.05),
        'wrist.R': tuple(WRIST_R),
    }
else:
    ARMS = {
        'elbow.L': (0.33, 1.1, -0.06),
        'wrist.L': (0.2, 0.95, 0.0),
        'elbow.R': (-0.28, 1.1, 0.08),
        'wrist.R': (-0.17, 1.2, 0.2),
    }
J = {
    'hips': ((-0.015, 0.86, 0), 0.13, 0.1, None),
    'waist': ((-0.005, 1.0, 0), 0.115, 0.085, 'hips'),
    'chest': ((0, 1.18, 0.01), 0.14, 0.1, 'waist'),
    'upper-chest': ((0, 1.3, 0), 0.13, 0.095, 'chest'),
    'neck': ((0.005, 1.39, 0.01), 0.058, 0.058, 'upper-chest'),
    'jaw': ((0.01, 1.47, 0.025), 0.08, 0.085, 'neck'),
    'skull': ((0.01, 1.54, 0.01), 0.1, 0.105, 'jaw'),
    'crown': ((0.01, 1.6, 0.0), 0.07, 0.075, 'skull'),
    'thigh.L': ((0.075, 0.83, 0), 0.075, 0.075, 'hips'),
    'knee.L': ((0.1, 0.47, 0.06), 0.055, 0.055, 'thigh.L'),
    'ankle.L': ((0.11, 0.14, 0.03), 0.045, 0.045, 'knee.L'),
    'thigh.R': ((-0.1, 0.83, 0), 0.075, 0.075, 'hips'),
    'knee.R': ((-0.11, 0.47, 0.0), 0.055, 0.055, 'thigh.R'),
    'ankle.R': ((-0.115, 0.14, 0), 0.045, 0.045, 'knee.R'),
    'shoulder.L': ((0.19, 1.31, -0.01), 0.06, 0.06, 'upper-chest'),
    'elbow.L': (ARMS['elbow.L'], 0.045, 0.045, 'shoulder.L'),
    'wrist.L': (ARMS['wrist.L'], 0.03, 0.025, 'elbow.L'),
    'shoulder.R': ((-0.19, 1.31, -0.01), 0.06, 0.06, 'upper-chest'),
    'elbow.R': (ARMS['elbow.R'], 0.045, 0.045, 'shoulder.R'),
    'wrist.R': (ARMS['wrist.R'], 0.03, 0.025, 'elbow.R'),
}
body, rig = skin_body(J, 'hips')

FACE_Z = 0.07  # in front of this, a face looks forward


def body_paint(c):
    x, y, z = c
    # the balaclava comes down over her neck to the collar, so her head sits on her shoulders
    if y > 1.36 and abs(x) < 0.1:
        # the balaclava: a band of skin for the eyes, a hole for the mouth
        if 1.525 < y < 1.565 and z > FACE_Z and abs(x - 0.01) < 0.075:
            return SKIN
        if 1.455 < y < 1.49 and z > FACE_Z + 0.01 and abs(x - 0.01) < 0.032:
            return SKIN
        return KNIT
    if y < 0.16:
        return WHITE
    return LEGGINGS


paint_faces(body, body_paint)

# ---------- the puffer: quilted bands melted from metaballs, sleeves in puffs, the hood down ----------
balls = []
for y, r in ((1.07, 0.13), (1.19, 0.14), (1.31, 0.13)):  # three bands, pinched in between
    for i in range(8):
        a = i / 8 * math.tau
        balls.append(((math.sin(a) * 0.11, y, math.cos(a) * 0.075), r, (1, 0.7, 1)))
for side in ('L', 'R'):
    s, e, w = (J[f'{j}.{side}'][0] for j in ('shoulder', 'elbow', 'wrist'))
    for a, b in ((s, e), (e, w)):
        for t in (0.2, 0.75):  # two puffs a segment
            p = tuple(a[k] + (b[k] - a[k]) * t for k in range(3))
            balls.append((p, 0.1, (1, 1, 1)))
balls.append(((0.0, 1.36, -0.11), 0.13, (1.3, 0.6, 0.8)))  # the hood, down behind her neck


blobs('puffer', balls, PUFFER, resolution=0.03)
# the gang's green stripe, all the way round the middle band and standing proud of it, so it reads from behind too
ring('stripe', 1.195, 0.205, 0.045, (0, 0), GREEN, scale_z=0.8, segments=20)
ring('collar', 1.395, 0.075, 0.075, (0.005, 0.01), PUFFER, scale_z=0.9)

# ---------- the head: ponytail, eyes, the bubble ----------
blobs(
    'ponytail',
    [
        # close enough to melt into one tail: a metaball's surface lies at about 0.6 of its radius
        ((0.01, 1.63, -0.07), 0.09, (1, 1, 1)),
        ((0.01, 1.655, -0.13), 0.09, (0.9, 0.9, 1.1)),
        ((0.01, 1.61, -0.185), 0.085, (0.8, 1.1, 0.8)),
        ((0.013, 1.55, -0.205), 0.08, (0.7, 1.1, 0.7)),
        ((0.016, 1.49, -0.21), 0.07, (0.65, 1.1, 0.65)),
        ((0.02, 1.43, -0.205), 0.055, (0.6, 1.1, 0.6)),
    ],
    HAIR,
)
sphere('scrunchie', 0.03, (0.01, 1.625, -0.07), (1.2, 0.8, 1.2), KNIT, (10, 6))
for s in (-1, 1):
    box('eye', (0.02, 0.013, 0.01), (0.01 + s * 0.032, 1.545, 0.112), INK)
sphere('bubble', 0.055, (0.012, 1.47, 0.16), (1, 1, 0.95), BUBBLE, (14, 10))

# ---------- the hands, and what's in them ----------
W = {k: Vector(J[k][0]) for k in ('elbow.L', 'wrist.L', 'elbow.R', 'wrist.R')}


def lgf(name, centre, u, v, w):
    """The slow-vehicle triangle: a red rim and the reflective orange inside it, facing along w."""
    oriented_plate(f'{name}-rim', centre, u, v, w, [(x * 1.3, y * 1.3) for x, y in TRI], 0.004, LGF_RIM)
    oriented_plate(name, centre + w * 0.003, u, v, w, TRI, 0.003, LGF)


if not ARMED:
    # on her hip, knuckles in
    hand('hand.L', W['wrist.L'], W['wrist.L'] - W['elbow.L'], (-1, 0, 0), SKIN, 1, (0.6, 0.5))
    # the phone, filming you: held upright by its lower half, its back to you with the LGF sign on its case
    grip = hand('hand.R', W['wrist.R'], W['wrist.R'] - W['elbow.R'], (1, 0, 0.3), SKIN, -1, (1.2, 1.0))
    phone = grip + UP * 0.05 + Vector((0.01, 0, 0.012))
    X, Z = Vector((1, 0, 0)), Vector((0, 0, 1))
    oriented_box('phone', phone, X, UP, Z, (0.075, 0.15, 0.012), PHONE)
    lgf('lgf', phone + UP * -0.012 + Z * 0.006, X, UP, Z)
    box('lens', (0.012, 0.012, 0.004), tuple(phone + UP * 0.055 + X * -0.022 + Z * 0.008), INK)
else:
    # ---------- Dunken 1, at her hip ----------
    hand('hand.R', W['wrist.R'], R_ALONG, R_PALM, SKIN, 1, (1.5, 1.3), (0.4, 0.3, 0.8))
    hand('hand.L', W['wrist.L'], L_ALONG, L_PALM, SKIN, -1, (0.7, 0.8))
    side = UP.cross(AIM).normalized()
    at = lambda t, lift=0.0: PIPE + AIM * t + UP * lift  # noqa: E731
    rod('grip', GRIP - UP * 0.045, at(0.0), 0.016, EPA_BLACK)
    box('trigger', (0.008, 0.03, 0.02), tuple(at(0.04, -0.04)), EPA_BLACK)
    rod('pipe', at(-0.09), at(0.3), 0.026, PVC, 10)
    rod('collar', at(-0.01), at(0.02), 0.029, PVC, 10)
    rod('tape', at(0.21), at(0.25), 0.028, TAPE, 10)
    # the speaker, taped on the pipe's end, its cone at the front, green LEDs under it and the LGF sign on its side
    oriented_box('speaker', at(0.34), side, AIM, UP, (0.075, 0.09, 0.07), EPA_BLACK)
    rod('cone', at(0.385), at(0.392), 0.027, GRILLE, 10)
    oriented_box('led', at(0.34, -0.038), side, AIM, UP, (0.077, 0.07, 0.006), LED)
    lgf('lgf', at(0.34) + side * 0.0385, AIM, UP, side)
    # the dans, upside down in a PET bottle on the pipe: its red cap down, the pink showing through
    rod('cap', at(0.06, 0.024), at(0.06, 0.045), 0.012, CAP, 8)
    rod('bottle', at(0.06, 0.045), at(0.06, 0.13), 0.025, DANS, 10)
    rod('bottle-neck', at(0.06, 0.04), at(0.06, 0.055), 0.016, DANS, 8, r_end=0.025)

# ---------- chunky platform trainers ----------
for x, z, yaw in ((0.11, 0.06, 0.25), (-0.115, 0.03, -0.1)):
    box('trainer', (0.095, 0.07, 0.22), (x, 0.09, z + 0.03), WHITE, rot=(0, yaw, 0), bevel=0.028)
    box('platform', (0.105, 0.05, 0.245), (x, 0.025, z + 0.035), WHITE, rot=(0, yaw, 0), bevel=0.01)
    box('sole-stripe', (0.112, 0.012, 0.252), (x, 0.052, z + 0.035), SOLE, rot=(0, yaw, 0))
    box('tab', (0.035, 0.04, 0.012), (x - math.sin(yaw) * 0.1, 0.1, z - math.cos(yaw) * 0.08), GREEN, rot=(0, yaw, 0))

finish('epa-girl-armed' if ARMED else 'epa-girl', rig, [])
