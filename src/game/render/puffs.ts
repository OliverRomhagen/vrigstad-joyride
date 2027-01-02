// Smoke puffs: one ring of soft sprites shared by every effect that puffs smoke (a damaged car's bonnet, tyres sliding in a drift),
// so the game draws one pool, not one per effect. Puffs are owed per second and aged by dt, so neither depends on the frame rate.
import * as THREE from 'three';

/** Sprites in the shared ring: enough for a drift's two wheels and a couple of smoking cars at once (rate × life of each). */
export const PUFF_N = 96;

/** How one puff looks and moves over its life. */
export interface PuffLook {
  life: number; // s
  rise: number; // m/s up
  vx: number; // m/s sideways, east
  vz: number; // m/s sideways, south
  size: number; // m across at the start
  grow: number; // m more across at the end
  alpha: number; // opacity at the start; it fades to 0
  color: THREE.Color;
}

/** One puff as the pool keeps it: plain numbers, so stepPuff can be tested without a scene. */
export type PuffState = Omit<PuffLook, 'color'> & { age: number }; // age: s since it started

/**
 * Whole puffs an emitter makes now, after dt at `perS` puffs a second, with what it already owed. A number, not an object,
 * as it runs every frame: the caller keeps the rest, `owed + dt * perS - n`.
 */
export function puffsOwed(owed: number, dt: number, perS: number) {
  return Math.floor(owed + dt * perS);
}

/** Ages a puff by dt; false once its life is over. Moves are returned through `out` (m), so the caller adds them to its sprite. */
export function stepPuff(
  p: PuffState,
  dt: number,
  out: { dx: number; dy: number; dz: number; scale: number; opacity: number },
) {
  p.age += dt;
  const t = p.age / p.life;
  if (t >= 1) return false;
  out.dx = p.vx * dt;
  out.dy = p.rise * dt;
  out.dz = p.vz * dt;
  out.scale = p.size + t * p.grow;
  out.opacity = p.alpha * (1 - t);
  return true;
}

// a soft white disc, tinted per puff by its sprite's colour; the showroom's dust uses it too
export function smokeTexture(doc: Pick<Document, 'createElement'> = document) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d')!,
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

const _step = { dx: 0, dy: 0, dz: 0, scale: 0, opacity: 0 };

/** The shared ring of smoke puffs. Made once in main.ts (it draws a canvas, so not at import); update(dt) once a frame. */
export class PuffPool {
  private readonly sprites: THREE.Sprite[];
  private readonly states: PuffState[];
  private next = 0;

  constructor(scene: THREE.Object3D, n = PUFF_N) {
    const tex = smokeTexture();
    this.sprites = Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.visible = false;
      scene.add(s);
      return s;
    });
    this.states = this.sprites.map(() => ({ age: 0, life: 0, rise: 0, vx: 0, vz: 0, size: 0, grow: 0, alpha: 0 }));
  }

  /** Starts a puff at x, y, z (m), taking the oldest in the ring. */
  emit(x: number, y: number, z: number, look: PuffLook) {
    const i = this.next,
      s = this.sprites[i],
      p = this.states[i];
    this.next = (i + 1) % this.sprites.length;
    p.age = 0;
    p.life = look.life;
    p.rise = look.rise;
    p.vx = look.vx;
    p.vz = look.vz;
    p.size = look.size;
    p.grow = look.grow;
    p.alpha = look.alpha;
    s.position.set(x, y, z);
    s.scale.setScalar(look.size);
    s.material.color.copy(look.color);
    s.material.opacity = look.alpha;
    s.visible = true;
  }

  update(dt: number) {
    const { sprites, states } = this;
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      if (!s.visible) continue;
      if (!stepPuff(states[i], dt, _step)) {
        s.visible = false;
        continue;
      }
      s.position.x += _step.dx;
      s.position.y += _step.dy;
      s.position.z += _step.dz;
      s.scale.setScalar(_step.scale);
      s.material.opacity = _step.opacity;
    }
  }
}
