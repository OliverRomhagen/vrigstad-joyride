import { describe, expect, it } from 'vitest';
import type { Outcome } from '#game/commands';
import { Fact, type TalkStep } from '#game/dialogue/conversation';
import { TalkMemories } from '#game/dialogue/memories';
import { Talks } from '#game/dialogue/talks';
import {
  PASTORN_BODY_R_M,
  PASTORN_HOME,
  PASTORN_LEAVE_M,
  PASTORN_REACH_M,
  Pastorn,
  PastornCommand,
  STROLL_MS,
} from '#game/pastorn';
import { CHURCH, landmarkPoint } from '#world/landmarks';
import { wrap } from '#world/math';

/** localStorage as a map, which outlives the page's objects as the real one does a reload */
function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

/** a Pastorn with you standing where `you` is, and what she showed and said; `saved` is where her memory of you is */
function setup(saved = storage()) {
  const you = { x: PASTORN_HOME.x, z: PASTORN_HOME.z - 2 },
    shown: (TalkStep | null)[] = [],
    said: string[] = [];
  let showing = false,
    onFoot = true,
    riding = false,
    inside = false,
    down = false;
  const talks = new Talks({
    memories: new TalkMemories(() => saved),
    facts: { [Fact.NIGHT]: () => false, [Fact.STARS]: () => 0 },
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
  const p = new Pastorn({
    you: () => you,
    onFoot: () => onFoot,
    riding: () => riding,
    inside: () => inside,
    knockedDown: () => down,
    offFirst: () => 'Get off the horse first.',
    talks,
  });
  return {
    p,
    talks,
    you,
    shown,
    said,
    close: () => (showing = false),
    drive: () => {
      onFoot = false;
      riding = true;
    },
    knockDown: () => {
      onFoot = false;
      down = true;
    },
    goInside: () => {
      onFoot = false;
      inside = true;
    },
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
    const { p, you } = setup();
    you.x += 100; // out of her way
    let moved = 0,
      last = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 3600 * 4; i++) {
      p.update(1 / 4);
      const { u, v } = churchUv(p.pose.x, p.pose.z);
      // the tower and its portal, and the nave
      expect(u > 6.6 - 0.5 && u < 15 + 0.5 && v > -46.5 - 0.5 && v < -37.4).toBe(false);
      expect(u > -0.5 && u < 21.6 && v > -39.7 && v < -5).toBe(false);
      expect(Math.hypot(p.pose.x - PASTORN_HOME.x, p.pose.z - PASTORN_HOME.z)).toBeLessThan(12.5);
      const step = Math.hypot(p.pose.x - last.x, p.pose.z - last.z);
      expect(step).toBeLessThanOrEqual(STROLL_MS / 4 + 1e-6); // never a jump, from one stay to the next included
      moved += step;
      last = { x: p.pose.x, z: p.pose.z };
    }
    expect(moved).toBeGreaterThan(50); // she does stroll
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

  it('remembers after a reload that you have met and what you asked', () => {
    const saved = storage(),
      first = setup(saved);
    first.p.start();
    first.talks.answer(2); // "Har pastorn tappat nåt?" → bible
    first.talks.answer(1); // "Ska ja leta åt pastorn?" sets asked-bible
    const again = setup(saved);
    again.p.start();
    expect(again.p.node).toBe('greet.again');
    again.talks.answer(2);
    expect(again.said.at(-1)).toBe('pastorn.bible.still-lost');
  });

  it('answers until a line with nothing to answer, which ends it', () => {
    const { p, talks, said, shown } = setup();
    p.start();
    talks.answer(3); // "Hej! Trevligt att träffas." → coffee
    expect(p.node).toBe('coffee');
    talks.answer(1); // "Bara om dä finns bullar." → buns, which ends it
    expect(said.at(-1)).toBe('pastorn.coffee.buns');
    expect(shown.at(-1)).toBeNull();
    expect(p.node).toBeNull();
    expect(talks.answer(1)).toMatchObject({ ok: false });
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

  it('says to get off first when you ride, in the car or on a horse', () => {
    const { p, drive } = setup();
    drive();
    expect(p.start()).toMatchObject({ ok: false, text: 'Get off the horse first.' });
  });

  it('says to get up, or that you are inside, not to get out of a car, as E does elsewhere', () => {
    const down = setup();
    down.knockDown();
    expect(down.p.start()).toMatchObject({ ok: false, text: 'Get up first.', code: 'knocked-down' });
    const indoors = setup();
    indoors.goInside();
    expect(indoors.p.start()).toMatchObject({ ok: false, text: 'You are inside a house.', code: 'indoors' });
  });

  it('turns to you steadily, never swinging round the far way, and walks on only once she has turned back', () => {
    const { p, you, close } = setup();
    you.x += 100;
    // to mid-walk
    let last = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 60 * 120; i++) {
      p.update(1 / 60);
      if (Math.hypot(p.pose.x - last.x, p.pose.z - last.z) > 0) break;
      last = { x: p.pose.x, z: p.pose.z };
    }
    // you come up right behind her
    you.x = p.pose.x - Math.sin(p.pose.h) * 1.5;
    you.z = p.pose.z + Math.cos(p.pose.h) * 1.5;
    p.start();
    const held = { x: p.pose.x, z: p.pose.z };
    let h = p.pose.h;
    for (let i = 0; i < 120; i++) {
      if (i === 30) you.x += 0.4; // and step across her back as she turns
      p.update(1 / 60);
      expect(Math.abs(wrap(p.pose.h - h))).toBeLessThanOrEqual(3 / 60 + 1e-9);
      h = p.pose.h;
    }
    close();
    for (let i = 0; i < 30; i++) {
      p.update(1 / 60);
      expect(Math.abs(wrap(p.pose.h - h))).toBeLessThanOrEqual(3 / 60 + 1e-9);
      h = p.pose.h;
    }
    expect(p.pose.x).toBe(held.x); // still turning back: not walking yet
    for (let i = 0; i < 120; i++) p.update(1 / 60);
    expect(Math.hypot(p.pose.x - held.x, p.pose.z - held.z)).toBeGreaterThan(0); // turned back, and on her way
  });

  it('is in your way as a wall is, and waits for you to step out of her way', () => {
    const { p, you } = setup();
    const o = { x: p.pose.x + 0.1, z: p.pose.z };
    expect(p.collide(o, 0.3)).toBe(true);
    expect(Math.hypot(o.x - p.pose.x, o.z - p.pose.z)).toBeCloseTo(0.3 + PASTORN_BODY_R_M);
    // stand just ahead of where her walk takes her: she stops
    you.x += 100;
    let last = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 60 * 120; i++) {
      p.update(1 / 60);
      if (Math.hypot(p.pose.x - last.x, p.pose.z - last.z) > 0) break;
      last = { x: p.pose.x, z: p.pose.z };
    }
    you.x = p.pose.x + Math.sin(p.pose.h) * 0.8;
    you.z = p.pose.z - Math.cos(p.pose.h) * 0.8;
    const at = { x: p.pose.x, z: p.pose.z };
    for (let i = 0; i < 60; i++) p.update(1 / 60);
    expect(Math.hypot(p.pose.x - at.x, p.pose.z - at.z)).toBeLessThan(0.05);
  });
});
