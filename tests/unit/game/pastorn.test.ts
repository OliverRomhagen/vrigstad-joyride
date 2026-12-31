import { describe, expect, it } from 'vitest';
import type { Outcome } from '#game/commands';
import type { TalkStep } from '#game/dialogue/conversation';
import { PASTORN_HOME, PASTORN_LEAVE_M, PASTORN_REACH_M, Pastorn, PastornCommand } from '#game/pastorn';
import { CHURCH, landmarkPoint } from '#world/landmarks';

/** a Pastorn with you standing where `you` is, and what he showed and said */
function setup() {
  const you = { x: PASTORN_HOME.x, z: PASTORN_HOME.z - 2 },
    shown: (TalkStep | null)[] = [],
    said: string[] = [];
  let showing = false,
    onFoot = true;
  const p = new Pastorn({
    you: () => you,
    onFoot: () => onFoot,
    night: () => false,
    stars: () => 0,
    speech: {
      say: (_s, line) => {
        said.push(line.id);
        return null as never; // nothing reads what was said back
      },
      hush: () => {},
    },
    roll: () => 0,
    show: t => {
      shown.push(t);
      showing = t !== null;
    },
    showing: () => showing,
    run: (): Outcome => ({ ok: true, text: '' }),
  });
  return {
    p,
    you,
    shown,
    said,
    close: () => (showing = false),
    drive: () => (onFoot = false),
  };
}

// the church's own frame, as landmarkPoint turns it
function churchUv(x: number, z: number) {
  const c = Math.cos(CHURCH.angle),
    s = Math.sin(CHURCH.angle),
    dx = x - CHURCH.x,
    dz = z - CHURCH.z;
  return { u: dx * c + dz * s, v: -dx * s + dz * c };
}

describe('Pastorn', () => {
  it('stands at the tower door to begin with, out from the portal', () => {
    const { u, v } = churchUv(PASTORN_HOME.x, PASTORN_HOME.z);
    expect(u).toBeCloseTo(10.8);
    expect(v).toBeCloseTo(-49.8);
    expect(landmarkPoint(CHURCH, u, v).x).toBeCloseTo(PASTORN_HOME.x);
  });

  it('strolls about the tower’s front for an hour, never into the church nor far off', () => {
    const { p } = setup();
    let moved = 0,
      last = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 3600 * 4; i++) {
      p.update(1 / 4);
      const { u, v } = churchUv(p.pose.x, p.pose.z);
      // the tower and its portal, and the nave
      expect(u > 6.6 - 0.5 && u < 15 + 0.5 && v > -46.5 - 0.5 && v < -37.4).toBe(false);
      expect(u > -0.5 && u < 21.6 && v > -39.7 && v < -5).toBe(false);
      expect(Math.hypot(p.pose.x - PASTORN_HOME.x, p.pose.z - PASTORN_HOME.z)).toBeLessThan(12.5);
      moved += Math.hypot(p.pose.x - last.x, p.pose.z - last.z);
      last = { x: p.pose.x, z: p.pose.z };
    }
    expect(moved).toBeGreaterThan(50); // he does stroll
  });

  it('offers a talk only on foot within reach, and greets you a stranger', () => {
    const { p, you, said, shown } = setup();
    expect(p.interaction.offer()?.run).toBe(PastornCommand.TALK);
    you.x += PASTORN_REACH_M + 1;
    expect(p.interaction.offer()).toBeNull();
    expect(p.start()).toMatchObject({ ok: false });
    you.x -= PASTORN_REACH_M + 1;
    p.start();
    expect(said).toEqual(['pastorn.greet.first']);
    expect(shown.at(-1)?.answers).toHaveLength(3);
    expect(p.node).toBe('greet.first');
    expect(p.interaction.offer()).toBeNull(); // talking already
  });

  it('answers until a line with nothing to answer, which ends it', () => {
    const { p, said, shown } = setup();
    p.start();
    p.answer(3); // "Hej! Trevligt att träffas." → coffee
    expect(p.node).toBe('coffee');
    p.answer(1); // "Bara om dä finns bullar." → buns, which ends it
    expect(said.at(-1)).toBe('pastorn.coffee.buns');
    expect(shown.at(-1)).toBeNull();
    expect(p.node).toBeNull();
    expect(p.answer(1)).toMatchObject({ ok: false });
  });

  it('stops strolling while you talk, and turns to you', () => {
    const { p, you } = setup();
    p.start();
    const at = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 600; i++) p.update(1 / 60);
    expect(p.pose.x).toBe(at.x);
    expect(p.pose.z).toBe(at.z);
    expect(Math.cos(p.pose.h - Math.atan2(you.x - at.x, -(you.z - at.z)))).toBeCloseTo(1);
  });

  it('lets you go once you walk away or get into a car, or close the plate', () => {
    const { p, you, close, drive } = setup();
    p.start();
    expect(p.stillHere()).toBe(true);
    you.z -= PASTORN_LEAVE_M;
    expect(p.stillHere()).toBe(false);
    you.z += PASTORN_LEAVE_M;
    drive();
    expect(p.stillHere()).toBe(false);
    close();
    expect(p.talking).toBe(false);
  });
});
