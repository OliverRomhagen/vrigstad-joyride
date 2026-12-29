import { describe, expect, it } from 'vitest';
import {
  AT_FENCE_M,
  COME_AGAIN_S,
  FENCE_KEEP_M,
  HORSES,
  type Horse,
  HorseHerd,
  HorseState,
  inPaddock,
  LEAVE_M,
  PET_M,
  SPACE_M,
  WALK_MS,
} from '#game/sim/horses';
import { PADDOCK_CORNERS } from '#game/sim/paddock';
import { Keeper } from '#game/sim/riding';

const DT = 1 / 60;
type Point = { x: number; z: number };

// outside the paddock's east fence, a step from it, level with the trough (sim/paddock.ts: the fence runs from (-445, 393)
// to (-443, 450) there)
const BY_FENCE: Point = { x: -443.6, z: 410 };

function herdWith(you: () => Point | null) {
  return new HorseHerd({ you });
}
function run(herd: HorseHerd, s: number, each?: (k: readonly Horse[]) => void) {
  for (let t = 0; t < s; t += DT) {
    herd.update(DT);
    each?.(herd.horses);
  }
}

describe('the paddock’s horses', () => {
  it('start inside the paddock, one of each coat, the farm’s, standing', () => {
    const { horses } = herdWith(() => null);
    expect(horses.map(k => k.name)).toEqual(HORSES.map(h => h.name));
    expect(new Set(horses.map(k => k.coat)).size).toBe(3);
    for (const k of horses) {
      expect(inPaddock(k.x, k.z)).toBe(true);
      expect(k.keeper).toBe(Keeper.VILLAGE);
      expect(k.v).toBe(0);
    }
  });

  it('left alone, graze, walk and doze, never nearer the fence than they keep, nor into each other', () => {
    const herd = herdWith(() => null),
      seen = new Set<string>();
    let fastest = 0;
    run(herd, 600, horses => {
      for (const k of horses) {
        seen.add(k.state);
        fastest = Math.max(fastest, k.v);
        expect(inPaddock(k.x, k.z, FENCE_KEEP_M - 0.05)).toBe(true);
        for (const o of horses) if (o !== k) expect(Math.hypot(o.x - k.x, o.z - k.z)).toBeGreaterThan(SPACE_M * 0.5);
      }
    });
    expect([...seen].sort()).toEqual([HorseState.DOZE, HorseState.GRAZE, HorseState.WALK].sort());
    expect(fastest).toBeCloseTo(WALK_MS, 5);
  });

  it('send one horse to the fence where you stand on foot, which stands there in reach, watching you', () => {
    const herd = herdWith(() => BY_FENCE);
    run(herd, 25);
    const k = herd.curious!;
    expect(k.state).toBe(HorseState.WATCH);
    expect(herd.horses.filter(o => o.state === HorseState.COME || o.state === HorseState.WATCH)).toHaveLength(1);
    expect(herd.petTarget(BY_FENCE)).toBe(k);
    expect(Math.hypot(k.x - BY_FENCE.x, k.z - BY_FENCE.z)).toBeLessThan(PET_M);
    expect(inPaddock(k.x, k.z, AT_FENCE_M - 0.05)).toBe(true); // on its side of the fence, its chest at it
    const facing = Math.atan2(BY_FENCE.x - k.x, -(BY_FENCE.z - k.z));
    expect(Math.abs(Math.atan2(Math.sin(k.h - facing), Math.cos(k.h - facing)))).toBeLessThan(0.05);
  });

  it('come to nobody who rides or is far from the fence', () => {
    let you: Point | null = null;
    const herd = herdWith(() => you);
    run(herd, 30);
    expect(herd.curious).toBeNull();
    you = { x: BY_FENCE.x + 20, z: BY_FENCE.z };
    run(herd, 30);
    expect(herd.curious).toBeNull();
  });

  it('let the one at the fence go back once you leave, and send none for a while after', () => {
    let you: Point | null = BY_FENCE;
    const herd = herdWith(() => you);
    run(herd, 25);
    const k = herd.curious!;
    you = { x: BY_FENCE.x + LEAVE_M + 5, z: BY_FENCE.z };
    run(herd, DT);
    expect(k.state).toBe(HorseState.GRAZE);
    you = BY_FENCE;
    run(herd, COME_AGAIN_S - 1);
    expect(herd.curious).toBeNull();
    run(herd, 2);
    expect(herd.curious).not.toBeNull();
  });

  it('nod for a pet, and stay at the fence', () => {
    const herd = herdWith(() => BY_FENCE);
    run(herd, 25);
    const k = herd.curious!;
    herd.pet(k);
    expect(k.petS).toBeGreaterThan(0);
    run(herd, 30);
    expect(k.state).toBe(HorseState.WATCH);
    expect(k.petS).toBe(0);
  });

  it('pet none from out of reach', () => {
    const herd = herdWith(() => null),
      far = { x: PADDOCK_CORNERS[0] + 30, z: PADDOCK_CORNERS[1] };
    expect(herd.petTarget(far)).toBeNull();
  });
});
