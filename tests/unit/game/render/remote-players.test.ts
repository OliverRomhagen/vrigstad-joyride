import { describe, expect, it } from 'vitest';
import type { Snapshot } from '#game/net/snapshots';
import type { Person } from '#game/render/models';
import { TREAD_FEET_M } from '#game/render/player-pose';
import { RemotePlayers } from '#game/render/remote-players';

// A friend's page works out whether you swim from where you are (#92): the world is the same on every machine, so no
// snapshot says it. A lake whose surface is at 0 north of z = 0, 1.2 m deep from z = -12; a person without arms, as
// the other players are without the rc lab.
const depthAt = (z: number) => Math.min(1.2, Math.max(0, -z * 0.1));
function friend() {
  const drawnY: number[] = [],
    person = {
      visible: true,
      legs: [{ rotation: { x: 0 } }, { rotation: { x: 0 } }],
      blob: { position: { y: 0 } },
      position: { set: (_x: number, y: number) => drawnY.push(y) },
      rotation: { y: 0, set() {} },
    } as unknown as Person,
    remotes = new RemotePlayers({
      scene: { add() {}, remove() {} },
      groundAt: (_x, z) => -depthAt(z),
      waterLevelAt: (_x, z) => (depthAt(z) > 0 ? 0 : -Infinity),
      makePerson: () => person,
      calm: { matches: false },
    });
  const at = (z: number, t: number): Snapshot => ({
    t,
    x: 0,
    z,
    h: 0,
    vh: 0,
    v: 0,
    y: 0,
    phase: 0,
    hidden: false,
    car: null,
    on: null,
  });
  return { remotes, drawnY, at };
}

describe('RemotePlayers', () => {
  it('draws a friend in deep water treading at the surface, eased there, and one wading on the bed', () => {
    const { remotes, drawnY, at } = friend();
    remotes.show('a', at(-5, 0)); // 0.5 m deep: wading
    expect(drawnY.at(-1)).toBeCloseTo(-0.5);
    for (let t = 0; t <= 1000; t += 1000 / 60) remotes.show('a', at(-15, t));
    expect(drawnY.at(-1)).toBeCloseTo(-TREAD_FEET_M, 2);
    let jump = 0;
    for (let i = 2; i < drawnY.length; i++) jump = Math.max(jump, Math.abs(drawnY[i] - drawnY[i - 1]));
    expect(jump).toBeLessThan(0.1); // from the bed at -1.2 down to the tread, not in one frame
  });
});
