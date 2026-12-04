// Drafts of the little effects that come with the people, to see them on the models before any of it goes into the
// game: the EPA-DJ's music, lillebror's bass drop, the raggare's burps and farts. The style discussion asks for them
// (docs/plans/style-and-tone.md on #919: the EPA side fast and in your face, the raggare's loud and proud of being
// disgusting). Built of boxes like everything else, see-through so they fade, which also keeps them out of the ink.
// Each effect is a group placed in its person's frame, with a `tick(t)` (t in seconds) in its userData that the
// workbench calls every frame; nothing moves on its own.
import * as THREE from 'three';
import type { BoxPart } from '../../../src/game/box-part';
import { boxGeo } from '../../../src/game/render/models';
import { BodyKind } from './people-model';

export const EffectKind = { NOTES: 'notes', BASS: 'bass', BURP: 'burp', FART: 'fart' } as const;
export type EffectKind = (typeof EffectKind)[keyof typeof EffectKind];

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
  [BodyKind.RAGGARE]: [{ kind: EffectKind.BURP, at: [0.03, 1.64, 0.16] }], // Wagge burps,
  [BodyKind.RAGGARE_CONNY]: [{ kind: EffectKind.FART, at: [0, 0.82, -0.2] }], // Conny answers from behind
  [BodyKind.RAGGARE_FUSION]: [{ kind: EffectKind.BURP, at: [-0.45, 2.33, 0.24] }], // Wagge's gas out of Conny's horn
};

// the gang's green, its white and the girl's pink echo; gas a dull khaki, never the gegga's lime or pink
const NOTE_COLOURS = ['#3fd14a', '#f4f1ea', '#f28dbb'];
const BASS_COLOUR = '#3fd14a';
const BURP_COLOUR = '#b9b27a',
  FART_COLOUR = '#a39463';

// ---------- timing ----------
// One loop of an effect: its pieces leave in a burst, live LIFE_S, and the effect rests until PERIOD_S is up.
interface Timing {
  PERIOD_S: number;
  LIFE_S: number;
  PIECES: number;
  SPREAD_S: number; // how long the burst of pieces takes to leave
}
const TIMING: Record<EffectKind, Timing> = {
  [EffectKind.NOTES]: { PERIOD_S: 2.4, LIFE_S: 2.2, PIECES: 5, SPREAD_S: 2.4 }, // a steady stream while he plays
  [EffectKind.BASS]: { PERIOD_S: 2.6, LIFE_S: 0.9, PIECES: 3, SPREAD_S: 0.3 }, // a drop: three rings, then a beat
  [EffectKind.BURP]: { PERIOD_S: 4.2, LIFE_S: 1.8, PIECES: 6, SPREAD_S: 0.5 },
  [EffectKind.FART]: { PERIOD_S: 4.2, LIFE_S: 2.2, PIECES: 7, SPREAD_S: 0.7 },
};
// the fart answers the burp half a loop later, so the two take turns
const OFFSET_S: Partial<Record<EffectKind, number>> = { [EffectKind.FART]: 2.1 };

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
const ease = (u: number) => 1 - (1 - u) ** 3;

// a piece of an effect: its own see-through material, so each fades on its own
function piece(parts: BoxPart[]) {
  return new THREE.Mesh(
    boxGeo(parts),
    new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  );
}

function effect({ kind, at }: Emitter): THREE.Group {
  const g = new THREE.Group(),
    time = TIMING[kind],
    pieces: THREE.Mesh[] = [];
  g.position.set(...at);
  for (let i = 0; i < time.PIECES; i++) {
    const parts =
      kind === EffectKind.NOTES
        ? paint(NOTE, NOTE_COLOURS[i % NOTE_COLOURS.length])
        : kind === EffectKind.BASS
          ? ring(0.3, 0.025)
          : [[0.08, 0.08, 0.08, 0, 0, 0, kind === EffectKind.BURP ? BURP_COLOUR : FART_COLOUR] as BoxPart];
    const m = piece(parts);
    pieces.push(m);
    g.add(m);
  }
  // where piece i is at u (0 to 1 of its life): its position, size and opacity
  const place = (m: THREE.Mesh, i: number, u: number) => {
    const fadeIn = Math.min(1, u / 0.12),
      fadeOut = Math.min(1, (1 - u) / 0.4),
      side = i % 2 ? 1 : -1;
    if (kind === EffectKind.NOTES) {
      // up and out of the speaker, swaying, tipping as it goes
      m.position.set(Math.sin(u * 6 + i) * 0.12, ease(u) * 0.8, ease(u) * 0.35);
      m.rotation.z = Math.sin(u * 5 + i) * 0.4;
      m.scale.setScalar(0.4 + 0.6 * fadeIn);
    } else if (kind === EffectKind.BASS) {
      // a square ring the shape of the surround, flying out and growing
      m.position.set(0, 0, ease(u) * 1.4);
      m.scale.setScalar(0.8 + ease(u) * 1.8);
    } else {
      // a gas cloud: forward and up from the mouth, back and low from behind, swelling as it thins
      const out = kind === EffectKind.BURP ? 1 : -1,
        spread = (i / time.PIECES - 0.5) * 0.3;
      m.position.set(
        spread + side * u * 0.12,
        kind === EffectKind.BURP ? u * 0.35 : u * 0.1 - u * u * 0.05,
        out * ease(u) * 0.55,
      );
      m.rotation.set(u * 2 + i, u * 1.5 + i * 0.7, 0);
      m.scale.setScalar(0.6 + ease(u) * (kind === EffectKind.BURP ? 2.4 : 3));
    }
    (m.material as THREE.MeshLambertMaterial).opacity = fadeIn * fadeOut * (kind === EffectKind.NOTES ? 1 : 0.85);
  };
  g.userData.tick = (t: number) => {
    const loop = (t + (OFFSET_S[kind] ?? 0)) % time.PERIOD_S;
    pieces.forEach((m, i) => {
      const u = (loop - (i / time.PIECES) * time.SPREAD_S) / time.LIFE_S,
        // a stream (the notes) wraps round; a burst waits for the next loop
        v = kind === EffectKind.NOTES ? ((u % 1) + 1) % 1 : u;
      m.visible = v >= 0 && v <= 1;
      if (m.visible) place(m, i, v);
    });
  };
  return g;
}

/** The userData key of the function that moves a person's effects to time t (s). */
export const TICK_EFFECTS = 'tickEffects';

/** A person's effects, in their frame, or null when they have none; armed: with the weapons on. */
export function effectsFor(kind: string, armed: boolean): THREE.Group | null {
  const emitters = (EMITTERS[kind] ?? []).filter(e => !e.armed || armed);
  if (!emitters.length) return null;
  const g = new THREE.Group(),
    effects = emitters.map(effect);
  g.add(...effects);
  g.userData[TICK_EFFECTS] = (t: number) => {
    for (const e of effects) e.userData.tick(t);
  };
  return g;
}
