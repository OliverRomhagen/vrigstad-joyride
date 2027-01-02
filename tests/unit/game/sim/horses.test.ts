import { describe, expect, it } from 'vitest';
import {
  AT_FENCE_M,
  BUMP_M,
  COME_AGAIN_S,
  COME_BLOCKED_S,
  FENCE_KEEP_M,
  HOME_FAR_M,
  HORSES,
  type Horse,
  HorseHerd,
  HorseState,
  inPaddock,
  LEAVE_M,
  PET_M,
  WALK_MS,
} from '#game/sim/horses';
import { PADDOCK_CORNERS, PADDOCK_GATEWAY_AT } from '#game/sim/paddock';
import { Keeper } from '#game/sim/riding';
import { nearestOnOutline } from '#world/buildings';

const DT = 1 / 60;
type Point = { x: number; z: number };

// outside the paddock's east fence, a step from it, level with the trough (sim/paddock.ts: the fence runs from (-445, 393)
// to (-443, 450) there)
const BY_FENCE: Point = { x: -443.6, z: 410 };

function herdWith(you: () => Point | null) {
  return new HorseHerd({ you, where: () => you() ?? PADDOCK_GATEWAY_AT });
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
        for (const o of horses) if (o !== k) expect(Math.hypot(o.x - k.x, o.z - k.z)).toBeGreaterThan(BUMP_M - 0.05);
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

  it('let the one on its way give up when you get in a car, or when its time runs out', () => {
    let you: Point | null = BY_FENCE;
    const herd = herdWith(() => you);
    run(herd, DT);
    const k = herd.curious!;
    expect(k.state).toBe(HorseState.COME);
    you = null;
    run(herd, DT);
    expect(k.state).toBe(HorseState.GRAZE);

    you = BY_FENCE;
    run(herd, COME_AGAIN_S + 0.5);
    const next = herd.curious!;
    expect(next.state).toBe(HorseState.COME);
    next.t = DT / 2;
    run(herd, DT);
    expect(next.state).toBe(HorseState.GRAZE);
  });

  it('let the one on its way give up soon when another horse stands in its way, and go on grazing', () => {
    const herd = herdWith(() => BY_FENCE);
    run(herd, DT);
    const k = herd.curious!;
    // another horse grazes where it is going, for longer than the test runs
    const o = herd.horses.find(h => h !== k)!;
    o.x = k.tx;
    o.z = k.tz;
    o.state = HorseState.GRAZE;
    o.t = 1000;
    let gaveUpAt = -1,
      s = 0;
    run(herd, 30, () => {
      s += DT;
      if (gaveUpAt < 0 && k.state === HorseState.GRAZE) gaveUpAt = s;
    });
    expect(gaveUpAt).toBeGreaterThan(COME_BLOCKED_S);
    expect(gaveUpAt).toBeLessThan(20); // well before its 45 s run out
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

  it('send one over from the far side too: at the gateway, and by the south-west corner', () => {
    // each spot, and a step nearer the fence from it, where E reaches the horse: the gateway's ring stands 2 m out
    const spots: [Point, Point][] = [
      [
        { x: PADDOCK_GATEWAY_AT.x, z: PADDOCK_GATEWAY_AT.z },
        { x: PADDOCK_GATEWAY_AT.x, z: PADDOCK_GATEWAY_AT.z + 1.2 },
      ],
      [
        { x: PADDOCK_CORNERS[4] - 1, z: PADDOCK_CORNERS[5] + 1 },
        { x: PADDOCK_CORNERS[4] - 0.5, z: PADDOCK_CORNERS[5] + 0.5 },
      ],
    ];
    for (const [spot, nearer] of spots) {
      let you = spot;
      const herd = herdWith(() => you);
      run(herd, 45);
      const k = herd.curious!;
      expect(k.state).toBe(HorseState.WATCH);
      you = nearer;
      expect(herd.petTarget(you)).toBe(k);
    }
  });

  it('send one to a step from you when you stand inside the paddock, though it starts right beside you', () => {
    const start = HORSES[0]!.at,
      you = { x: start.x + 1.2, z: start.z + 1.2 }, // nearer its side than it can turn round to in a walk
      herd = herdWith(() => you);
    run(herd, 20);
    const k = herd.curious!;
    expect(k.state).toBe(HorseState.WATCH);
    expect(herd.petTarget(you)).toBe(k);
  });

  it('keep a horse that leaves the fence on its side of it, and keep apart, while you come and go', () => {
    let you: Point | null = BY_FENCE;
    const herd = herdWith(() => you),
      at = { x: 0, z: 0 };
    for (let round = 0; round < 6; round++) {
      you = round % 2 ? { x: BY_FENCE.x + 40, z: BY_FENCE.z } : BY_FENCE;
      run(herd, 30, horses => {
        for (const k of horses) {
          // the chest, 1.1 m ahead of the middle, never through the fence
          expect(inPaddock(k.x + Math.sin(k.h) * 1.1, k.z - Math.cos(k.h) * 1.1, 0)).toBe(true);
          expect(nearestOnOutline(PADDOCK_CORNERS as number[], k.x, k.z, at)).toBeGreaterThan(AT_FENCE_M - 0.05);
          for (const o of horses) if (o !== k) expect(Math.hypot(o.x - k.x, o.z - k.z)).toBeGreaterThan(BUMP_M - 0.05);
        }
      });
    }
  });

  it('let you pet one that grazes by the fence, which stands for you in place of the one that came', () => {
    const herd = herdWith(() => BY_FENCE);
    run(herd, 25);
    const came = herd.curious!,
      other = herd.horses.find(k => k !== came)!;
    other.x = came.x;
    other.z = came.z + BUMP_M + 0.5;
    herd.pet(other);
    expect(other.state).toBe(HorseState.WATCH);
    expect(came.state).toBe(HorseState.GRAZE);
    expect(herd.curious).toBe(other);
  });

  it('pet none from out of reach', () => {
    const herd = herdWith(() => null),
      far = { x: PADDOCK_CORNERS[0] + 30, z: PADDOCK_CORNERS[1] };
    expect(herd.petTarget(far)).toBeNull();
  });

  it('leave the one you ride be, and let it graze where you get off it', () => {
    const herd = herdWith(() => null),
      k = herd.horses[0]!;
    herd.takeUp(k);
    expect(herd.ridden).toBe(k);
    k.v = 3;
    run(herd, 5);
    expect(k.state).toBe(HorseState.RIDDEN);
    expect(k.v).toBe(3); // nobody but you moves it
    herd.letGo(k);
    expect(herd.ridden).toBeNull();
    expect(k.state).toBe(HorseState.GRAZE);
    expect(k.v).toBe(0);
  });

  it('bring one you left outside the paddock home once you are far from it, and not before', () => {
    let where: Point = { x: -470, z: 360 };
    const herd = new HorseHerd({ you: () => null, where: () => where }),
      k = herd.horses[0]!;
    herd.takeUp(k);
    k.x = -470;
    k.z = 370; // out on the track, north of the gate
    herd.letGo(k);
    run(herd, 30);
    expect(inPaddock(k.x, k.z)).toBe(false); // it grazes there while you are near
    where = { x: k.x, z: k.z - HOME_FAR_M - 1 };
    run(herd, DT);
    expect(inPaddock(k.x, k.z)).toBe(true);
    expect(k.state).toBe(HorseState.GRAZE);
  });

  it('send one home at once, as after Gripen!', () => {
    const herd = herdWith(() => null),
      k = herd.horses[1]!;
    herd.takeUp(k);
    k.x = 0;
    k.z = 0;
    herd.sendHome(k);
    expect(k).toMatchObject({ x: HORSES[1]!.at.x, z: HORSES[1]!.at.z, state: HorseState.GRAZE });
  });
});
