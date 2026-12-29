// A dive's splash (#2603): white spray thrown up from where it went in, with the car smoke's puffs (puffs.ts). A clean
// dive throws up a little, a magplask more, a bomben a fountain; with reduced motion it's foam on the water that fades
// where it lies, nothing thrown.
import * as THREE from 'three';
import { DiveKind } from '../sim/dive';
import type { PuffLook, PuffPool } from './puffs';

/** puffs a splash makes, how fast its spray goes up and out (m/s) and how big a puff starts (m), by how it went in */
const SPLASH = {
  [DiveKind.CLEAN]: { n: 5, upMs: 1.6, outMs: 0.4, sizeM: 0.35 },
  [DiveKind.MAGPLASK]: { n: 9, upMs: 1.2, outMs: 1.4, sizeM: 0.5 },
  [DiveKind.BOMB]: { n: 18, upMs: 4.2, outMs: 1.6, sizeM: 0.8 },
} as const;
const LIFE_S = 0.7,
  CALM_LIFE_S = 1.2;

const look: PuffLook = {
  life: 0,
  rise: 0,
  vx: 0,
  vz: 0,
  size: 0,
  grow: 0,
  alpha: 0.75,
  color: new THREE.Color(0xf4f8fb),
};

/** Throws up the splash of a dive that went in as `kind` at (x, y, z), y the water's surface. */
export function diveSplash(
  puffs: Pick<PuffPool, 'emit'>,
  x: number,
  y: number,
  z: number,
  kind: DiveKind,
  calm: boolean,
  rnd: () => number,
) {
  const s = SPLASH[kind];
  for (let i = 0; i < s.n; i++) {
    const a = (i / s.n) * Math.PI * 2 + rnd(),
      k = 0.5 + rnd() * 0.5;
    look.life = calm ? CALM_LIFE_S : LIFE_S * k + 0.2;
    look.rise = calm ? 0 : s.upMs * k;
    look.vx = calm ? 0 : Math.sin(a) * s.outMs * k;
    look.vz = calm ? 0 : Math.cos(a) * s.outMs * k;
    look.size = s.sizeM * k;
    look.grow = calm ? s.sizeM : s.sizeM * 2;
    const r = calm ? s.sizeM * (i % 2) : 0; // the foam lies in a ring round where you went in
    puffs.emit(x + Math.sin(a) * r, y + 0.05, z + Math.cos(a) * r, look);
  }
}
