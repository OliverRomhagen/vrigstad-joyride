import { describe, expect, it } from 'vitest';
import type { SenseDebugView } from '#game/render/sense-debug-view';
import { SenseDebug, type SenseDebugDeps } from '#game/sense-debug';
import { SeenCell } from '#game/sim/sense-debug';
import { type ClearLine, Noises, SightPose, type SightTarget } from '#game/sim/senses';

// a 1.2 m hedge at z = -28, between the police car at the origin and you at z = -30
const hedge: ClearLine = (_ax, ay, az, _bx, by, bz) =>
  (az + 28) * (bz + 28) > 0 || ay + ((by - ay) * (-28 - az)) / (bz - az) > 1.2;

/** The view with a police car picked, facing you over the hedge; `seenCells` are the ones last drawn filled. */
function lookingAtYou(policeLiftM: number) {
  let seenCells = 0;
  const view = new Proxy({} as SenseDebugView, {
    get: (_view, name) =>
      name === 'cells'
        ? (...args: unknown[]) => {
            seenCells = (args[7] as Uint8Array).filter(c => c !== SeenCell.HIDDEN).length;
          }
        : () => {},
    set: () => true,
  });
  const car = { x: 0, z: 0, h: 0 };
  const deps = {
    view: () => view,
    groundAt: () => 0,
    clearLineFrom: () => hedge,
    noises: new Noises(),
    muffle: () => 0,
    people: [],
    cats: [],
    wanted: { police: [car], eyesFor: () => undefined },
    patrols: [],
    you: (out: SightTarget) => Object.assign(out, { x: 0, z: -30, baseY: 0, pose: SightPose.STANDING }),
    policeLiftM,
    lightAt: () => 1,
    dark: 0,
    facing: 0,
  } satisfies Record<keyof Omit<SenseDebugDeps, 'deeds'>, unknown> as unknown as SenseDebugDeps;
  const debug = new SenseDebug(deps);
  debug.pick();
  debug.update(0);
  return { why: debug.why(), seenCells };
}

describe('SenseDebug', () => {
  it("shows a police car's sight of you as low as you're crouched", () => {
    const standing = lookingAtYou(0),
      crouched = lookingAtYou(-0.6);
    expect(standing.why).toContain('your head');
    expect(crouched.why).toContain('sees nothing of you');
    expect(crouched.seenCells).toBeLessThan(standing.seenCells);
  });
});
