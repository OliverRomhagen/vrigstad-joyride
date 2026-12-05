// The comic effects' toolkit, for the weapon drafts and the people drafts above them (#977): flat stickers cut out
// of a canvas with the models' ink round them, sound-effect words, 3D action rays, and the pop and the boil they move
// with. Drafts, drawn by the workbenches, until effects go into the game. Each effect is a group with a tick(t) in its
// userData, under TICK_EFFECTS, that the page calls every frame; nothing moves on its own.
import * as THREE from 'three';
import { INK_COLOR } from '../../../src/game/render/ink-flag';
import { AMMOS, AmmoId } from '../../../src/game/sim/ammo';
import { col } from '../../../src/world/three-legacy';

export type Vec = [x: number, y: number, z: number];

/** The comic layers a viewer switches on and off on their own, over every effect: the action rays, and the sound-effect
 * words in their bursts. */
export const EffectLayer = { RAYS: 'rays', WORDS: 'words' } as const;
export type EffectLayer = (typeof EffectLayer)[keyof typeof EffectLayer];
// One layer's parts in a group of their own at the effect's origin, marked with its layer, so a page hides the layer by
// hiding the group: an effect's tick sets each part's own visibility every frame, and would undo it on the part.
export function layerGroup(layer: EffectLayer, parts: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.effectLayer = layer;
  if (parts.length) g.add(...parts);
  return g;
}
// which of a list goes off in round n of an effect's loop: shuffled by a hash, so it doesn't just count round
export const pick = (n: number, count: number) => {
  const h = Math.sin(n * 91.31 + count * 7.17) * 43758.5453;
  return Math.floor((h - Math.floor(h)) * count);
};
// ---------- the comic pieces: flat stickers ----------
// Drawn once on a canvas each and shared by every sticker of that look, cut out by alphaTest (no blending, no
// sorting): a flat colour with the models' ink round it, as a comic panel's. Shared, so a scene's disposal skips them.
// Drawn in a 256-pixel square and scaled to TEX_PX: a sticker is at most half a metre, a hundred-odd pixels on a phone
// at the chase camera, so 128 holds its edge there at a quarter of the memory (about 90 KB each, mipmaps included).
const DRAW_PX = 256,
  TEX_PX = 128;
export const INK = `#${INK_COLOR.toString(16).padStart(6, '0')}`;
const stickerCache = new Map<string, THREE.SpriteMaterial>();
export function sticker(key: string, draw: (c: CanvasRenderingContext2D) => void, px = TEX_PX): THREE.SpriteMaterial {
  let material = stickerCache.get(key);
  if (!material) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.scale(px / DRAW_PX, px / DRAW_PX);
    draw(c);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    // cut out by alphaTest alone, so out of the sorted see-through pass (a SpriteMaterial is see-through by default)
    material = new THREE.SpriteMaterial({ map, alphaTest: 0.5, transparent: false });
    stickerCache.set(key, material);
  }
  return material;
}
// the outline trick: every shape stroked thick in ink first, then filled on top, so the ink shows only round the edge
export function inked(c: CanvasRenderingContext2D, fill: string, shapes: ((c: CanvasRenderingContext2D) => void)[]) {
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
export const circle = (x: number, y: number, r: number) => (c: CanvasRenderingContext2D) =>
  c.arc(x, y, r, 0, Math.PI * 2);
export const cloud = (fill: string) =>
  sticker(`cloud${fill}`, c => {
    inked(c, fill, [circle(90, 150, 60), circle(150, 120, 70), circle(180, 170, 50), circle(120, 185, 45)]);
    c.fillStyle = 'rgba(255,255,255,0.35)'; // one flat highlight, a comic's
    c.beginPath();
    c.arc(130, 100, 26, Math.PI, Math.PI * 1.6);
    c.lineTo(130, 100);
    c.fill();
  });
export const word = (text: string, fill: string) =>
  sticker(`word${text}${fill}`, c => {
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
    c.fillStyle = WHITE;
    c.fillText(text, 0, 0);
    c.restore();
  });
// ---------- action rays: speed lines in the world ----------
// Thin spikes shot out of where the effect starts (a muzzle, a mouth, a horn's bell, a sub's cone), along its
// direction, so they say which way it went and how fast: thick at the source, tapering to a point, each shooting out
// and then flying off its own tip. 3D, seen from any angle, not a sticker on the screen. Unlit, flat colour, and solid,
// so the toon pass inks their edges as it does the models': the inked look carried into the effects. One shared spike
// and one material a colour, so a scene's disposal skips them; in the game they'd be one batch for every ray in view.
const RAY_GEO = new THREE.ConeGeometry(0.5, 1, 3).translate(0, 0.5, 0); // base at 0, tip at 1, along +y
const rayMats = new Map<string, THREE.MeshBasicMaterial>();
const rayMat = (colour: string) => {
  let m = rayMats.get(colour);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: col(colour) });
    rayMats.set(colour, m);
  }
  return m;
};
export interface RaySet {
  COLOURS: readonly string[]; // the family's own, a dark, a light, and white
  DIR: Vec; // the shot's direction, in the person's frame
  COUNT: number;
  SPREAD_RAD: number; // how far from DIR a ray may point
  LENGTH_M: number; // how far the longest ray reaches
  WIDTH_M: number; // its base
  LIFE_S: number; // from out to gone
  BEATS_S?: readonly number[]; // fired again on each of these moments of the loop (s), for a beat; once at 0 without
}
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
export function rays(set: RaySet) {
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

export function stickerPiece(material: THREE.SpriteMaterial, sizeM: number) {
  const s = new THREE.Sprite(material);
  s.userData.sizeM = sizeM;
  s.userData.shared = true; // the material and its picture are the cache's, kept for the next scene
  s.userData.owned = [];
  return s;
}
// ---------- motion ----------
export const ease = (u: number) => 1 - (1 - u) ** 3;
// a comic's pop: overshoot in, hold, and out quicker than in (exits are quicker and plainer than entrances)
export const pop = (u: number) =>
  u < 0.08 ? (u / 0.08) * 1.2 : u < 0.16 ? 1.2 - ((u - 0.08) / 0.08) * 0.2 : u > 0.9 ? (1 - u) / 0.1 : 1;
// The boil: a hand-drawn line never sits still, so each piece is a hair bigger or smaller, BOIL_FPS times a second,
// while its movement stays smooth. Stepping the movement itself (drawn "on twos") read as lag.
const BOIL_FPS = 8;
export const BOIL_SIZE = 0.07, // ± a share of its size
  BOIL_TURN_RAD = 0.08; // ± a box's tilt
export const boil = (t: number, i: number) => {
  const n = Math.sin((Math.floor(t * BOIL_FPS) + 1) * 12.9898 + i * 78.233) * 43758.5453;
  return n - Math.floor(n) - 0.5;
};

/** The userData key of the function that moves a person's effects to time t (s). */
export const TICK_EFFECTS = 'tickEffects';

// ---------- a gun's shot ----------
// What a weapon draft looks like as it fires, from the Super Battle Golf read and the comic look picked for the people
// (#977): rays out of the muzzle along the shot, white and in the ammo's own colours (src/game/sim/ammo.ts), and a
// puff of paint mist in the ammo's colour paled towards white, as the game's own puff has it (#920). Only a legendary
// gets a word: guns fire often, and a word on every shot would be noise. Every shot differs: the rays are re-rolled and
// the word picked again. Looped, as the workbenches show it. The Dunkens fire their bass from the people drafts, and the shovel and the fotanglar don't
// shoot, so they get none.
const SHOT = { PERIOD_S: 1.4, PUFF_LIFE_S: 0.45, WORD_LIFE_S: 0.6, PUFFS: 3 };
const WHITE = '#ffffff';
const ammoColours = (id: AmmoId) => AMMOS.find(a => a.id === id)?.colours ?? [WHITE];
const LEGENDARY_DRAFTS = new Set(['4', 'gp', 'j']); // Trisspuffran, Guldärtpuffran, Ljuva åren: gold leaf
const PUFF_PALE = 0.6; // how far towards white the puff's paint mist is
const SHOT_WORDS: Partial<Record<AmmoId, readonly string[]>> = {
  [AmmoId.GEGGA]: ['PLOPP!', 'SPLAT!', 'PANG!', 'PFFT!'],
  [AmmoId.DANS]: ['DUNKA!', 'BOM!'],
};
// which ammo a draft fires, by its id (draftModel's): the dans weapons dans, the shovel and the fotanglar nothing
const DANS_DRAFTS = new Set(['k', 'j']);
// none for the Dunken, the shovel and the fotanglar; none for Rock-Rullen, which fires Freddie's song (its notes are
// his effect, drawn by the people drafts, #977), or for the raggare's garage tools, which are swung
const NO_SHOT = new Set(['rr', 'tj', 'hk', 'dk', 'km']);
const shotAmmo = (id: string): AmmoId | null =>
  /^d\d/.test(id) || /^m\d/.test(id) || /^f\d/.test(id) || NO_SHOT.has(id)
    ? null
    : DANS_DRAFTS.has(id)
      ? AmmoId.DANS
      : AmmoId.GEGGA;
const _v = new THREE.Vector3();
// the muzzle: the middle of whatever reaches furthest forward (-z), in the model's own frame
function muzzleOf(model: THREE.Object3D): THREE.Vector3 {
  model.updateMatrixWorld(true);
  const toModel = new THREE.Matrix4().copy(model.matrixWorld).invert(),
    points: THREE.Vector3[] = [];
  model.traverse(o => {
    const pos = (o as THREE.Mesh).geometry?.attributes?.position;
    if (!(o as THREE.Mesh).isMesh || !pos) return;
    for (let i = 0; i < pos.count; i++)
      points.push(_v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(toModel).clone());
  });
  const front = Math.min(...points.map(p => p.z)),
    tip = points.filter(p => p.z < front + 0.012);
  return tip
    .reduce((sum, p) => sum.add(p), new THREE.Vector3())
    .divideScalar(tip.length)
    .setZ(front);
}

/** A weapon draft's shot, at its muzzle, in its own frame (muzzle along -z); null for one that doesn't shoot. */
export function shotEffectFor(draftId: string, model: THREE.Object3D): THREE.Group | null {
  const ammo = shotAmmo(draftId);
  if (!ammo) return null;
  const colours = ammoColours(ammo),
    set: RaySet = {
      COLOURS: [WHITE, ...colours.slice(0, 3), WHITE],
      DIR: [0, 0.03, -1],
      COUNT: 8,
      SPREAD_RAD: 0.2,
      LENGTH_M: 0.9,
      WIDTH_M: 0.022,
      LIFE_S: 0.25,
    },
    g = new THREE.Group(),
    shot = rays(set),
    puffs = Array.from({ length: SHOT.PUFFS }, (_, i) => {
      const mist = `#${new THREE.Color(colours[i % colours.length]).lerp(new THREE.Color(WHITE), PUFF_PALE).getHexString()}`;
      return stickerPiece(cloud(mist), 0.05);
    }),
    // in the ammo's first colour, so a gun's word never lands on a family's own (gegga's teal on the EPA's green);
    // smaller than a burp's 0.5 m, big enough to read
    words = LEGENDARY_DRAFTS.has(draftId)
      ? (SHOT_WORDS[ammo] ?? []).map(text => stickerPiece(word(text, colours[0]), 0.32))
      : [];
  g.position.copy(muzzleOf(model));
  for (const w of words) w.renderOrder = 2;
  g.add(
    layerGroup(
      EffectLayer.RAYS,
      shot.list.map(r => r.mesh),
    ),
    ...puffs,
    layerGroup(EffectLayer.WORDS, words),
  );
  let round = -1;
  g.userData[TICK_EFFECTS] = (t: number) => {
    const loop = t % SHOT.PERIOD_S,
      now = Math.floor(t / SHOT.PERIOD_S);
    if (now !== round) shot.roll(now * 7919 + 101);
    round = now;
    for (const r of shot.list) {
      const u = (loop - r.delay) / set.LIFE_S,
        head = ease(Math.min(1, Math.max(0, u * 1.6))),
        tail = ease(Math.min(1, Math.max(0, (u - 0.3) / 0.7))),
        width = r.width * (1 - tail * 0.6);
      r.mesh.visible = u >= 0 && u <= 1;
      r.mesh.position.copy(r.dir).multiplyScalar(tail * r.reach);
      r.mesh.scale.set(width, Math.max((head - tail) * r.reach, 0.001), width);
    }
    for (let i = 0; i < puffs.length; i++) {
      // a puff out of the muzzle, drifting on and up as it swells
      const p = puffs[i],
        u = loop / SHOT.PUFF_LIFE_S,
        size =
          p.userData.sizeM * (1 + ease(Math.min(u, 1)) * 2) * pop(Math.min(u, 1)) * (1 + boil(t, 30 + i) * BOIL_SIZE);
      p.visible = u <= 1;
      p.position.set(
        (i - 1) * 0.025,
        ease(Math.min(u, 1)) * 0.04 + i * 0.01,
        -ease(Math.min(u, 1)) * (0.08 + i * 0.04),
      );
      p.scale.set(size, size, 1);
    }
    const shown = words.length ? pick(now, words.length) : -1;
    for (let i = 0; i < words.length; i++) {
      const w = words[i],
        u = loop / SHOT.WORD_LIFE_S,
        size = w.userData.sizeM * pop(Math.min(u, 1)) * (1 + boil(t, 40) * BOIL_SIZE);
      w.visible = i === shown && u <= 1;
      w.position.set(0.06, 0.12 + u * 0.03, -0.1);
      w.scale.set(size, size * 0.75, 1);
    }
  };
  return g;
}
