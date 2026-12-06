# EPA-tjej, the EPA gang's girl in her pink balaclava, modelled in Blender for the gritty look
# (docs/plans/npc-drafts/gritty-people.html), the second person after wagge.py. Not decided, not in the game.
#
# Short and round on top on sticks and blocks, a hook at the back (the ponytail) where Wagge's is in front. Dark in
# the middle, light at both ends: the pink balaclava and the white platform trainers, spotless, the gang's joke. The
# balaclava is the Fröken Snusk nod and nothing more. Liberties taken in this round: she's filming you on her phone,
# its case wearing an LGF sign (the orange slow-vehicle triangle every EPA tractor carries), blowing a pink bubble
# through the balaclava's mouth hole, the other hand on her cocked hip; a quilted puffer with its hood down.
# gritty_kit.py has the paints, the parts and the export. Run headless, then compress as the cars are:
#   blender -b -P docs/plans/npc-drafts/blender/epa_girl.py -- /tmp/epa-girl.glb
#   npx gltfpack -i /tmp/epa-girl.glb -o docs/plans/npc-drafts/epa-girl.glb -cc -ke -vpf
import math
import os
import sys

sys.path.append(os.path.dirname(__file__))
from gritty_kit import (  # noqa: E402
    Paint,
    blobs,
    box,
    finish,
    near_segment,
    paint_faces,
    plate,
    ring,
    skin_body,
    sphere,
)

PINK = Paint('#e886b4', '#8a5a8a', grime=0.1, speckle=0.5)  # knitted
SKIN = Paint('#e0b394', '#8a6a78', grime=0)
PUFFER = Paint('#3c4048', '#5c5a7a', grime=0.25, gloss=0.45)  # nylon, lifted off the ink
GREEN = Paint('#3fbf4a', '#3a6a5a', grime=0.15)  # the gang's stripe
LEGGINGS = Paint('#34363d', '#55557a', grime=0.3, mud=0.15, speckle=0.3)
WHITE = Paint('#f2f0ea', '#a9a6c0', grime=0, gloss=0.3)  # spotless
SOLE_PINK = Paint('#ef8fbf', '#9a6a9a', grime=0)
HAIR = Paint('#e2c27e', '#8a7a7a', grime=0, gloss=0.6, speckle=0.3)
BUBBLE = Paint('#ff9fd0', '#b06a9a', grime=0, gloss=1)
PHONE = Paint('#24262c', '#33334a', grime=0, gloss=1)
LGF = Paint('#ee6a1c', '#9a4a3a', grime=0.1, gloss=0.6)  # the slow-vehicle triangle, reflective orange
LGF_RIM = Paint('#b8322a', '#6a2a3a', grime=0.1)
INK = Paint('#16110e', grime=0)

# ---------- the body ----------
# Her weight on her right leg, the hip cocked out to that side, the left knee bent and forward; the right hand up at
# her chest with the phone, the left on her hip.
J = {
    'hips': ((-0.015, 0.86, 0), 0.13, 0.1, None),
    'waist': ((-0.005, 1.0, 0), 0.115, 0.085, 'hips'),
    'chest': ((0, 1.18, 0.01), 0.14, 0.1, 'waist'),
    'upper-chest': ((0, 1.3, 0), 0.13, 0.095, 'chest'),
    'neck': ((0.005, 1.39, 0.01), 0.048, 0.048, 'upper-chest'),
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
    'elbow.L': ((0.33, 1.1, -0.06), 0.045, 0.045, 'shoulder.L'),
    'wrist.L': ((0.2, 0.95, 0.0), 0.032, 0.026, 'elbow.L'),
    'hand.L': ((0.16, 0.93, 0.02), 0.042, 0.026, 'wrist.L'),
    'shoulder.R': ((-0.19, 1.31, -0.01), 0.06, 0.06, 'upper-chest'),
    'elbow.R': ((-0.28, 1.1, 0.08), 0.045, 0.045, 'shoulder.R'),
    'wrist.R': ((-0.17, 1.2, 0.2), 0.032, 0.026, 'elbow.R'),
    'hand.R': ((-0.13, 1.24, 0.225), 0.04, 0.026, 'wrist.R'),
}
body, rig = skin_body(J, 'hips')

FACE_Z = 0.07  # in front of this, a face looks forward


def body_paint(c):
    x, y, z = c
    for side, hand in (('L', 'hand.L'), ('R', 'hand.R')):
        if near_segment(c, J[f'wrist.{side}'][0], J[hand][0], 0.06)[0]:
            return SKIN
    if y > 1.42:
        # the balaclava: a band of skin for the eyes, a hole for the mouth
        if 1.525 < y < 1.565 and z > FACE_Z and abs(x - 0.01) < 0.075:
            return SKIN
        if 1.455 < y < 1.49 and z > FACE_Z + 0.01 and abs(x - 0.01) < 0.032:
            return SKIN
        return PINK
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
ring('collar', 1.4, 0.07, 0.07, (0.005, 0.01), PUFFER, scale_z=0.9)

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
sphere('scrunchie', 0.03, (0.01, 1.625, -0.07), (1.2, 0.8, 1.2), PINK, (10, 6))
for s in (-1, 1):
    box('eye', (0.02, 0.013, 0.01), (0.01 + s * 0.032, 1.545, 0.112), INK)
sphere('bubble', 0.055, (0.012, 1.47, 0.16), (1, 1, 0.95), BUBBLE, (14, 10))

# ---------- the phone, filming you, and the LGF sign on its case ----------
# held upright, its back to you, square to her so the sticker reads
box('phone', (0.075, 0.15, 0.012), (-0.12, 1.3, 0.245), PHONE, bevel=0.004)
tri = [(0, 0.032), (0.03, -0.02), (-0.03, -0.02)]
plate('lgf-rim', [(x * 1.3, y * 1.3) for x, y in tri], 1.285, 0.251, 0.004, LGF_RIM, x0=-0.12)
plate('lgf', tri, 1.285, 0.255, 0.003, LGF, x0=-0.12)
box('lens', (0.012, 0.012, 0.004), (-0.143, 1.355, 0.253), INK)

# ---------- chunky platform trainers ----------
for x, z, yaw in ((0.11, 0.06, 0.25), (-0.115, 0.03, -0.1)):
    box('trainer', (0.095, 0.07, 0.22), (x, 0.09, z + 0.03), WHITE, rot=(0, yaw, 0), bevel=0.028)
    box('platform', (0.105, 0.05, 0.245), (x, 0.025, z + 0.035), WHITE, rot=(0, yaw, 0), bevel=0.01)
    box('sole-stripe', (0.112, 0.012, 0.252), (x, 0.052, z + 0.035), SOLE_PINK, rot=(0, yaw, 0))
    box('tab', (0.035, 0.04, 0.012), (x - math.sin(yaw) * 0.1, 0.1, z - math.cos(yaw) * 0.08), GREEN, rot=(0, yaw, 0))

finish('epa-girl', rig, [])
