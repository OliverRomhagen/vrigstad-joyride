// Two of the people drafts (people-model.ts) reinterpreted in the gritty comic-book look (gritty-look.ts): Wagge, the
// tall raggare, and EPA-tjej in her green balaclava. Each is one mesh, one draw call, under 5,000 triangles. The
// refinements are the art-director agent's: shapes that make their own lines in the screen ink, and nothing smaller
// than reads at 15 m. Metres, feet at y = 0, the face looks along +z. Nothing here is decided or in the game.
import * as THREE from 'three';
import { ball, block, INK, lathe, limb, type Paint, part, person, type Stain, tube, v } from './gritty-look';

const _up = new THREE.Vector3(0, 1, 0);

// ---------- Wagge ----------
// The same man as the box draft, ten years and a lot of Saturday nights on: a tall inverted triangle on long legs, the
// quiff a hook over his face, a cream tee between a cropped leather jacket and faded denim, the rust fox on his back.
// From behind, the quiff, the fox and the turn-ups are the whole read.
const W_SKIN: Paint = { color: '#c99677', shadow: '#7a5a6a', grime: 0.1 };
const W_STUBBLE: Paint = { color: '#a27c68', shadow: '#6a4f5c', grime: 0.05, speckle: 0.9 };
const W_HAIR: Paint = { color: '#1f1a17', shadow: '#6b6a80', grime: 0, gloss: 0.7 };
const W_TEE: Paint = { color: '#ddd3bd', shadow: '#8a7f99', grime: 0.25, stain: 1 }; // one clean area, one oil stain
// lifted off the ink, so it keeps its shape in the dark bands; scratched only where it's worn, at the shoulders
const W_LEATHER: Paint = { color: '#3a3330', shadow: '#5f5876', grime: 0.1, gloss: 0.5, speckle: 0.2 };
const W_LEATHER_WORN: Paint = { ...W_LEATHER, scratch: -0.5 };
const W_DENIM: Paint = { color: '#4a6385', shadow: '#4f4d72', grime: 0.4, mud: 0.35, speckle: 0.5, stain: 2 };
const W_CUFF: Paint = { color: '#8fa3bd', shadow: '#5c5a80', grime: 0.3, mud: 0.5 };
const W_BOOT: Paint = { color: '#2e2826', shadow: '#5a5470', grime: 0.2, mud: 0.8, gloss: 0.6, scratch: -0.6 };
const W_SOLE: Paint = { color: '#e6dcc4', grime: 0.4, mud: 1 }; // the raggare's cream sole stripe
const W_BELT: Paint = { color: '#262020', grime: 0.1, gloss: 0.4 };
const W_CHROME: Paint = { color: '#b7bcc0', shadow: '#55556a', grime: 0.3, gloss: 1, scratch: 0.6 };
const W_RUST: Paint = { color: '#a24e27', shadow: '#5e4058', grime: 0.2, speckle: 0.6 };
const W_FUR_TIP: Paint = { color: '#e2d5bb', grime: 0.3, speckle: 0.6 };
const W_LENS: Paint = { color: '#24252c', shadow: '#33334a', grime: 0, gloss: 1 };
const W_LENS_CRACKED: Paint = { ...W_LENS, color: '#4a4d58' }; // the cracked one, a shade lighter
const W_MOUTH: Paint = { color: '#5a352c', grime: 0 };
const W_STAINS: Stain[] = [
  { at: [0.05, 1.12, 0.16], radius: 0.07, color: '#4a3a2a', group: 1 }, // a palm wiped on the belly
  { at: [-0.12, 0.53, 0.1], radius: 0.06, color: '#8ea2bb', group: 2 }, // knees worn pale
  { at: [0.12, 0.51, 0.1], radius: 0.06, color: '#8ea2bb', group: 2 },
];

function waggeLegs(g: THREE.Group) {
  for (const s of [-1, 1]) {
    // his weight on his left leg, the right a little out
    const out = s < 0 ? 0.03 : 0,
      hip = v(s * 0.1, 0.92, 0),
      knee = v(s * (0.115 + out), 0.54, 0.025),
      ankle = v(s * (0.12 + out * 1.6), 0.17, 0);
    limb(g, hip, knee, 0.085, 0.067, W_DENIM);
    limb(g, knee, ankle, 0.066, 0.058, W_DENIM);
    // the turn-up: a 6 cm band stepping out a centimetre, so it makes its own edge
    part(
      g,
      lathe(
        [
          [0.06, 0.18],
          [0.072, 0.185],
          [0.072, 0.24],
          [0.06, 0.245],
        ],
        12,
      ),
      W_CUFF,
    ).position.set(ankle.x, 0, ankle.z);
    // engineer boots: a shaft, a foot with its toe, a heel and the cream sole
    part(g, tube(0.11, 0.062, 0.063, 0.3, 10, 1), W_BOOT).position.set(ankle.x, 0.12, ankle.z - 0.005);
    block(g, [0.11, 0.08, 0.25], v(ankle.x, 0.058, ankle.z + 0.05), W_BOOT, 0.035).rotation.y = s * 0.12;
    ball(g, 0.058, v(ankle.x + s * 0.012, 0.06, ankle.z + 0.15), [0.95, 0.75, 1.05], W_BOOT, [8, 6]);
    block(g, [0.12, 0.024, 0.29], v(ankle.x, 0.012, ankle.z + 0.06), W_SOLE, 0.008).rotation.y = s * 0.12;
  }
}

function waggeWaist(g: THREE.Group) {
  const pelvis = part(
    g,
    lathe([
      [0.001, 0.82],
      [0.13, 0.85],
      [0.175, 0.9],
      [0.18, 0.98],
      [0.168, 1.03],
      [0.001, 1.04],
    ]),
    W_DENIM,
  );
  pelvis.scale.set(1, 1, 0.72);
  const belt = part(
    g,
    lathe(
      [
        [0.172, 0.0],
        [0.182, 0.005],
        [0.182, 0.045],
        [0.172, 0.05],
      ],
      16,
    ),
    W_BELT,
  );
  belt.scale.set(1.01, 1, 0.74);
  belt.position.y = 0.975;
  block(g, [0.09, 0.065, 0.022], v(0.005, 1.0, 0.13), W_CHROME, 0.01); // the buckle, big and dented
  // the wallet chain, a loop of chrome off his hip
  part(
    g,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        v(-0.13, 0.99, 0.1),
        v(-0.19, 0.86, 0.06),
        v(-0.2, 0.85, -0.04),
        v(-0.15, 0.93, -0.12),
      ]),
      10,
      0.008,
      4,
    ),
    W_CHROME,
  );
  // the fox tail off his belt at the back, as on his car's aerial
  const tail = part(g, tube(0.3, 0.028, 0.045, 1), W_RUST);
  tail.position.set(0.12, 0.83, -0.15);
  tail.rotation.set(0.15, 0, 0.12);
  ball(g, 0.032, v(0.142, 0.665, -0.175), [1, 1.6, 1], W_FUR_TIP, [8, 6]);
}

function waggeTorso(g: THREE.Group) {
  // the tee, narrow at the belt, wide in the chest
  part(
    g,
    lathe(
      [
        [0.001, 0.98],
        [0.15, 0.99],
        [0.16, 1.1],
        [0.205, 1.3],
        [0.215, 1.42],
        [0.17, 1.5],
        [0.075, 1.55],
        [0.001, 1.56],
      ],
      16,
    ),
    W_TEE,
  ).scale.set(1.18, 1, 0.62);
  // the jacket, cropped above the belt, open in front, its shoulders wider than before: the inverted triangle
  const gap = 0.8,
    jacket = part(
      g,
      lathe(
        [
          [0.19, 1.13],
          [0.215, 1.18],
          [0.235, 1.32],
          [0.25, 1.45],
          [0.2, 1.53],
          [0.1, 1.58],
        ],
        16,
        gap / 2,
        Math.PI * 2 - gap,
      ),
      W_LEATHER,
    );
  jacket.scale.set(1.22, 1, 0.68);
  for (const s of [-1, 1]) {
    // the lapels: folded back at 35 degrees and more, so the ink draws them as a V that frames the tee
    const lapel = block(g, [0.085, 0.2, 0.014], v(s * 0.095, 1.43, 0.15), W_LEATHER, 0.006);
    lapel.rotation.set(-0.12, s * 0.75, s * -0.28);
    // the popped collar
    block(g, [0.1, 0.075, 0.016], v(s * 0.07, 1.585, 0.04), W_LEATHER, 0.006).rotation.set(-0.25, s * -0.9, 0);
  }
  // the rust fox on his back, where the chase camera sees it: 26 cm and raised 15 mm, so its outline inks
  const fox = new THREE.Shape();
  fox.moveTo(0, -0.13);
  fox.lineTo(0.13, 0.015);
  fox.lineTo(0.12, 0.13);
  fox.lineTo(0.055, 0.055);
  fox.lineTo(-0.055, 0.055);
  fox.lineTo(-0.12, 0.13);
  fox.lineTo(-0.13, 0.015);
  fox.closePath();
  const patch = part(g, new THREE.ExtrudeGeometry(fox, { depth: 0.015, bevelEnabled: false }), W_RUST);
  patch.position.set(0, 1.34, -0.162);
  patch.rotation.y = Math.PI;
  for (const s of [-1, 1]) block(g, [0.035, 0.016, 0.006], v(s * 0.042, 1.36, -0.18), { color: INK, grime: 0 }, 0.003);
}

function waggeArms(g: THREE.Group) {
  // the right hangs with the fälgkors; the left hooks a thumb in his belt
  const shoulders = [v(-0.27, 1.47, -0.01), v(0.27, 1.47, -0.01)],
    elbows = [v(-0.32, 1.17, -0.02), v(0.37, 1.2, -0.08)],
    wrists = [v(-0.335, 0.93, 0.03), v(0.19, 1.02, 0.12)],
    _d = new THREE.Vector3();
  for (let i = 0; i < 2; i++) {
    ball(g, 0.09, shoulders[i], [1, 0.9, 1], W_LEATHER_WORN, [10, 7]); // scuffed shoulders
    limb(g, shoulders[i], elbows[i], 0.075, 0.07, W_LEATHER);
    // the sleeve pushed up and bunched at the elbow, worn through to the grain
    const bunch = part(g, tube(0.05, 0.075, 0.078, 0.4, 10, 1), W_LEATHER_WORN);
    bunch.position.copy(elbows[i]);
    bunch.quaternion.setFromUnitVectors(_up, _d.subVectors(shoulders[i], elbows[i]).normalize());
    limb(g, elbows[i], wrists[i], 0.054, 0.04, W_SKIN); // bare forearms
  }
  // the right fist round the fälgkors, and the left hand hooked over the belt
  block(g, [0.075, 0.1, 0.09], v(-0.34, 0.87, 0.035), W_SKIN, 0.03);
  block(g, [0.09, 0.09, 0.045], v(0.17, 0.965, 0.14), W_SKIN, 0.02).rotation.set(0.1, -0.3, 0.25);
  // the fälgkors: a wheel brace, a cross of four sockets, swinging below the fist. 25 mm rods, so it reads at range
  const centre = v(-0.345, 0.66, 0.04),
    arm = 0.2;
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const end = v(centre.x + dx * arm, centre.y + dy * arm, centre.z);
    limb(g, centre, end, 0.0125, 0.0125, W_CHROME, 6, 1);
    limb(g, end, v(end.x + dx * 0.045, end.y + dy * 0.045, end.z), 0.022, 0.022, W_CHROME, 6, 1);
  }
}

// the quiff, one swept shape seen from the side: back over the crown, up and forward to the peak, then the hook
// curling down with a sharp ledge under it, which the ink draws. Extruded across the head.
function quiffShape() {
  const q = new THREE.Shape();
  q.moveTo(-0.115, -0.02); // the nape (x here is z on the head: back is negative)
  q.bezierCurveTo(-0.13, 0.1, -0.06, 0.17, 0.02, 0.19);
  q.bezierCurveTo(0.09, 0.205, 0.16, 0.2, 0.175, 0.15); // up to the peak and over
  q.bezierCurveTo(0.18, 0.12, 0.165, 0.1, 0.14, 0.095); // the hook curls down
  q.lineTo(0.1, 0.11); // the ledge under it, sharp
  q.bezierCurveTo(0.06, 0.12, 0.0, 0.1, -0.05, 0.06);
  q.lineTo(-0.09, -0.02);
  q.closePath();
  return q;
}

function waggeHead(g: THREE.Group) {
  const h = new THREE.Group();
  g.add(h);
  h.position.set(0.01, 1.76, 0.02);
  h.rotation.set(0.04, -0.12, -0.05); // chin up, looking past you
  limb(g, v(0.005, 1.53, 0.0), v(0.01, 1.7, 0.015), 0.068, 0.062, W_SKIN); // a thick neck
  // a bigger head than before, about an eighth of his height: the skull and a lantern jaw
  ball(h, 0.115, v(0, 0.06, -0.005), [0.92, 1.02, 1.02], W_SKIN, [10, 8]);
  block(h, [0.17, 0.11, 0.165], v(0, -0.03, 0.022), W_SKIN, 0.045);
  block(h, [0.176, 0.075, 0.165], v(0, -0.05, 0.027), W_STUBBLE, 0.04); // stubble over the jaw and chin
  // the nose, broken once, and the ears
  block(h, [0.034, 0.068, 0.045], v(0.005, 0.03, 0.11), W_SKIN, 0.015).rotation.set(-0.25, 0, 0.12);
  for (const s of [-1, 1]) ball(h, 0.027, v(s * 0.104, 0.045, 0.0), [0.45, 1.1, 0.8], W_SKIN, [8, 6]);
  // the aviators: two teardrops on a bar, the left one cracked
  for (const s of [-1, 1]) {
    const lens = ball(
      h,
      0.036,
      v(s * 0.042, 0.068, 0.105),
      [1.05, 0.82, 0.3],
      s > 0 ? W_LENS_CRACKED : W_LENS,
      [10, 7],
    );
    lens.rotation.z = s * -0.18;
  }
  block(h, [0.15, 0.008, 0.01], v(0, 0.094, 0.112), W_CHROME, 0.003);
  // the brows over the frame: the right one cocked, as on the box Wagge
  block(h, [0.05, 0.014, 0.022], v(-0.042, 0.11, 0.106), W_HAIR, 0.006).rotation.z = 0.12;
  block(h, [0.05, 0.014, 0.022], v(0.045, 0.122, 0.104), W_HAIR, 0.006).rotation.z = 0.3;
  // the smirk, pulled up on one side
  block(h, [0.058, 0.01, 0.012], v(0.012, -0.03, 0.11), W_MOUTH, 0.004).rotation.z = 0.16;
  // sideburns down to the jaw
  for (const s of [-1, 1]) block(h, [0.022, 0.08, 0.04], v(s * 0.09, 0.02, 0.035), W_HAIR, 0.008);
  // the quiff
  const quiff = part(
    h,
    new THREE.ExtrudeGeometry(quiffShape(), {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.055, // rounded across, so it reads as hair, not a slab
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 6,
    }),
    W_HAIR,
  );
  quiff.rotation.y = -Math.PI / 2; // the shape's x runs along the head's z
  quiff.position.set(0.045, 0.04, 0); // the extrusion runs along -x from here
  ball(h, 0.118, v(0, 0.07, -0.03), [0.95, 0.95, 1], W_HAIR, [10, 7]); // greased flat over the back of the skull
}

/** Wagge in the gritty look: one mesh. */
export function waggeGritty(): THREE.Mesh {
  const g = new THREE.Group();
  waggeLegs(g);
  waggeWaist(g);
  waggeTorso(g);
  waggeArms(g);
  waggeHead(g);
  return person(g, W_STAINS);
}

// ---------- EPA-tjej ----------
// 1.62 m, short and round on top on sticks and blocks, a hook at the back (the ponytail) where Wagge's is in front.
// Dark in the middle, with bright at both ends: the balaclava in the gang's green and the white trainers. Grime on
// her like anyone, and none on the trainers: spotless, that's the gang's joke. She is nobody real, and no act's look.
// the balaclava: the gang's green, knitted
const E_KNIT: Paint = { color: '#3fbf4a', shadow: '#3a6a5a', grime: 0.1, speckle: 0.5 };
const E_SKIN: Paint = { color: '#e0b394', shadow: '#8a6a78', grime: 0 };
const E_PUFFER: Paint = { color: '#3c4048', shadow: '#5c5a7a', grime: 0.25, gloss: 0.45 }; // nylon, lifted off the ink
const E_GREEN: Paint = { color: '#3fbf4a', shadow: '#3a6a5a', grime: 0.15 }; // the gang's stripe
const E_LEGS: Paint = { color: '#3a3d44', shadow: '#55557a', grime: 0.3, mud: 0.15, speckle: 0.3 };
const E_WHITE: Paint = { color: '#f2f0ea', shadow: '#a9a6c0', grime: 0, mud: 0, gloss: 0.3 }; // spotless
const E_SOLE: Paint = { color: '#3fbf4a', shadow: '#3a6a5a', grime: 0, mud: 0 };
const E_HAIR: Paint = { color: '#e2c27e', shadow: '#8a7a7a', grime: 0, gloss: 0.6, speckle: 0.3 };
const E_EYE: Paint = { color: INK, grime: 0 };
const E_PHONE: Paint = { color: '#2a2c33', grime: 0, gloss: 1 };

function epaLegs(g: THREE.Group) {
  for (const s of [-1, 1]) {
    const hip = v(s * 0.085, 0.84, 0),
      knee = v(s * 0.09, 0.47, 0.02),
      ankle = v(s * 0.095, 0.15, 0);
    limb(g, hip, knee, 0.075, 0.06, E_LEGS);
    limb(g, knee, ankle, 0.058, 0.05, E_LEGS);
    // platform trainers, a size bigger than true so they read: the upper, a thick sole, the green stripe stepping
    // out 4 mm so it inks, and a green heel tab facing the chase camera
    block(g, [0.11, 0.075, 0.25], v(ankle.x, 0.1, ankle.z + 0.04), E_WHITE, 0.035);
    block(g, [0.12, 0.06, 0.28], v(ankle.x, 0.03, ankle.z + 0.045), E_WHITE, 0.012);
    block(g, [0.128, 0.012, 0.288], v(ankle.x, 0.062, ankle.z + 0.045), E_SOLE, 0.004);
    block(g, [0.04, 0.045, 0.012], v(ankle.x, 0.115, ankle.z - 0.09), E_GREEN, 0.004);
  }
  part(
    g,
    lathe(
      [
        [0.001, 0.8],
        [0.11, 0.81],
        [0.135, 0.86],
        [0.14, 0.98],
        [0.001, 1.0],
      ],
      12,
    ),
    E_LEGS,
  ).scale.set(1, 1, 0.8);
}

function epaPuffer(g: THREE.Group) {
  // the cropped puffer: three quilted bands, the profile pinching in between them so the quilting makes real creases
  part(
    g,
    lathe(
      [
        [0.001, 1.0],
        [0.21, 1.01],
        [0.25, 1.04],
        [0.26, 1.11],
        [0.235, 1.15],
        [0.26, 1.19],
        [0.262, 1.26],
        [0.235, 1.295],
        [0.255, 1.33],
        [0.235, 1.39],
        [0.12, 1.42],
        [0.001, 1.425],
      ],
      16,
    ),
    E_PUFFER,
  ).scale.set(1, 1, 0.65);
  // the gang's green stripe, 5 cm, all the way round and raised 6 mm, so it reads from behind too
  part(
    g,
    lathe(
      [
        [0.262, 1.2],
        [0.268, 1.203],
        [0.268, 1.247],
        [0.262, 1.25],
      ],
      16,
    ),
    E_GREEN,
  ).scale.set(1, 1, 0.65);
  // a funnel collar that swallows the neck
  part(
    g,
    lathe(
      [
        [0.075, 1.4],
        [0.09, 1.41],
        [0.095, 1.48],
        [0.08, 1.49],
        [0.07, 1.48],
      ],
      12,
    ),
    E_PUFFER,
  ).scale.set(1, 1, 0.9);
  // the sleeves, two puffs each: her left hand in the puffer's pocket, elbow out; her right on her phone
  const left = [v(0.26, 1.34, 0), v(0.34, 1.15, -0.03), v(0.23, 1.06, 0.13)],
    right = [v(-0.26, 1.34, 0), v(-0.29, 1.12, 0.02), v(-0.22, 1.0, 0.16)];
  for (const [shoulder, elbow, wrist] of [left, right]) {
    limb(g, shoulder, elbow, 0.078, 0.07, E_PUFFER);
    limb(g, elbow, wrist, 0.07, 0.058, E_PUFFER);
  }
  block(g, [0.07, 0.065, 0.08], v(-0.205, 0.98, 0.19), E_SKIN, 0.02);
  const phone = block(g, [0.075, 0.012, 0.15], v(-0.2, 1.02, 0.23), E_PHONE);
  phone.rotation.set(-0.5, 0.2, 0);
}

function epaHead(g: THREE.Group) {
  const h = new THREE.Group();
  g.add(h);
  h.position.set(0, 1.5, 0.01);
  h.rotation.set(0.32, 0.15, 0.04); // head down at the phone, bored
  // the balaclava: a knitted head 21 × 25 × 22 cm in the gang's green, round, not a box. The eye slit is a band of
  // skin standing proud of the knit, so the ink outlines it as a part of its own, with two dots for eyes, bored
  ball(h, 0.11, v(0, 0, 0), [0.95, 1.13, 1], E_KNIT, [12, 9]);
  ball(h, 0.07, v(0, -0.075, 0.035), [1.1, 0.75, 1.05], E_KNIT, [10, 7]); // the chin and mouth, knitted over
  const slit = block(h, [0.13, 0.036, 0.04], v(0, 0.025, 0.088), E_SKIN);
  slit.rotation.x = -0.05;
  for (const s of [-1, 1]) block(h, [0.022, 0.014, 0.006], v(s * 0.03, 0.024, 0.109), E_EYE);
  // the ponytail out of the crown at the back, arcing out and down: her hook, behind
  const root = v(0, 0.08, -0.1),
    mid = v(0, 0.02, -0.2),
    tip = v(0.01, -0.1, -0.215);
  limb(h, root, mid, 0.035, 0.03, E_HAIR);
  limb(h, mid, tip, 0.03, 0.015, E_HAIR);
  ball(h, 0.032, root, [1, 0.6, 1], E_KNIT, [8, 6]); // a green scrunchie: she chose it
}

/** EPA-tjej in the gritty look: one mesh. */
export function epaGirlGritty(): THREE.Mesh {
  const g = new THREE.Group();
  epaLegs(g);
  epaPuffer(g);
  epaHead(g);
  return person(g);
}
