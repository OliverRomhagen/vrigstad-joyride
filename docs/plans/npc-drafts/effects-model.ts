// Drafts of the little effects that come with the people, to see them on the models before any of it goes into the
// game: the EPA-DJ's music, lillebror's bass drop, the raggare's burps and farts, the fused pair's horn. The style
// discussion asks for them (docs/plans/style-and-tone.md on #919: the EPA side fast and in your face, the raggare's
// loud and proud of being disgusting). Four looks to compare, EffectStyle below; the models stay 3D and inked whichever
// is picked. Each effect is a group placed in its person's frame, with a `tick(t)` (t in seconds) in its userData that
// the workbench calls every frame; nothing moves on its own.
import * as THREE from 'three';
import type { BoxPart } from '../../../src/game/box-part';
import { INK_COLOR } from '../../../src/game/render/ink-flag';
import { boxGeo, paintMat } from '../../../src/game/render/models';
import { col } from '../../../src/world/three-legacy';
import { BodyKind } from './people-model';

export const EffectKind = {
  NOTES: 'notes',
  BASS: 'bass',
  DUNK: 'dunk',
  BURP: 'burp',
  FART: 'fart',
  HORN: 'horn',
} as const;
export type EffectKind = (typeof EffectKind)[keyof typeof EffectKind];

/**
 * How the effects look. SOFT: see-through boxes that drift and fade (the first draft). COMIC: flat cut-out stickers
 * with the models' ink round them and a sound-effect word, Scott Pilgrim's comic panels over the 3D. INKED: the boxes,
 * solid and inked like the models. MIXED: the inked boxes, with the comic word on the big moments. The comic word comes
 * with action rays shot out along the effect's direction. All but SOFT pop in and out instead of fading, as a comic's
 * panels do,
 * and boil: they move smoothly, while their drawing wobbles BOIL_FPS times a second.
 */
export const EffectStyle = { SOFT: 'soft', COMIC: 'comic', INKED: 'inked', MIXED: 'mixed' } as const;
export type EffectStyle = (typeof EffectStyle)[keyof typeof EffectStyle];
export const EFFECT_STYLE_NAMES: Record<EffectStyle, string> = {
  [EffectStyle.SOFT]: 'See-through boxes',
  [EffectStyle.COMIC]: 'Comic stickers',
  [EffectStyle.INKED]: 'Inked boxes',
  [EffectStyle.MIXED]: 'Inked boxes and words',
};

type Vec = [x: number, y: number, z: number];
interface Emitter {
  kind: EffectKind;
  at: Vec; // in the person's frame: metres, face along +z, feet at y = 0
  armed?: boolean; // only with the weapons on (lillebror's sub is there only then)
}

// where each person's effects come from, by kind; a person not listed has none
const EMITTERS: Partial<Record<string, Emitter[]>> = {
  [BodyKind.EPA_SHORT]: [{ kind: EffectKind.NOTES, at: [-0.235, 1.3, 0.2] }], // the DJ's speaker, its front end
  [BodyKind.EPA_KID]: [{ kind: EffectKind.BASS, at: [-0.33, 1.05, 0.3], armed: true }], // the Basbazookan's cone
  [BodyKind.EPA]: [{ kind: EffectKind.DUNK, at: [-0.27, 0.895, 0.29], armed: true }], // his Dunken 2's speaker
  [BodyKind.RAGGARE]: [{ kind: EffectKind.BURP, at: [0.03, 1.64, 0.16] }], // Wagge burps,
  [BodyKind.RAGGARE_CONNY]: [{ kind: EffectKind.FART, at: [0, 0.82, -0.2] }], // Conny answers from behind
  [BodyKind.RAGGARE_FUSION]: [{ kind: EffectKind.HORN, at: [-0.45, 2.33, 0.24] }], // Wagge's gas out of Conny's horn
};

// the gang's green, its white and the girl's pink echo; gas a dull khaki, never the gegga's lime or pink
const NOTE_COLOURS = ['#3fd14a', '#f4f1ea', '#f28dbb'];
const BASS_COLOUR = '#3fd14a';
const GAS_COLOUR: Record<string, string> = {
  [EffectKind.BURP]: '#b9b27a',
  [EffectKind.FART]: '#a39463',
  [EffectKind.HORN]: '#c4bb83',
};
// the sound-effect words: placeholders for the writer agent, who owns what people and things say
// the starburst behind each word, in its family's colour: the EPA gang's green, the raggare's fox rust; never gold
const WORD_FILL: Partial<Record<EffectKind, string>> = {
  [EffectKind.BASS]: BASS_COLOUR,
  [EffectKind.DUNK]: BASS_COLOUR,
  [EffectKind.BURP]: '#b5562a',
  [EffectKind.FART]: '#b5562a',
  [EffectKind.HORN]: '#b5562a',
};
const WORDS: Partial<Record<EffectKind, readonly string[]>> = {
  [EffectKind.BASS]: ['DUNK!', 'BOM!', 'WUMM!'],
  [EffectKind.DUNK]: ['DUNKA!', 'BOM BOM!', 'DUNK!', 'WUMM!'],
  [EffectKind.BURP]: ['RAAAP!', 'BÖÖRP!', 'RAP!'],
  [EffectKind.FART]: ['PRUTT!', 'PRRRT!', 'PFFT!'],
  [EffectKind.HORN]: ['TUUUT!', 'HONK!', 'TUUT-TUT!'],
};
// which of a list goes off in round n of an effect's loop: shuffled by a hash, so it doesn't just count round
const pick = (n: number, count: number) => {
  const h = Math.sin(n * 91.31 + count * 7.17) * 43758.5453;
  return Math.floor((h - Math.floor(h)) * count);
};
const GAS_GROWTH = 1.8; // how much a gas cloud swells over its life: more, and its outline outgrows the models' ink
const isBass = (kind: EffectKind) => kind === EffectKind.BASS || kind === EffectKind.DUNK;
const isGas = (kind: EffectKind) => kind === EffectKind.BURP || kind === EffectKind.FART || kind === EffectKind.HORN;

// ---------- timing ----------
// One loop of an effect: its pieces leave in a burst, live LIFE_S, and the effect rests until PERIOD_S is up.
interface Timing {
  PERIOD_S: number;
  LIFE_S: number;
  PIECES: number;
  SPREAD_S: number; // how long the burst of pieces takes to leave
}
const GAS_TIMING: Timing = { PERIOD_S: 4.2, LIFE_S: 1.8, PIECES: 6, SPREAD_S: 0.5 };
const TIMING: Record<EffectKind, Timing> = {
  [EffectKind.NOTES]: { PERIOD_S: 2.4, LIFE_S: 2.2, PIECES: 5, SPREAD_S: 2.4 }, // a steady stream while he plays
  [EffectKind.BASS]: { PERIOD_S: 2.6, LIFE_S: 0.9, PIECES: 3, SPREAD_S: 0.3 }, // a drop: three rings, then a beat
  // EPA-dunk: four hard beats, DUU DUU DUU DUU, a ring each, then a breath before the next bar
  [EffectKind.DUNK]: { PERIOD_S: 2.2, LIFE_S: 0.6, PIECES: 4, SPREAD_S: 1.2 },
  [EffectKind.BURP]: GAS_TIMING,
  [EffectKind.FART]: { ...GAS_TIMING, LIFE_S: 2.2, PIECES: 7, SPREAD_S: 0.7 },
  [EffectKind.HORN]: { ...GAS_TIMING, PERIOD_S: 3.4, LIFE_S: 1.4 },
};
// the fart answers the burp half a loop later, so the two take turns
const OFFSET_S: Partial<Record<EffectKind, number>> = { [EffectKind.FART]: 2.1 };
const WORD_LIFE_S = 0.9; // the comic word, from the burst on

// ---------- the 3D pieces: boxes ----------
const NOTE: BoxPart[] = [
  [0.07, 0.05, 0.025, 0, 0, 0, '#000'], // the head; colour set per note
  [0.016, 0.15, 0.016, 0.03, 0.075, 0, '#000'], // the stem
  [0.05, 0.016, 0.016, 0.05, 0.14, 0, '#000'], // the flag
];
const ring = (sizeM: number, barM: number): BoxPart[] => [
  [sizeM, barM, barM, 0, sizeM / 2, 0, BASS_COLOUR],
  [sizeM, barM, barM, 0, -sizeM / 2, 0, BASS_COLOUR],
  [barM, sizeM, barM, sizeM / 2, 0, 0, BASS_COLOUR],
  [barM, sizeM, barM, -sizeM / 2, 0, 0, BASS_COLOUR],
];
const paint = (parts: BoxPart[], colour: string): BoxPart[] => parts.map(p => [...p.slice(0, 6), colour] as BoxPart);
const boxesOf = (kind: EffectKind, i: number): BoxPart[] =>
  kind === EffectKind.NOTES
    ? paint(NOTE, NOTE_COLOURS[i % NOTE_COLOURS.length])
    : isBass(kind)
      ? ring(0.3, 0.025)
      : [[0.08, 0.08, 0.08, 0, 0, 0, GAS_COLOUR[kind]]];

// See-through for SOFT, so each fades on its own; solid for the inked looks, so the game's toon pass inks them as it
// does the models (it inks only solid materials)
function boxPiece(kind: EffectKind, i: number, solid: boolean) {
  return new THREE.Mesh(
    boxGeo(boxesOf(kind, i)),
    new THREE.MeshLambertMaterial({ vertexColors: true, transparent: !solid, depthWrite: solid }),
  );
}

// ---------- the comic pieces: flat stickers ----------
// Drawn once on a canvas each and shared by every sticker of that look, cut out by alphaTest (no blending, no
// sorting): a flat colour with the models' ink round it, as a comic panel's. Shared, so a scene's disposal skips them.
const TEX_PX = 256;
const INK = `#${INK_COLOR.toString(16).padStart(6, '0')}`;
const stickerCache = new Map<string, THREE.SpriteMaterial>();
function sticker(key: string, draw: (c: CanvasRenderingContext2D) => void, px = TEX_PX): THREE.SpriteMaterial {
  let material = stickerCache.get(key);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    draw(c);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    material = new THREE.SpriteMaterial({ map, alphaTest: 0.5 });
    stickerCache.set(key, material);
  }
  return material;
}
// the outline trick: every shape stroked thick in ink first, then filled on top, so the ink shows only round the edge
function inked(c: CanvasRenderingContext2D, fill: string, shapes: ((c: CanvasRenderingContext2D) => void)[]) {
  c.strokeStyle = INK;
  c.lineWidth = 10; // near the models' ink at the size a sticker is seen; thicker read as a second style
  for (const s of shapes) {
    c.beginPath();
    s(c);
    c.stroke();
  }
  c.fillStyle = fill;
  for (const s of shapes) {
    c.beginPath();
    s(c);
    c.fill();
  }
}
const circle = (x: number, y: number, r: number) => (c: CanvasRenderingContext2D) => c.arc(x, y, r, 0, Math.PI * 2);
const cloud = (fill: string) =>
  sticker(`cloud${fill}`, c => {
    inked(c, fill, [circle(90, 150, 60), circle(150, 120, 70), circle(180, 170, 50), circle(120, 185, 45)]);
    c.fillStyle = 'rgba(255,255,255,0.35)'; // one flat highlight, a comic's
    c.beginPath();
    c.arc(130, 100, 26, Math.PI, Math.PI * 1.6);
    c.lineTo(130, 100);
    c.fill();
  });
const note = (fill: string) =>
  sticker(`note${fill}`, c =>
    inked(c, fill, [
      cx => cx.ellipse(100, 190, 46, 32, -0.4, 0, Math.PI * 2),
      cx => cx.rect(130, 40, 20, 150),
      cx => {
        cx.moveTo(140, 40);
        cx.lineTo(210, 80);
        cx.lineTo(210, 110);
        cx.lineTo(140, 75);
        cx.closePath();
      },
    ]),
  );
// the bass ring: the slow-vehicle triangle every EPA must carry, and #868's weapons wear, hollow, in its own red border
// and orange-red middle band, inked round, flying out of the speaker
const SIGN_RED = '#d42a1e',
  SIGN_ORANGE = '#ff6a2a';
const signRing = () =>
  sticker('sign', c => {
    const tri = (r: number) => {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i / 3) * Math.PI * 2;
        c.lineTo(128 + Math.cos(a) * r, 150 + Math.sin(a) * r);
      }
      c.closePath();
    };
    for (const [width, colour] of [
      [44, INK],
      [32, SIGN_RED],
      [12, SIGN_ORANGE],
    ] as const) {
      tri(98);
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.stroke();
    }
  });
const word = (text: string, fill: string) =>
  sticker(`word${text}`, c => {
    // a starburst behind the word, as a comic's sound effect sits in one
    const spikes = 12;
    inked(c, fill, [
      cx => {
        for (let i = 0; i <= spikes * 2; i++) {
          const a = (i / (spikes * 2)) * Math.PI * 2,
            r = i % 2 ? 78 : 120;
          cx.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.75);
        }
      },
    ]);
    c.save();
    c.translate(128, 132);
    c.rotate(-0.12);
    c.font = `900 ${text.length > 5 ? 46 : 58}px "Arial Black", Impact, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 8;
    c.strokeStyle = INK;
    c.strokeText(text, 0, 0);
    c.fillStyle = '#ffffff';
    c.fillText(text, 0, 0);
    c.restore();
  });
// ---------- action rays: speed lines in the world ----------
// Thin spikes shot out of where the effect starts (a mouth, a horn's bell, a backside, a sub's cone), along its
// direction, so they say which way it went and how fast: thick at the source, tapering to a point, each shooting out
// and then flying off its own tip. 3D, seen from any angle, not a sticker on the screen. Unlit and see-through (at full
// opacity), so the toon pass leaves them without ink, as the effects' flat colour wants. One shared spike and one
// material a colour, so a scene's disposal skips them; in the game they'd be one batch for every ray in view.
const RAY_GEO = new THREE.ConeGeometry(0.5, 1, 3).translate(0, 0.5, 0); // base at 0, tip at 1, along +y
const rayMats = new Map<string, THREE.MeshBasicMaterial>();
const rayMat = (colour: string) => {
  let m = rayMats.get(colour);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: col(colour), transparent: true, depthWrite: true });
    rayMats.set(colour, m);
  }
  return m;
};
interface RaySet {
  COLOURS: readonly string[]; // the family's own, a dark, a light, and white
  DIR: Vec; // the shot's direction, in the person's frame
  COUNT: number;
  SPREAD_RAD: number; // how far from DIR a ray may point
  LENGTH_M: number; // how far the longest ray reaches
  WIDTH_M: number; // its base
  LIFE_S: number; // from out to gone
  BEATS_S?: readonly number[]; // fired again on each of these moments of the loop (s), for a beat; once at 0 without
}
const RAYS_RAGGARE = ['#b5562a', '#2b3f60', '#f2f0ea', '#ffffff'];
// the EPA side's rays led by the gang's green, with white to make it flash and one in black
const RAYS_EPA = ['#3fd14a', '#3fd14a', '#ffffff', '#3fd14a', '#1d1f22'];
const RAYS: Partial<Record<EffectKind, RaySet>> = {
  [EffectKind.DUNK]: {
    COLOURS: RAYS_EPA,
    DIR: [0, 0.05, 1],
    COUNT: 7,
    SPREAD_RAD: 0.28,
    LENGTH_M: 1.4,
    WIDTH_M: 0.05,
    LIFE_S: 0.28, // short and hard: each beat is gone before the next
    BEATS_S: [0, 0.3, 0.6, 0.9],
  },
  [EffectKind.BASS]: {
    COLOURS: RAYS_EPA,
    DIR: [0, 0, 1],
    COUNT: 10,
    SPREAD_RAD: 0.32,
    LENGTH_M: 1.6,
    WIDTH_M: 0.05,
    LIFE_S: 0.35, // the bass drop is the fastest thing here
  },
  [EffectKind.BURP]: {
    COLOURS: RAYS_RAGGARE,
    DIR: [0, 0.25, 1],
    COUNT: 8,
    SPREAD_RAD: 0.4,
    LENGTH_M: 0.9,
    WIDTH_M: 0.04,
    LIFE_S: 0.5,
  },
  [EffectKind.FART]: {
    COLOURS: RAYS_RAGGARE,
    DIR: [0, -0.2, -1],
    COUNT: 7,
    SPREAD_RAD: 0.45,
    LENGTH_M: 0.8,
    WIDTH_M: 0.045,
    LIFE_S: 0.55,
  },
  [EffectKind.HORN]: {
    COLOURS: RAYS_RAGGARE,
    DIR: [0, 0.1, 1],
    COUNT: 10,
    SPREAD_RAD: 0.3,
    LENGTH_M: 1.3,
    WIDTH_M: 0.045,
    LIFE_S: 0.45,
  },
};
const _up = new THREE.Vector3(0, 1, 0);
interface Ray {
  mesh: THREE.Mesh;
  beat: number; // s into the loop its burst goes off
  slot: number; // its place round the shot
  dir: THREE.Vector3;
  reach: number;
  width: number;
  delay: number;
}
// a set's rays, each a spike, and `roll` that gives them new directions, reaches and moments from a seed
function rays(set: RaySet) {
  const list: Ray[] = (set.BEATS_S ?? [0]).flatMap(beat =>
    Array.from({ length: set.COUNT }, (_, slot) => {
      const mesh = new THREE.Mesh(RAY_GEO, rayMat(set.COLOURS[slot % set.COLOURS.length]));
      mesh.userData.shared = true; // the spike and its material are the module's
      mesh.userData.owned = [];
      mesh.renderOrder = 1;
      return { mesh, beat, slot, dir: new THREE.Vector3(), reach: 0, width: 0, delay: 0 };
    }),
  );
  const main = new THREE.Vector3(...set.DIR).normalize(),
    // two directions across the shot, to spread the rays round it
    across = new THREE.Vector3()
      .crossVectors(main, Math.abs(main.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : _up)
      .normalize(),
    across2 = new THREE.Vector3().crossVectors(main, across);
  const roll = (seed0: number) => {
    let seed = (Math.abs(Math.floor(seed0)) % 2147483646) + 1;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const r of list) {
      const turn = (r.slot / set.COUNT) * Math.PI * 2 + rnd() * 0.8,
        off = set.SPREAD_RAD * Math.sqrt(rnd());
      r.dir
        .copy(main)
        .multiplyScalar(Math.cos(off))
        .addScaledVector(across, Math.sin(off) * Math.cos(turn))
        .addScaledVector(across2, Math.sin(off) * Math.sin(turn))
        .normalize();
      r.mesh.quaternion.setFromUnitVectors(_up, r.dir);
      r.reach = set.LENGTH_M * (0.55 + rnd() * 0.45);
      r.width = set.WIDTH_M * (0.6 + rnd() * 0.8);
      r.delay = r.beat + rnd() * 0.06;
    }
  };
  roll(7);
  return { list, roll };
}

// the bass ring's picture on a flat square facing along the speaker (+z), not turned to the camera as a sticker is;
// unlit and cut out like the stickers, and shared the same way
const ringPlaneGeo = new THREE.PlaneGeometry(1, 1);
let ringPlaneMat: THREE.MeshBasicMaterial | null = null;
function ringPlane(sizeM: number) {
  ringPlaneMat ??= new THREE.MeshBasicMaterial({ map: signRing().map, alphaTest: 0.5, side: THREE.DoubleSide });
  const m = new THREE.Mesh(ringPlaneGeo, ringPlaneMat);
  m.userData.sizeM = sizeM;
  m.userData.shared = true;
  m.userData.owned = [];
  return m;
}
function stickerPiece(material: THREE.SpriteMaterial, sizeM: number) {
  const s = new THREE.Sprite(material);
  s.userData.sizeM = sizeM;
  s.userData.shared = true; // the material and its picture are the cache's, kept for the next scene
  s.userData.owned = [];
  return s;
}
const comicPiece = (kind: EffectKind, i: number) =>
  kind === EffectKind.NOTES
    ? stickerPiece(note(NOTE_COLOURS[i % NOTE_COLOURS.length]), 0.22)
    : isBass(kind)
      ? ringPlane(0.34)
      : stickerPiece(cloud(GAS_COLOUR[kind]), 0.16);

// ---------- motion ----------
const ease = (u: number) => 1 - (1 - u) ** 3;
// a comic's pop: overshoot in, hold, and out quicker than in (exits are quicker and plainer than entrances)
const pop = (u: number) =>
  u < 0.08 ? (u / 0.08) * 1.2 : u < 0.16 ? 1.2 - ((u - 0.08) / 0.08) * 0.2 : u > 0.9 ? (1 - u) / 0.1 : 1;
// The boil: a hand-drawn line never sits still, so each piece is a hair bigger or smaller, BOIL_FPS times a second,
// while its movement stays smooth. Stepping the movement itself (drawn "on twos") read as lag.
const BOIL_FPS = 8,
  BOIL_SIZE = 0.07, // ± a share of its size
  BOIL_TURN_RAD = 0.08; // ± a box's tilt
const boil = (t: number, i: number) => {
  const n = Math.sin((Math.floor(t * BOIL_FPS) + 1) * 12.9898 + i * 78.233) * 43758.5453;
  return n - Math.floor(n) - 0.5;
};

function effect({ kind, at }: Emitter, style: EffectStyle): THREE.Group {
  const g = new THREE.Group(),
    time = TIMING[kind],
    comic = style === EffectStyle.COMIC,
    popping = style !== EffectStyle.SOFT,
    words = comic || style === EffectStyle.MIXED,
    pieces: THREE.Object3D[] = [];
  g.position.set(...at);
  for (let i = 0; i < time.PIECES; i++) {
    const p = comic ? comicPiece(kind, i) : boxPiece(kind, i, style !== EffectStyle.SOFT);
    pieces.push(p);
    g.add(p);
  }
  // the comic word, and action rays shot along the effect's direction; the notes are their own word
  const wordStickers = words
      ? (WORDS[kind] ?? []).map(text => stickerPiece(word(text, WORD_FILL[kind] ?? BASS_COLOUR), 0.5))
      : [],
    raySet = words ? RAYS[kind] : undefined,
    shot = raySet ? rays(raySet) : null;
  for (const w of wordStickers) {
    w.renderOrder = 2;
    g.add(w);
  }
  if (shot) for (const r of shot.list) g.add(r.mesh);
  let round = -1;
  const out = kind === EffectKind.FART ? -1 : 1;

  // where piece i is at u (0 to 1 of its life) at time t: its position, size and, for SOFT, opacity
  const place = (m: THREE.Object3D, i: number, u: number, t: number) => {
    const fadeIn = Math.min(1, u / 0.12),
      fadeOut = Math.min(1, (1 - u) / 0.4),
      side = i % 2 ? 1 : -1,
      wobble = popping ? boil(t, i) : 0;
    let grow = 1;
    if (kind === EffectKind.NOTES) {
      // up and out of the speaker, swaying, tipping as it goes
      m.position.set(Math.sin(u * 6 + i) * 0.12, ease(u) * 0.8, ease(u) * 0.35);
      if (!comic) m.rotation.z = Math.sin(u * 5 + i) * 0.4 + wobble * BOIL_TURN_RAD * 2;
      grow = popping ? 1 : 0.4 + 0.6 * fadeIn;
    } else if (isBass(kind)) {
      // a square ring the shape of the surround, flying out and growing
      m.position.set(0, 0, ease(u) * 1.4);
      if (!comic) m.rotation.z = wobble * BOIL_TURN_RAD;
      grow = 0.8 + ease(u) * 1.8;
    } else {
      // a gas cloud: forward and up from the mouth or the horn, back and low from behind, swelling as it goes
      const spread = (i / time.PIECES - 0.5) * 0.3,
        up = kind === EffectKind.FART ? u * 0.1 - u * u * 0.05 : u * 0.35;
      m.position.set(spread + side * u * 0.12, up, out * ease(u) * 0.55);
      if (!comic) m.rotation.set(u * 2 + i, u * 1.5 + i * 0.7, wobble * BOIL_TURN_RAD);
      grow = 0.6 + ease(u) * GAS_GROWTH;
    }
    const size = (m.userData.sizeM ?? 1) * grow * (popping ? pop(u) * (1 + wobble * BOIL_SIZE * 2) : 1);
    m.scale.set(size, size, size);
    if (!popping)
      ((m as THREE.Mesh).material as THREE.MeshLambertMaterial).opacity = fadeIn * fadeOut * (isGas(kind) ? 0.85 : 1);
  };
  g.userData.tick = (t: number) => {
    const loop = (t + (OFFSET_S[kind] ?? 0)) % time.PERIOD_S,
      now = Math.floor((t + (OFFSET_S[kind] ?? 0)) / time.PERIOD_S);
    // each time it goes off: new rays, and another word
    if (now !== round && shot) shot.roll((now + 1) * 7919 + kind.length * 31);
    round = now;
    const wordSticker = wordStickers.length ? wordStickers[pick(now, wordStickers.length)] : null;
    for (const w of wordStickers) w.visible = false;
    pieces.forEach((m, i) => {
      const u = (loop - (i / time.PIECES) * time.SPREAD_S) / time.LIFE_S,
        // a stream (the notes) wraps round; a burst waits for the next loop
        v = kind === EffectKind.NOTES ? ((u % 1) + 1) % 1 : u;
      m.visible = v >= 0 && v <= 1;
      if (m.visible) place(m, i, v, t);
    });
    const wordAt = (lift: number): Vec => [kind === EffectKind.FART ? -0.25 : 0.25, 0.3 + lift, out * 0.1];
    if (wordSticker) {
      const u = loop / WORD_LIFE_S,
        size = wordSticker.userData.sizeM * pop(Math.min(u, 1)) * (1 + boil(t, 7) * BOIL_SIZE);
      wordSticker.visible = u <= 1;
      wordSticker.scale.set(size, size * 0.75, 1);
      wordSticker.position.set(...wordAt(u * 0.08));
    }
    if (raySet && shot)
      for (const r of shot.list) {
        // the head shoots out to the ray's reach; the tail follows a beat later, so it flies off its own tip
        const u = (loop - r.delay) / raySet.LIFE_S,
          head = ease(Math.min(1, Math.max(0, u * 1.6))),
          tail = ease(Math.min(1, Math.max(0, (u - 0.3) / 0.7))),
          length = Math.max((head - tail) * r.reach, 0.001),
          width = r.width * (1 - tail * 0.6);
        r.mesh.visible = u >= 0 && u <= 1;
        r.mesh.position.copy(r.dir).multiplyScalar(tail * r.reach);
        r.mesh.scale.set(width, length, width);
      }
  };
  return g;
}

/** The userData key of the function that moves a person's effects to time t (s). */
export const TICK_EFFECTS = 'tickEffects';

/** A person's effects, in their frame, or null when they have none; armed: with the weapons on. */
export function effectsFor(kind: string, armed: boolean, style: EffectStyle): THREE.Group | null {
  const emitters = (EMITTERS[kind] ?? []).filter(e => !e.armed || armed);
  if (!emitters.length) return null;
  const g = new THREE.Group(),
    effects = emitters.map(e => effect(e, style));
  g.add(...effects);
  g.userData[TICK_EFFECTS] = (t: number) => {
    for (const e of effects) e.userData.tick(t);
  };
  return g;
}

// ---------- the knockout ----------
// A knock on the head, from the Super Battle Golf read: a flash of white rays off the head, X eyes on the face, and
// three stars circling the head while they're out. Any person, from their head's box; looped in the workbench.
const KO = {
  PERIOD_S: 3.2,
  OUT_S: [0.08, 2.4] as const, // from the flash, the stars circle and the eyes are crossed out for this long
  STAR_ORBIT_M: 0.24, // from the head's middle
  STAR_LIFT_M: 0.1, // above the head's top
  STAR_TURN_RAD_S: 4.5,
};
const KO_RAYS: RaySet = {
  COLOURS: ['#ffffff', '#ffffff', '#f4f1ea'],
  DIR: [0, 1, 0.35],
  COUNT: 12,
  SPREAD_RAD: 1.3,
  LENGTH_M: 0.55,
  WIDTH_M: 0.035,
  LIFE_S: 0.3,
};
const star = () =>
  sticker('star', c =>
    inked(c, '#ffd93b', [
      cx => {
        for (let i = 0; i <= 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2,
            r = i % 2 ? 46 : 110;
          cx.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
        }
      },
    ]),
  );
const KO_INK = new THREE.MeshBasicMaterial({ color: col(INK), transparent: true }); // see-through at full: no ink on ink

/** A knockout on a head, given its box (people-model's HEADS), in the person's frame; ticked like the effects. */
export function knockoutFor([w, h, d, x, y, z, skin]: BoxPart): THREE.Group {
  const g = new THREE.Group(),
    top = y + h / 2,
    flash = rays(KO_RAYS),
    stars = [0, 1, 2].map(() => stickerPiece(star(), 0.17)),
    // an X over each eye: a patch of the head's skin over the eye, two thin bars crossed in front of it; the eyes are
    // black, so an X straight on them wouldn't show
    eyeY = y + h * 0.1,
    front = z + d / 2,
    eyes = [-1, 1].flatMap(side => {
      const patch = new THREE.Mesh(boxGeo([[w * 0.26, h * 0.2, 0.004, 0, 0, 0, skin]]), paintMat);
      patch.position.set(x + side * w * 0.21, eyeY, front + 0.013);
      return [
        patch,
        ...[-1, 1].map(turn => {
          const bar = new THREE.Mesh(boxGeo([[w * 0.22, w * 0.05, 0.004, 0, 0, 0, INK]]), KO_INK);
          bar.position.set(x + side * w * 0.21, eyeY, front + 0.017);
          bar.rotation.z = (turn * Math.PI) / 4;
          return bar;
        }),
      ];
    });
  for (const r of flash.list) {
    r.mesh.position.set(x, top, z);
    g.add(r.mesh);
  }
  g.add(...stars, ...eyes);
  let round = -1;
  g.userData[TICK_EFFECTS] = (t: number) => {
    const loop = t % KO.PERIOD_S,
      now = Math.floor(t / KO.PERIOD_S),
      out = loop >= KO.OUT_S[0] && loop <= KO.OUT_S[1];
    if (now !== round) flash.roll(now * 7919 + 13); // a different flash each knock
    round = now;
    for (const r of flash.list) {
      const u = (loop - r.delay) / KO_RAYS.LIFE_S,
        head = ease(Math.min(1, Math.max(0, u * 1.6))),
        tail = ease(Math.min(1, Math.max(0, (u - 0.3) / 0.7))),
        width = r.width * (1 - tail * 0.6);
      r.mesh.visible = u >= 0 && u <= 1;
      r.mesh.position.set(x, top, z).addScaledVector(r.dir, tail * r.reach);
      r.mesh.scale.set(width, Math.max((head - tail) * r.reach, 0.001), width);
    }
    stars.forEach((s, i) => {
      const a = t * KO.STAR_TURN_RAD_S + (i / 3) * Math.PI * 2,
        // in with a pop over the first 0.2 s, out over the last 0.12 s, a hand-drawn wobble between
        inS = loop - KO.OUT_S[0],
        leftS = KO.OUT_S[1] - loop,
        grow = inS < 0.2 ? (pop((inS / 0.2) * 0.16) / 1.2) * 1.2 : leftS < 0.12 ? leftS / 0.12 : 1,
        size = s.userData.sizeM * grow * (1 + boil(t, 20 + i) * BOIL_SIZE);
      s.visible = out;
      s.position.set(
        x + Math.cos(a) * KO.STAR_ORBIT_M,
        top + KO.STAR_LIFT_M + Math.sin(a * 2) * 0.02,
        z + Math.sin(a) * KO.STAR_ORBIT_M,
      );
      s.scale.set(size, size, 1);
    });
    for (const e of eyes) e.visible = out;
  };
  return g;
}
