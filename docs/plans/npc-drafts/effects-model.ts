// Drafts of the little effects that come with the people, to see them on the models before any of it goes into the
// game: the EPA-DJ's music, lillebror's bass drop, the raggare's burps and farts, the fused pair's horn. The style
// discussion asks for them (docs/plans/style-and-tone.md on #919: the EPA side fast and in your face, the raggare's
// loud and proud of being disgusting). Four looks to compare, EffectStyle below; the models stay 3D and inked whichever
// is picked. Each effect is a group placed in its person's frame, with a `tick(t)` (t in seconds) in its userData that
// the workbench calls every frame; nothing moves on its own.
import * as THREE from 'three';
import type { BoxPart } from '../../../src/game/box-part';
import { boxGeo, mergeGeo, paintMat } from '../../../src/game/render/models';
import { col } from '../../../src/world/three-legacy';
import {
  BOIL_SIZE,
  BOIL_TURN_RAD,
  boil,
  cloud,
  EffectLayer,
  ease,
  INK,
  inked,
  layerGroup,
  pick,
  pop,
  type RaySet,
  rays,
  sticker,
  stickerPiece,
  TICK_EFFECTS,
  type Vec,
  word,
} from '../paintball-pistol/comic-fx';
import { BodyKind } from './people-model';

export const EffectKind = {
  NOTES: 'notes',
  BASS: 'bass',
  DUNK: 'dunk',
  BURP: 'burp',
  FART: 'fart',
  HORN: 'horn',
  SING: 'sing',
} as const;
export type EffectKind = (typeof EffectKind)[keyof typeof EffectKind];

/**
 * How the effects look. SOFT: see-through boxes that drift and fade (the first draft). COMIC: flat cut-out stickers
 * with the models' ink round them and a sound-effect word, Scott Pilgrim's comic panels over the 3D. INKED: the boxes,
 * solid and inked like the models. All but SOFT have the comic layers too, each switched on its own (EffectLayer): a
 * sound-effect word on the big moments, and action rays shot out along the effect's direction. All but SOFT pop in and
 * out instead of fading, as a comic's panels do,
 * and boil: they move smoothly, while their drawing wobbles BOIL_FPS times a second.
 */
export const EffectStyle = { SOFT: 'soft', COMIC: 'comic', INKED: 'inked' } as const;
export type EffectStyle = (typeof EffectStyle)[keyof typeof EffectStyle];
export const EFFECT_STYLE_NAMES: Record<EffectStyle, string> = {
  [EffectStyle.SOFT]: 'See-through boxes',
  [EffectStyle.COMIC]: 'Comic stickers',
  [EffectStyle.INKED]: 'Inked boxes',
};

interface Emitter {
  kind: EffectKind;
  at: Vec; // in the person's frame: metres, face along +z, feet at y = 0
  armed?: boolean; // only with the weapons on (lillebror's sub is there only then)
  unarmed?: boolean; // only with the weapons off (Freddie sings into the mic until he draws his revolver)
}

// where each person's effects come from, by kind; a person not listed has none
const EMITTERS: Partial<Record<string, Emitter[]>> = {
  [BodyKind.EPA_SHORT]: [{ kind: EffectKind.NOTES, at: [-0.235, 1.3, 0.2] }], // the DJ's speaker, its front end
  [BodyKind.EPA_KID]: [{ kind: EffectKind.BASS, at: [-0.33, 1.05, 0.3], armed: true }], // the Basbazookan's cone
  [BodyKind.EPA]: [{ kind: EffectKind.DUNK, at: [-0.27, 0.895, 0.29], armed: true }], // his Dunken 2's speaker
  [BodyKind.RAGGARE]: [{ kind: EffectKind.BURP, at: [0.03, 1.64, 0.16] }], // Wagge burps,
  [BodyKind.RAGGARE_CONNY]: [{ kind: EffectKind.FART, at: [0, 0.82, -0.2] }], // Conny answers from behind
  [BodyKind.RAGGARE_FUSION]: [{ kind: EffectKind.HORN, at: [-0.45, 2.33, 0.24] }], // Wagge's gas out of Conny's horn
  [BodyKind.RAGGARE_LEGEND]: [
    { kind: EffectKind.SING, at: [-0.32, 1.75, 0.42], unarmed: true }, // Freddie's mic, its grille,
    { kind: EffectKind.SING, at: [0.3, 0.945, 0.49], armed: true }, // or his song out of his six-shooter's muzzle
  ],
};

// the gang's green, its white and the girl's pink echo; gas a dull khaki, never the gegga's lime or pink
const NOTE_COLOURS = ['#3fd14a', '#f4f1ea', '#f28dbb'];
// Freddie's notes: the raggare's cream and fox rust, the pensioners' lilac, and the EPA gang's green, as he sings
// their music too: the crossover his clothes already are
const SING_COLOURS = ['#f2f0ea', '#b5562a', '#7d6a86', '#3fd14a'];
const isNotes = (kind: EffectKind) => kind === EffectKind.NOTES || kind === EffectKind.SING;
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
  [EffectKind.SING]: '#b5562a',
};
const WORDS: Partial<Record<EffectKind, readonly string[]>> = {
  [EffectKind.BASS]: ['DUNK!', 'BOM!', 'WUMM!'],
  [EffectKind.DUNK]: ['DUNKA!', 'BOM BOM!', 'DUNK!', 'WUMM!'],
  [EffectKind.BURP]: ['RAAAP!', 'BÖÖRP!', 'RAP!'],
  [EffectKind.FART]: ['PRUTT!', 'PRRRT!', 'PFFT!'],
  [EffectKind.HORN]: ['TUUUT!', 'HONK!', 'TUUT-TUT!'],
  [EffectKind.SING]: ['WOP-BOP!', 'JA MÄN!', 'ROCK!'],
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
  [EffectKind.FART]: { ...GAS_TIMING, PERIOD_S: 10, LIFE_S: 2.2, PIECES: 7, SPREAD_S: 0.7 }, // the cloud stays 8 s
  [EffectKind.HORN]: { ...GAS_TIMING, PERIOD_S: 3.4, LIFE_S: 1.4 },
  // his special attack: a burst of notes fired out of the mic, then a breath
  [EffectKind.SING]: { PERIOD_S: 2.8, LIFE_S: 0.9, PIECES: 8, SPREAD_S: 0.5 },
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
const noteColours = (kind: EffectKind) => (kind === EffectKind.SING ? SING_COLOURS : NOTE_COLOURS);
const boxesOf = (kind: EffectKind, i: number): BoxPart[] =>
  isNotes(kind)
    ? paint(NOTE, noteColours(kind)[i % noteColours(kind).length])
    : isBass(kind)
      ? ring(0.3, 0.025)
      : [[0.08, 0.08, 0.08, 0, 0, 0, GAS_COLOUR[kind]]];

// See-through for SOFT, so each fades on its own; solid for the inked looks, so the game's toon pass inks them as it
// does the models (it inks only solid materials)
// Each piece's shape is built once for every effect that shows it (a note in one colour, a ring, a puff), so the toon
// pass inks it once too: its ink lines are cached by geometry. A see-through piece fades on its own, so its material is
// its own.
const pieceGeos = new Map<string, THREE.BufferGeometry>();
function boxPiece(kind: EffectKind, i: number, solid: boolean) {
  const boxes = boxesOf(kind, i),
    key = JSON.stringify(boxes),
    geo = pieceGeos.get(key) ?? boxGeo(boxes);
  pieceGeos.set(key, geo);
  const m = new THREE.Mesh(
    geo,
    solid ? paintMat : new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
  m.castShadow = solid;
  m.receiveShadow = true;
  m.userData.shared = true; // the shape is shared; only a see-through piece's own material goes with it
  m.userData.owned = solid ? [] : [m.material];
  return m;
}

// The bass ring: a real slow-vehicle triangle, the one every EPA must carry and #868's weapons wear, flying out of the
// speaker. A frame with thickness, its red border outside and its orange-red band inside, solid and inked by the toon
// pass like the models, so it reads from every side (two crossed flat pictures read as one merged shape). Built once,
// 1 m across, scaled as it flies; it tumbles a little, so its depth shows.
const SIGN_RED = '#d42a1e',
  SIGN_ORANGE = '#ff6a2a';
// a triangular frame, point up, centred, its corners r from the middle outside and hole from it inside, depth thick
function triangleFrame(r: number, hole: number, depth: number) {
  const corners = (radius: number) =>
    [0, 1, 2].map(i => {
      const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
      return new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * radius);
    });
  const shape = new THREE.Shape(corners(r));
  shape.holes.push(new THREE.Path(corners(hole).reverse()));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}
let signGeo: THREE.BufferGeometry | null = null;
function signTriangle(sizeM: number) {
  signGeo ??= mergeGeo([
    [triangleFrame(0.5, 0.38, 0.06), SIGN_RED],
    [triangleFrame(0.38, 0.29, 0.05), SIGN_ORANGE],
  ]);
  const m = new THREE.Mesh(signGeo, paintMat);
  m.userData.sizeM = sizeM;
  m.userData.shared = true; // the sign's shape is built once for all of them, and the material is the models'
  m.userData.owned = [];
  return m;
}
const RAYS_RAGGARE = ['#b5562a', '#f2f0ea', '#ffffff', '#b5562a'];
// the EPA side's rays led by the gang's green, with white to make it flash and one in black
const RAYS_EPA = ['#3fd14a', '#3fd14a', '#ffffff', '#3fd14a', '#ff5fd2']; // the pink: the gang's echo and the dans'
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
  [EffectKind.SING]: {
    COLOURS: ['#f2f0ea', '#b5562a', '#ffffff', '#7d6a86', '#3fd14a'],
    DIR: [0, 0.05, 1],
    COUNT: 8,
    SPREAD_RAD: 0.35,
    LENGTH_M: 1.4,
    WIDTH_M: 0.045,
    LIFE_S: 0.35,
    BEATS_S: [0, 0.25],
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
const comicPiece = (kind: EffectKind, i: number) =>
  isNotes(kind)
    ? boxPiece(kind, i, true) // the notes as inked boxes, things in the world as the models are
    : isBass(kind)
      ? signTriangle(0.34)
      : stickerPiece(cloud(GAS_COLOUR[kind]), 0.16);

// ---------- the raggare's gas as areas: where it hurts, so a player learns to stay out ----------
// From the raggare-brawlers plan (raggare-brawlers.md): Wagge's burp is a cone that shoves you back, its reach shown
// faintly on the ground while he winds up; Conny's fart is a low dome left where he stood, hurting while you're in it,
// its edge a dark ring with puffs rolling round it and two flies over it. Both in the stink olive, see-through, so the
// cast shows through them; the two gases share the colour but never the shape.
const STINK = '#7d8a2e',
  STINK_RIM = '#5f5a22';
const BURP_AREA = { RANGE_M: 4, HALF_ANGLE_RAD: Math.PI / 6, WIND_UP_S: 0.8, GROW_S: 0.15, GONE_S: 0.4 };
const FART_AREA = { RADIUS_M: 1.25, HEIGHT_M: 1.2, BEHIND_M: 0.6, HOLD_S: 8, THIN_S: 2, END_SCALE: 0.6, FLIES: 2 };
const seeThrough = (colour: string, opacity: number) =>
  new THREE.MeshBasicMaterial({
    color: col(colour),
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
interface Area {
  parts: THREE.Object3D[];
  tick: (loop: number, periodS: number, t: number) => void;
}
// the burp, from the mouth at `at`: the cone over the 0.4 s it lasts, and its reach on the ground while he winds up
function burpArea(at: Vec): Area {
  const { RANGE_M: range, HALF_ANGLE_RAD: half } = BURP_AREA,
    groundMat = seeThrough(STINK, 0.25),
    ground = new THREE.Mesh(
      new THREE.CircleGeometry(range, 16, Math.PI / 2 - half, half * 2).rotateX(Math.PI / 2),
      groundMat,
    ),
    coneMat = seeThrough(STINK, 0.4),
    cone = new THREE.Mesh(
      new THREE.ConeGeometry(range * Math.tan(half), range, 20, 1, true)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, range / 2)
        .scale(1, 0.5, 1), // flattened to a fan: a round cone from a mouth 1.75 m up would reach into the ground
      coneMat,
    );
  ground.position.y = 0.02 - at[1];
  return {
    parts: [ground, cone],
    tick: (loop, periodS) => {
      const windingUp = loop > periodS - BURP_AREA.WIND_UP_S,
        blast = loop < BURP_AREA.GONE_S;
      ground.visible = windingUp || blast;
      groundMat.opacity = windingUp ? 0.25 * ((loop - (periodS - BURP_AREA.WIND_UP_S)) / BURP_AREA.WIND_UP_S) : 0.3;
      cone.visible = blast;
      if (!blast) return;
      const size = ease(Math.min(1, loop / BURP_AREA.GROW_S));
      cone.scale.set(size, size, size);
      coneMat.opacity = 0.4 * Math.min(1, (BURP_AREA.GONE_S - loop) / 0.15);
    },
  };
}
// the fart, behind and below Conny at `at`: a dome on the ground for 8 s, shrinking and thinning in its last 2
function fartArea(at: Vec): Area {
  const { RADIUS_M: r, HEIGHT_M: h, HOLD_S: hold, THIN_S: thin, END_SCALE: end } = FART_AREA,
    spot = new THREE.Group(),
    domeMat = seeThrough(STINK, 0.28),
    dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1),
      domeMat,
    ),
    // the edge you mustn't cross: solid, so the toon pass inks it like the models
    rim = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.08, r + 0.04, 40).rotateX(-Math.PI / 2).translate(0, 0.015, 0),
      new THREE.MeshLambertMaterial({ color: col(STINK_RIM) }),
    ),
    puffs = [0, 1, 2, 3].map(() => stickerPiece(cloud(GAS_COLOUR[EffectKind.FART]), 0.35)),
    flies = Array.from(
      { length: FART_AREA.FLIES },
      () => new THREE.Mesh(boxGeo([[0.03, 0.02, 0.04, 0, 0, 0, '#151515']]), paintMat),
    );
  spot.position.set(0, -at[1], -FART_AREA.BEHIND_M);
  spot.add(dome, rim, ...puffs, ...flies);
  return {
    parts: [spot],
    tick: (loop, _periodS, t) => {
      spot.visible = loop < hold;
      if (!spot.visible) return;
      const leaving = Math.max(0, (loop - (hold - thin)) / thin),
        size = Math.min(1, loop / 0.3) * (1 - leaving * (1 - end));
      dome.scale.setScalar(size);
      rim.scale.setScalar(size);
      domeMat.opacity = 0.28 * (1 - leaving * 0.6);
      for (let i = 0; i < puffs.length; i++) {
        const a = loop * 0.35 + (i / puffs.length) * Math.PI * 2;
        puffs[i].position.set(Math.cos(a) * r * size, 0.18 + Math.sin(loop * 2 + i) * 0.04, Math.sin(a) * r * size);
      }
      for (let i = 0; i < flies.length; i++) {
        const a = t * (5 + i) + i * Math.PI;
        flies[i].position.set(
          Math.cos(a) * 0.35,
          h * size + 0.25 + Math.sin(t * 13 + i) * 0.05,
          Math.sin(a * 1.3) * 0.3,
        );
      }
    },
  };
}

function effect({ kind, at }: Emitter, style: EffectStyle): THREE.Group {
  const g = new THREE.Group(),
    time = TIMING[kind],
    comic = style === EffectStyle.COMIC,
    popping = style !== EffectStyle.SOFT,
    // the rays and the words with every popping look; each is a layer the page switches on its own
    layered = popping,
    pieces: THREE.Object3D[] = [];
  g.position.set(...at);
  for (let i = 0; i < time.PIECES; i++) {
    const p = comic ? comicPiece(kind, i) : boxPiece(kind, i, style !== EffectStyle.SOFT);
    pieces.push(p);
    g.add(p);
  }
  // the comic word, and action rays shot along the effect's direction; the notes are their own word
  const wordStickers = layered
      ? (WORDS[kind] ?? []).map(text => stickerPiece(word(text, WORD_FILL[kind] ?? BASS_COLOUR), 0.5))
      : [],
    raySet = layered ? RAYS[kind] : undefined,
    shot = raySet ? rays(raySet) : null;
  for (const w of wordStickers) w.renderOrder = 2;
  g.add(
    layerGroup(EffectLayer.WORDS, wordStickers),
    layerGroup(EffectLayer.RAYS, shot ? shot.list.map(r => r.mesh) : []),
  );
  // where the gas hurts: the burp's cone, the fart's dome
  const area = kind === EffectKind.BURP ? burpArea(at) : kind === EffectKind.FART ? fartArea(at) : null;
  if (area) g.add(...area.parts);
  let round = -1;
  const out = kind === EffectKind.FART ? -1 : 1;

  // where piece i is at u (0 to 1 of its life) at time t: its position, size and, for SOFT, opacity
  const place = (m: THREE.Object3D, i: number, u: number, t: number) => {
    const fadeIn = Math.min(1, u / 0.12),
      fadeOut = Math.min(1, (1 - u) / 0.4),
      side = i % 2 ? 1 : -1,
      wobble = popping ? boil(t, i) : 0;
    let grow = 1;
    if (kind === EffectKind.SING) {
      // fired out of the mic: forward in a fan, fast, spinning as they go
      const fan = (i / (time.PIECES - 1) - 0.5) * 1.1;
      m.position.set(Math.sin(fan) * ease(u) * 0.9, Math.sin(u * 7 + i) * 0.06 + ease(u) * 0.15, ease(u) * 2.2);
      m.rotation.set(0, fan, u * 6 * (i % 2 ? 1 : -1) + wobble * BOIL_TURN_RAD);
      grow = 1.3;
    } else if (kind === EffectKind.NOTES) {
      // up and out of the speaker, swaying, tipping as it goes
      m.position.set(Math.sin(u * 6 + i) * 0.12, ease(u) * 0.8, ease(u) * 0.35);
      m.rotation.z = Math.sin(u * 5 + i) * 0.4 + wobble * BOIL_TURN_RAD * 2;
      grow = popping ? 1 : 0.4 + 0.6 * fadeIn;
    } else if (isBass(kind)) {
      // a ring flying out of the speaker and growing, tumbling a little so its depth shows
      m.position.set(0, 0, ease(u) * 1.4);
      m.rotation.set(Math.sin(u * 4 + i) * 0.35, Math.sin(u * 3 + i * 2) * 0.45, wobble * BOIL_TURN_RAD);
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
    area?.tick(loop, time.PERIOD_S, t);
    const wordSticker = wordStickers.length ? wordStickers[pick(now, wordStickers.length)] : null;
    for (const w of wordStickers) w.visible = false;
    for (let i = 0; i < pieces.length; i++) {
      const m = pieces[i],
        u = (loop - (i / time.PIECES) * time.SPREAD_S) / time.LIFE_S,
        // a stream (the notes) wraps round; a burst waits for the next loop
        v = kind === EffectKind.NOTES ? ((u % 1) + 1) % 1 : u;
      m.visible = v >= 0 && v <= 1;
      if (m.visible) place(m, i, v, t);
    }
    if (wordSticker) {
      const u = loop / WORD_LIFE_S,
        size = wordSticker.userData.sizeM * pop(Math.min(u, 1)) * (1 + boil(t, 7) * BOIL_SIZE);
      wordSticker.visible = u <= 1;
      wordSticker.scale.set(size, size * 0.75, 1);
      wordSticker.position.set(kind === EffectKind.FART ? -0.25 : 0.25, 0.3 + u * 0.08, out * 0.1);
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

export { TICK_EFFECTS };

/** The effects switched on and off together in the workbench. */
export const EffectGroup = { MUSIC: 'music', BASS: 'bass', GAS: 'gas', SHOTS: 'shots', KNOCKOUT: 'knockout' } as const;
export type EffectGroup = (typeof EffectGroup)[keyof typeof EffectGroup];
export const EFFECT_GROUP_NAMES: Record<EffectGroup, string> = {
  [EffectGroup.MUSIC]: 'Music (the DJ, Freddie)',
  [EffectGroup.BASS]: 'Bass (the Dunkens)',
  [EffectGroup.GAS]: 'Gas (burps, farts, the horn)',
  [EffectGroup.SHOTS]: 'Shots (the guns)',
  [EffectGroup.KNOCKOUT]: 'Knockout',
};
const GROUP_OF: Record<EffectKind, EffectGroup> = {
  [EffectKind.NOTES]: EffectGroup.MUSIC,
  [EffectKind.BASS]: EffectGroup.BASS,
  [EffectKind.DUNK]: EffectGroup.BASS,
  [EffectKind.BURP]: EffectGroup.GAS,
  [EffectKind.FART]: EffectGroup.GAS,
  [EffectKind.HORN]: EffectGroup.GAS,
  [EffectKind.SING]: EffectGroup.MUSIC,
};

/** A person's effects, in their frame, or null when they have none; armed: with the weapons on; on: whether a group
 * is switched on. */
export function effectsFor(
  kind: string,
  armed: boolean,
  style: EffectStyle,
  on: (group: EffectGroup) => boolean,
): THREE.Group | null {
  const emitters = (EMITTERS[kind] ?? []).filter(
    e => (!e.armed || armed) && !(e.unarmed && armed) && on(GROUP_OF[e.kind]),
  );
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
  COLOURS: ['#fff3b0', '#ffffff', '#fff3b0'],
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
// the X eyes' colours, see-through at full, so the ink pass leaves them; shared by every knockout
const KO_EYES = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });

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
    eyes = new THREE.Mesh(
      mergeGeo(
        [-1, 1].flatMap(side => {
          const eyeX = x + side * w * 0.21;
          return [
            [new THREE.BoxGeometry(w * 0.26, h * 0.2, 0.004).translate(eyeX, eyeY, front + 0.013), skin] as const,
            ...[-1, 1].map(
              turn =>
                [
                  new THREE.BoxGeometry(w * 0.22, w * 0.05, 0.004)
                    .rotateZ((turn * Math.PI) / 4)
                    .translate(eyeX, eyeY, front + 0.017),
                  INK,
                ] as const,
            ),
          ];
        }),
      ),
      KO_EYES,
    );
  for (const r of flash.list) r.mesh.position.set(x, top, z);
  g.add(
    layerGroup(
      EffectLayer.RAYS,
      flash.list.map(r => r.mesh),
    ),
  );
  eyes.receiveShadow = true;
  eyes.userData.shared = true; // KO_EYES is every knockout's: only this one's shape goes with it
  eyes.userData.owned = [eyes.geometry];
  g.add(...stars, eyes);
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
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i],
        a = t * KO.STAR_TURN_RAD_S + (i / 3) * Math.PI * 2,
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
    }
    eyes.visible = out;
  };
  return g;
}
