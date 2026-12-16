import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PUFF_N, type PuffLook, type PuffState, puffsOwed, stepPuff } from '#game/render/puffs';

const look: PuffLook = {
  life: 1,
  rise: 0.5,
  vx: 0.2,
  vz: -0.4,
  size: 0.4,
  grow: 1.8,
  alpha: 0.5,
  color: new THREE.Color(),
};

describe('puffs', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('imports without a DOM: the smoke texture is drawn when a PuffPool is made, not at import', () => {
    expect(typeof document).toBe('undefined');
    expect(PUFF_N).toBeGreaterThan(0);
  });

  it('owes the same puffs a second at 30, 60 and 144 fps', () => {
    for (const fps of [30, 60, 144]) {
      let owed = 0,
        made = 0;
      for (let f = 0; f < fps * 2; f++) {
        const due = puffsOwed(owed, 1 / fps, 14);
        owed = due.owed;
        made += due.n;
      }
      expect(made).toBeGreaterThanOrEqual(27); // 28 in 2 s, less the one still owed when rounding falls short
      expect(made).toBeLessThanOrEqual(28);
    }
  });

  it('moves, grows and fades a puff by dt, and ends it after its life', () => {
    const p: PuffState = { life: 1, rise: 0.5, vx: 0.2, vz: -0.4, size: 0.4, grow: 1.8, alpha: 0.5, age: 0 },
      out = { dx: 0, dy: 0, dz: 0, scale: 0, opacity: 0 };
    expect(stepPuff(p, 0.5, out)).toBe(true);
    expect(out.dx).toBeCloseTo(0.1);
    expect(out.dy).toBeCloseTo(0.25);
    expect(out.dz).toBeCloseTo(-0.2);
    expect(out.scale).toBeCloseTo(0.4 + 0.5 * 1.8);
    expect(out.opacity).toBeCloseTo(0.25);
    expect(stepPuff(p, 0.5, out)).toBe(false);
  });

  it('never cuts a tyre puff short at 120 fps: the ring reaches a sprite again only after its puff has faded', async () => {
    const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
    const { PuffPool } = await import('#game/render/puffs');
    const scene = new THREE.Scene(),
      pool = new PuffPool(scene),
      longest = { ...look, life: 1.2 * 1.2 }; // drift-fx's longest puff
    let owed = 0,
      emitted = 0,
      cut = 0;
    for (let f = 0; f < 120 * 5; f++) {
      const due = puffsOwed(owed, 1 / 120, 14);
      owed = due.owed;
      for (let i = 0; i < due.n * 2; i++) {
        if (scene.children[emitted % PUFF_N].visible) cut++; // both rear wheels
        pool.emit(0, 0, 0, longest);
        emitted++;
      }
      pool.update(1 / 120);
    }
    expect(emitted).toBeGreaterThan(PUFF_N);
    expect(cut).toBe(0);
  });
});
