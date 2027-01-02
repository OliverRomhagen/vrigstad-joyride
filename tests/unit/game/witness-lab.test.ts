import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import type { Npc } from '#game/pedestrians';
import type { PoliceCar } from '#game/police';
import { Breakables } from '#game/sim/breakables';
import { Glass, panesOf } from '#game/sim/glass-panes';
import { type ClearLine, SightPose, type SightTarget } from '#game/sim/senses';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import {
  ATTENTIVENESS_MIN_SHARE,
  DeedKind,
  dropWitness,
  newWitness,
  WitnessMode,
  witnessing,
} from '#game/sim/witness-modes';
import { DECLINED_S, DEED_SAME_S, DEED_SPECS, REJUDGE_M, SAW_S, VICTIM_CALL_S } from '#game/sim/witnesses';
import { WitnessLab, type WitnessLabDeps } from '#game/witness-lab';
import { scaledSolids } from '#world/furniture/definitions';

const DT = 1 / 60;
/** a grenade's fuse (s): it goes off this long after it is thrown */
const FUSE_S = WEAPONS.find(w => w.id === WeaponId.GRANAT)!.fuseS;
/** one of the lines someone shouts at a blast */
const BLAST_SHOUT = /smäll|granater|åskan|small/;
/**
 * someone standing at (x, z), looking along `h` (rad, 0 north, −z), as observant as anyone (`attentive` 1 sees 35 m
 * by day, so 20 m off is seen at once)
 */
const person = (x: number, z: number, h: number, attentive = 1): Npc =>
  ({ x, z, h, scale: 1, mad: 0, witness: newWitness(attentive) }) as Npc;
const policeCar = (x: number, z: number, h: number): PoliceCar =>
  ({ x, z, h, vh: h, v: 0, rev: 0, stuck: 0, revSteer: 0, dmg: 0 }) as PoliceCar;

/** A witness lab over a flat, lit, open world, with you at `you` and the stars it gives in `stars`. */
function world(npcs: Npc[], police: PoliceCar[] = [], line: ClearLine = () => true, light = 1, dark = 0) {
  const you = { x: 0, z: 0 },
    stars: { msg: string; x: number; z: number }[] = [],
    shouts: string[] = [],
    callers: Npc[] = [];
  let rays = 0;
  const deps: WitnessLabDeps = {
    crowd: { npcs },
    police,
    groundAt: () => 0,
    lightAt: () => light,
    dark,
    clearLineFrom: () => (ax, ay, az, bx, by, bz) => {
      rays++;
      return line(ax, ay, az, bx, by, bz);
    },
    houses: () => 0,
    you: (out: SightTarget) => {
      out.x = you.x;
      out.z = you.z;
      out.baseY = 0;
      out.pose = SightPose.STANDING;
      return out;
    },
    star: (msg, at) => stars.push({ msg, x: at.x, z: at.z }),
    shout: line => shouts.push(line),
    calling: n => callers.push(n),
  };
  const lab = new WitnessLab(deps);
  const run = (s: number) => {
    for (let t = 0; t < s; t += DT) lab.step(DT);
  };
  return { lab, you, stars, shouts, callers, run, rays: () => rays };
}

describe('the witnesses lab', () => {
  it('a theft seen from across the street: a shout, then after the call a star at where it was, not where you went', () => {
    const w = world([person(0, -20, Math.PI)]); // 20 m north of you, looking south at you
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    expect(w.shouts).toHaveLength(1);
    w.you.x = 100; // you drive off; outrunning them doesn't stop the call
    w.run(SAW_S + DEED_SPECS[DeedKind.CAR_TAKEN].callS * 0.6);
    expect(w.stars).toHaveLength(0);
    w.run(DEED_SPECS[DeedKind.CAR_TAKEN].callS);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('take the car'), x: 0, z: 0 }]);
    expect(w.lab.state.called).toBe(1);
    expect(w.callers).toHaveLength(1); // told once, as the call began
  });

  it('smashed glass seen by a crowd: some call, the rest let it be, and the same smashing again asks them no more', () => {
    // twelve people in a ring 10 m round you, each facing you
    const npcs = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI;
        return person(10 * Math.sin(a), -10 * Math.cos(a), a + Math.PI);
      }),
      w = world(npcs);
    expect(w.lab.deed(DeedKind.VANDALISM)).toBe(true);
    w.run(SAW_S + 0.1);
    const declined = npcs.filter(n => n.witness!.declinedKind === DeedKind.VANDALISM);
    expect(w.callers.length).toBeGreaterThan(0);
    expect(declined.length).toBeGreaterThan(0);
    for (const n of declined) expect(witnessing(n.witness)).toBe(false); // back to what they did
    w.run(1);
    w.lab.deed(DeedKind.VANDALISM); // another pane
    for (const n of declined) expect(n.witness!.mode).toBe(WitnessMode.NONE); // they let it be
    w.run(DECLINED_S);
    w.lab.deed(DeedKind.VANDALISM); // long after: it's news to them again
    expect(declined.some(n => witnessing(n.witness))).toBe(true);
  });

  it('glass a throw broke far off is a deed there: someone by the shelter sees it, not someone by you', () => {
    const byYou = person(0, -5, Math.PI), // 5 m north of you, looking at you, back to the shelter
      byShelter = person(40, -5, Math.PI), // 5 m north of the shelter, 40 m east, looking at it
      w = world([byYou, byShelter]);
    expect(w.lab.deedAt(DeedKind.VANDALISM, 40, 0)).toBe(true);
    expect(witnessing(byShelter.witness)).toBe(true);
    expect(witnessing(byYou.witness)).toBe(false);
  });

  it('glass a throw broke is seen from the side it came from, though the pane sits inside its wall', () => {
    // a shelter at the origin, its open front south (+z); the line of sight stops on its solids, as on its colliders
    const shelter = { id: 'osm:node/1', kind: 'bus-shelter', x: 0, z: 0, rotationY: 0, scale: 1 } as const,
      panes = panesOf([shelter], () => 0),
      solids = scaledSolids('bus-shelter', 1)!,
      throughSolid: ClearLine = (ax, ay, az, bx, by, bz) =>
        !solids.some(b => {
          // the segment against the box, slab by slab
          let t0 = 0,
            t1 = 1;
          for (const [a, d, lo, hi] of [
            [ax, bx - ax, b.x - b.hx, b.x + b.hx],
            [ay, by - ay, b.y - b.hy, b.y + b.hy],
            [az, bz - az, b.z - b.hz, b.z + b.hz],
          ]) {
            if (Math.abs(d) < 1e-9) {
              if (a < lo || a > hi) return false;
              continue;
            }
            const u = (lo - a) / d,
              v = (hi - a) / d;
            t0 = Math.max(t0, Math.min(u, v));
            t1 = Math.min(t1, Math.max(u, v));
            if (t0 > t1) return false;
          }
          return true;
        }),
      behind = person(0, -6, Math.PI), // 6 m behind the shelter, looking at its back
      w = world([behind], [], throughSolid);
    w.you.z = -25; // the thrower, far behind, out of sight
    const glass = new Glass(
      {
        breakables: new Breakables(),
        nowS: () => w.lab.deeds.timeS,
        groundAt: () => 0,
        knockedPose: () => false,
        broke() {},
        mended() {},
        sounded() {},
        vandalised: at => (at ? w.lab.deedAt(DeedKind.VANDALISM, at.x, at.z) : w.lab.deed(DeedKind.VANDALISM)),
        cars: () => [],
      },
      panes,
    );
    // the middle of the back is hidden by its own wall: seen there, nobody would ever see glass break
    expect(throughSolid(0, 1.6, -6, panes[1].x, 1.6, panes[1].z)).toBe(false);
    expect(glass.shot(0, panes[1].y, -3, 0, panes[1].y, 3, false)).toBe('osm:node/1'); // a throw from behind
    expect(behind.witness!.mode).toBe(WitnessMode.SAW);
  });

  it('a car through a shelter’s glass over several steps is one deed, and one star', () => {
    const npcs = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI;
        return person(10 * Math.sin(a), -10 * Math.cos(a), a + Math.PI);
      }),
      w = world(npcs),
      shelter = { id: 'osm:node/1', kind: 'bus-shelter', x: 0, z: 0, rotationY: 0, scale: 1 } as const,
      panes = panesOf([shelter], () => 0),
      fresh: boolean[] = [],
      glass = new Glass(
        {
          breakables: new Breakables(),
          nowS: () => w.lab.deeds.timeS,
          groundAt: () => 0,
          knockedPose: () => false,
          broke() {},
          mended() {},
          sounded() {},
          vandalised: () => {
            const before = w.lab.state.deeds;
            w.lab.deed(DeedKind.VANDALISM);
            fresh.push(w.lab.state.deeds > before);
          },
          cars: () => [],
        },
        panes,
      ),
      // heading east along the shelter's back, its side scraping the glass: a panel or an end a step or so apart
      car = {
        x: -6,
        z: panes[1].z - 1,
        h: Math.PI / 2,
        vh: Math.PI / 2,
        v: 12,
        air: 0,
        T: { lengthM: 4.5, widthM: 1.8 },
      };
    for (let i = 0; i < 60; i++) {
      w.you.x = car.x;
      w.you.z = car.z;
      glass.drive(car, DT);
      w.run(DT);
      car.x += car.v * DT;
    }
    expect(fresh.length).toBeGreaterThan(1); // the glass broke on more than one step
    expect(fresh.filter(f => f)).toHaveLength(1); // the first raised the deed; the rest were it going on
    w.run(SAW_S + DEED_SPECS[DeedKind.VANDALISM].callS * 1.5);
    expect(w.stars).toHaveLength(1);
  });

  it('someone on the phone who saw smashed glass too calls about it after, or lets it be, as anyone who saw it', () => {
    const npcs = Array.from({ length: 12 }, (_, i) => person(i - 6, -20, Math.PI)),
      w = world(npcs, [], () => false),
      at = { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING },
      first = w.lab.deeds.raise(DeedKind.CAR_TAKEN, at).deed,
      second = w.lab.deeds.raise(DeedKind.VANDALISM, { ...at, x: -50 }).deed;
    for (const n of npcs)
      n.witness = {
        ...newWitness(),
        mode: WitnessMode.CALLING,
        s: 0.5,
        callS: 1,
        deedId: first.id,
        nextDeedId: second.id,
      };
    w.run(0.6);
    const calling = npcs.filter(n => n.witness!.mode === WitnessMode.CALLING),
      declined = npcs.filter(n => n.witness!.declinedKind === DeedKind.VANDALISM);
    expect(calling.length).toBeGreaterThan(0);
    expect(declined.length).toBeGreaterThan(0);
    expect(calling.length + declined.length).toBe(npcs.length);
  });

  it('someone who let smashed glass be a moment ago gets no second roll for more of it seen during a call', () => {
    const npcs = Array.from({ length: 12 }, (_, i) => person(i - 6, -20, Math.PI)),
      w = world(npcs, [], () => false),
      at = { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING },
      first = w.lab.deeds.raise(DeedKind.CAR_TAKEN, at).deed,
      second = w.lab.deeds.raise(DeedKind.VANDALISM, { ...at, x: -50 }).deed;
    for (const n of npcs)
      n.witness = {
        ...newWitness(),
        mode: WitnessMode.CALLING,
        s: 0.5,
        callS: 1,
        deedId: first.id,
        nextDeedId: second.id,
        declinedKind: DeedKind.VANDALISM,
        declinedUntilS: w.lab.deeds.timeS + DECLINED_S,
      };
    w.run(0.6);
    expect(npcs.filter(n => n.witness!.mode === WitnessMode.CALLING)).toHaveLength(0);
    expect(w.stars.map(s => s.msg)).toEqual([expect.stringContaining('take the car')]);
  });

  it('a call about a theft gets through though you fire eight quiet shots nobody sees on your way off', () => {
    const w = world([person(0, -20, Math.PI)]);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(SAW_S + 0.5);
    w.you.z = 200; // far off, out of their sight; one burst, 10 m on each shot
    for (let i = 0; i < 8; i++) {
      w.you.x = i * 10;
      expect(w.lab.deed(DeedKind.SHOT, false)).toBe(false);
    }
    w.run(DEED_SPECS[DeedKind.CAR_TAKEN].callS * 1.5);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('take the car'), x: 0, z: 0 }]);
  });

  it('a theft behind their back, past what they sense all round, is noticed by nobody', () => {
    const w = world([person(0, -20, 0)]); // looking north, away from you
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(false);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('reaching a caller within 3 m drops the call', () => {
    const n = person(0, -20, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(SAW_S + 0.5);
    expect(n.witness?.mode).toBe(WitnessMode.CALLING);
    w.you.z = -18;
    w.run(DT * 2);
    expect(n.witness?.mode).toBe(WitnessMode.NONE);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('someone already on the phone about a shot who sees you take a car has noticed it', () => {
    const n = person(0, -20, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.SHOT);
    w.run(SAW_S + 0.3);
    expect(n.witness?.mode).not.toBe(WitnessMode.SAW); // calling, or running
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    expect(w.lab.state.lastSaw).toBe(1);
    expect(n.witness?.deedId).toBe(1); // still about the shot
  });

  it('a theft seen at the edge of their sight counts only once they have watched you a while', () => {
    const hidden = false;
    const n = person(0, -32, Math.PI), // 32 m north, looking south: near the 35 m they see by day
      w = world([n], [], () => !hidden);
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(true); // noticed, so not "Nobody noticed."
    expect(n.witness?.mode).toBe(WitnessMode.NOTICING);
    expect(w.lab.state.lastNoticing).toBe(1);
    expect(w.shouts).toHaveLength(0); // no shout yet: they haven't seen it
    const needS = n.witness!.needS;
    expect(needS).toBeGreaterThan(0.5);
    w.run(needS + 0.2);
    expect(n.witness?.mode).toBe(WitnessMode.SAW);
    expect(w.shouts).toHaveLength(1);
  });

  it('a glimpse at the edge shorter than the dwell is no sighting: they lose you and let it go', () => {
    let hidden = false;
    const n = person(0, -32, Math.PI),
      w = world([n], [], () => !hidden);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(0.3); // two looks, well short of the dwell
    hidden = true; // into the car, round a corner
    w.run(5);
    expect(n.witness?.mode).toBe(WitnessMode.NONE);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('up close it is instant, however unobservant', () => {
    const n = person(0, -6, Math.PI, ATTENTIVENESS_MIN_SHARE),
      w = world([n]);
    w.lab.deed(DeedKind.CAR_TAKEN);
    expect(n.witness?.mode).toBe(WitnessMode.SAW);
  });

  it('someone less observant sees less far than someone sharp at the same spot', () => {
    const sharp = world([person(0, -30, Math.PI, 1)]),
      dull = world([person(0, -30, Math.PI, ATTENTIVENESS_MIN_SHARE)]); // sees 24.5 m by day
    expect(sharp.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    expect(dull.lab.deed(DeedKind.CAR_TAKEN)).toBe(false);
  });

  // someone 20 m north of you, looking south at you, already on the phone about a shot elsewhere: 1 s left of the call
  const busyCaller = () => {
    const n = person(0, -20, Math.PI),
      w = world([n]),
      shot = w.lab.deeds.raise(DeedKind.SHOT, { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING }).deed;
    n.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 1, callS: 3, deedId: shot.id };
    return { n, w };
  };

  it('someone on the phone who sees a second deed calls about it once their first call ends', () => {
    const { n, w } = busyCaller();
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    w.run(1.1);
    expect(w.stars.map(s => s.msg)).toEqual([expect.stringContaining('shoot')]); // the first call got through
    expect(n.witness?.mode).toBe(WitnessMode.CALLING); // and the second began
    expect(w.callers).toEqual([n]); // a screen reader told of the second call (the test began them on the first)
    w.run(DEED_SPECS[DeedKind.CAR_TAKEN].callS * 1.4);
    expect(w.stars).toHaveLength(2);
    expect(w.stars[1]).toEqual({ msg: expect.stringContaining('take the car'), x: 0, z: 0 });
  });

  it('someone on the phone who sees a second deed calls about it, though someone nearer only heard it', () => {
    const caller = person(0, -20, Math.PI),
      hearer = person(0, 8, Math.PI), // nearer, behind a wall
      w = world([hearer, caller], [], (_ax, _ay, az, _bx, _by, bz) => az < 1 && bz < 1),
      first = w.lab.deeds.raise(DeedKind.SHOT, { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING }).deed;
    caller.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 1, callS: 3, deedId: first.id };
    w.lab.deed(DeedKind.KNOCK_DOWN);
    expect(hearer.witness?.mode).toBe(WitnessMode.ALARMED);
    w.run(1.1 + DEED_SPECS[DeedKind.KNOCK_DOWN].callS * 1.4);
    expect(w.stars).toHaveLength(2);
  });

  it('reaching someone on the phone stops their call and the second one they would have made', () => {
    const { n, w } = busyCaller();
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(DT * 2); // you were far from them, so coming within 3 m is reaching them
    w.you.z = -18;
    w.run(DT * 2);
    expect(n.witness?.mode).toBe(WitnessMode.NONE);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('someone running from a shot makes no call about a second deed they see', () => {
    const { n, w } = busyCaller();
    n.witness = { ...n.witness!, mode: WitnessMode.SCARED, s: 1 };
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('callers about a shot, nearer and facing you, leave the rays for a free passer-by, who sees the theft', () => {
    const callers = Array.from({ length: 8 }, (_, i) => {
        const n = person(i - 4, -6, Math.PI);
        n.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 5, deedId: 99 };
        return n;
      }),
      free = person(0, 15, 0), // south of you, looking north at you
      w = world([...callers, free], [], (_ax, _ay, az) => az > 0); // the callers' view is blocked: each casts all its rays
    expect(w.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    expect(free.witness?.mode).toBe(WitnessMode.SAW);
  });

  it('three who saw one deed give one star', () => {
    const w = world([person(0, -20, Math.PI), person(5, -20, Math.PI), person(-5, -20, Math.PI)]);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(15);
    expect(w.stars).toHaveLength(1);
  });

  it('a police car that sees it calls at once, and nobody else is asked', () => {
    const w = world([person(0, -20, Math.PI)], [policeCar(0, 30, 0)]); // 30 m south of you, facing north at you
    expect(w.lab.deed(DeedKind.SHOT)).toBe(true);
    expect(w.stars).toHaveLength(1);
    expect(w.lab.state.lastPolice).toBe(true);
    w.run(10);
    expect(w.stars).toHaveLength(1);
  });

  it('a police car sees a deed done in its headlights at night, and not in the same dark by day', () => {
    const night = world([], [policeCar(0, 20, 0)], () => true, 0, 1); // 20 m south of you, facing north at you, unlit
    expect(night.lab.deed(DeedKind.CAR_TAKEN)).toBe(true);
    expect(night.stars).toHaveLength(1);
    const day = world([], [policeCar(0, 20, 0)], () => true, 0, 0); // as dark a spot, but by day: no beam
    expect(day.lab.deed(DeedKind.CAR_TAKEN)).toBe(false);
  });

  it('a shot heard behind a wall alarms; seeing you as they look round, they saw it after all', () => {
    let hidden = true;
    const n = person(0, -20, 0), // looking away: they can't see you, but hear the shot
      w = world([n], [], () => !hidden);
    w.lab.deed(DeedKind.SHOT);
    expect(n.witness?.mode).toBe(WitnessMode.ALARMED);
    hidden = false;
    w.run(0.5);
    expect(n.witness?.mode).toBe(WitnessMode.SAW);
  });

  it.each([0.3, 2.3])('a knock-down in view %f s after one they only heard, or missed, is seen', gapS => {
    let inView = false;
    const n = person(0, -20, Math.PI),
      w = world([n], [], () => inView);
    w.lab.deed(DeedKind.KNOCK_DOWN);
    w.run(gapS); // 0.3 s: still looking, within REJUDGE_S; 2.3 s: gave up looking (ALARMED_S), still the same deed
    inView = true;
    w.lab.deed(DeedKind.KNOCK_DOWN);
    expect(w.lab.state.deeds).toBe(1);
    expect(n.witness?.mode).toBe(WitnessMode.SAW);
  });

  it('a quiet shot (a suppressed gun) seen from across the street is a crime: a shout, then a star', () => {
    const w = world([person(0, -20, Math.PI)]); // 20 m north of you, looking south at you
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(true);
    expect(w.lab.state.lastSaw).toBe(1);
    expect(w.shouts).toHaveLength(1);
    w.run(15);
    expect(w.stars).toHaveLength(1);
  });

  it('a quiet shot behind their back, close by, is heard: it alarms them', () => {
    const n = person(0, -10, 0), // looking north, away from you
      w = world([n], [], () => false);
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(true);
    expect(w.lab.state.lastHeard).toBe(1);
  });

  it('a quiet shot behind their back, across the street, is noticed by nobody', () => {
    const n = person(0, -20, 0), // looking north, away from you, near enough to hear a loud one
      w = world([n], [], () => false);
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(false);
    expect(witnessing(n.witness)).toBe(false);
    w.run(15);
    expect(w.stars).toHaveLength(0);
  });

  it('a loud shot they only hear still counts: it alarms them', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false);
    expect(w.lab.deed(DeedKind.SHOT)).toBe(true);
    expect(w.lab.state.lastHeard).toBe(1);
    expect(n.witness?.mode).toBe(WitnessMode.ALARMED);
  });

  it('a police car sees a quiet shot done in front of it', () => {
    const w = world([], [policeCar(0, 30, 0)]); // 30 m south of you, facing north at you
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(true);
    expect(w.lab.state.lastPolice).toBe(true);
    expect(w.stars).toHaveLength(1);
  });

  it('a loud shot just after a silent one is asked again at once, so it is heard; still one deed', () => {
    const n = person(0, -20, 0), // looking away: hears a loud shot only
      w = world([n], [], () => false);
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(false);
    w.run(0.1);
    expect(w.lab.deed(DeedKind.SHOT)).toBe(true);
    expect(n.witness?.mode).toBe(WitnessMode.ALARMED);
    expect(w.lab.state.deeds).toBe(1);
  });

  it('a deed in a crowd casts at most 16 rays', () => {
    const npcs = Array.from({ length: 40 }, (_, i) => person(Math.cos(i) * 20, Math.sin(i) * 20, 0));
    const w = world(npcs, [], () => false); // everyone's view blocked: each would cast both its rays
    w.lab.deed(DeedKind.CAR_TAKEN);
    expect(w.rays()).toBeLessThanOrEqual(16);
  });

  it('a caller you reached sees the same burst go on in front of them, and calls again', () => {
    const n = person(0, -8, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.SHOT);
    w.run(SAW_S + 0.1);
    expect(n.witness?.mode).toBe(WitnessMode.CALLING);
    w.you.z = -5.5; // you walk up to them: the call is dropped
    w.run(DT * 2);
    expect(n.witness?.mode).toBe(WitnessMode.NONE);
    w.run(0.5); // and fire again in front of them, while the burst is still the same deed
    w.lab.deed(DeedKind.SHOT);
    expect(w.lab.state.deeds).toBe(1);
    expect(n.witness?.mode).toBe(WitnessMode.SAW);
  });

  it('a burst of shots is one deed, asked again only every half second', () => {
    const w = world([person(0, -20, Math.PI)]);
    w.lab.deed(DeedKind.SHOT);
    const rays = w.rays();
    w.run(0.1);
    w.lab.deed(DeedKind.SHOT);
    expect(w.rays()).toBe(rays);
    expect(w.lab.state.deeds).toBe(1);
  });

  it('the console does a deed where you stand and says who sensed it', () => {
    const w = world([person(0, -20, Math.PI), person(0, 30, Math.PI)]); // one sees you, one hears it from behind you
    const commands = new Commands();
    w.lab.registerCommands(commands);
    expect(commands.execute('deed shot').text).toBe('Saw it: 1. Heard it: 1.');
  });
});

describe('the one your shot hits', () => {
  it('reports it though they faced away, quicker than a witness, and five hits of a burst are one star', () => {
    const n = person(0, -20, 0), // looking north, away from you
      w = world([n], [], () => false); // and nobody sees anything
    for (let i = 0; i < 5; i++) {
      w.lab.victim(n);
      w.run(0.1);
    }
    expect(w.shouts).toHaveLength(1);
    expect(w.lab.state.deeds).toBe(1);
    w.run(SAW_S + VICTIM_CALL_S * 1.3 - 0.5);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('shoot'), x: 0, z: 0 }]);
  });

  it('one who saw the burst before it hit them is a victim too: no nerve roll, one shout, a quick call', () => {
    const people = Array.from({ length: 8 }, (_, i) => person(i * 1.5 - 5, -6, Math.PI)), // near you, facing you
      w = world(people);
    w.lab.deed(DeedKind.SHOT); // the shot is fired: they see it
    expect(people.every(n => n.witness?.mode === WitnessMode.SAW)).toBe(true);
    for (const n of people) w.lab.victim(n); // and it hits them
    w.run(SAW_S + 0.1);
    expect(people.every(n => n.witness?.mode === WitnessMode.CALLING)).toBe(true);
    expect(w.shouts).toHaveLength(1);
  });

  it('never loses their nerve, where half of those who see a shot run', () => {
    const people = Array.from({ length: 8 }, (_, i) => person(i * 3, -20, 0)),
      w = world(people, [], () => false);
    for (const n of people) w.lab.victim(n);
    w.run(SAW_S + 0.1);
    expect(people.every(n => n.witness?.mode === WitnessMode.CALLING)).toBe(true);
  });

  it('knocked over by it, they call once they are up', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false);
    w.lab.victim(n);
    n.down = true; // the shot's push threw them: the crowd drops what they were doing while they lie there
    dropWitness(n.witness!);
    w.run(3);
    expect(w.stars).toHaveLength(0);
    n.down = false;
    w.run(SAW_S + VICTIM_CALL_S * 1.3 + 0.1);
    expect(w.stars).toHaveLength(1);
  });

  it('stops calling when you reach them, and the shot goes unreported', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false);
    w.lab.victim(n);
    w.run(SAW_S + 0.1);
    w.you.z = -18;
    w.run(DT * 2);
    expect(n.witness?.mode).toBe(WitnessMode.NONE);
    w.run(5);
    expect(w.stars).toHaveLength(0);
  });

  it('on the phone about the burst when it hits them, their call is cut once, and the ring fills on', () => {
    const n = person(0, -20, Math.PI),
      w = world([n], [], () => false),
      { deed } = w.lab.deeds.raise(DeedKind.SHOT, { x: 0, z: 0, baseY: 0, pose: SightPose.STANDING });
    n.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 2.5, callS: 3, deedId: deed.id };
    w.lab.victim(n); // the next shot of the same burst hits them
    w.run(DT); // they see to it in the next step, once the shot has knocked them over or not
    expect(n.witness.s).toBeCloseTo(VICTIM_CALL_S - DT); // the rest of the call is a victim's
    expect(n.witness.callS).toBeCloseTo(2.5); // the half second they had been on the phone still shows
    w.run(DT * 3);
    expect(n.witness.s).toBeCloseTo(VICTIM_CALL_S - DT * 4); // and it isn't cut again on each step
  });

  it("a victim's own call keeps the length it rolled, past VICTIM_CALL_S too", () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false);
    w.lab.victim(n);
    w.run(SAW_S + DT * 2);
    expect(n.witness?.mode).toBe(WitnessMode.CALLING);
    const { callS, s } = n.witness!;
    // the roll is pinned by the witnesses' own seed (WITNESS_SEED): it gave a long one, which this test needs
    expect(callS).toBeGreaterThan(VICTIM_CALL_S + 0.1);
    expect(s).toBeGreaterThan(VICTIM_CALL_S); // a step or two in, it has more than VICTIM_CALL_S left
    w.run(DT * 3);
    expect(n.witness!.callS).toBe(callS);
    expect(n.witness!.s).toBeCloseTo(s - DT * 3, 5); // counted down a step at a time, never cut to VICTIM_CALL_S
  });

  it('on the phone about another deed, then knocked over by the shot, they still report it once up', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false),
      first = w.lab.deeds.raise(DeedKind.CAR_TAKEN, { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING }).deed;
    n.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 1, callS: 6, deedId: first.id };
    w.lab.victim(n);
    n.down = true; // the shot's push threw them: the crowd drops their call, and the next one
    dropWitness(n.witness);
    w.run(3);
    expect(w.stars).toHaveLength(0); // the first call was dropped
    n.down = false;
    w.run(SAW_S + VICTIM_CALL_S * 1.3 + 0.1);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('shoot'), x: 0, z: 0 }]);
  });

  it('on the phone about another deed with a second one to call, they report the shot after both', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false),
      at = { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING },
      first = w.lab.deeds.raise(DeedKind.CAR_TAKEN, at).deed,
      second = w.lab.deeds.raise(DeedKind.KNOCK_DOWN, { ...at, x: -50 }).deed;
    n.witness = {
      ...newWitness(),
      mode: WitnessMode.CALLING,
      s: 0.5,
      callS: 6,
      deedId: first.id,
      nextDeedId: second.id,
    };
    w.lab.victim(n);
    w.run(0.6 + DEED_SPECS[DeedKind.KNOCK_DOWN].callS * 1.4 + 0.1);
    expect(w.stars).toHaveLength(2);
    expect(n.witness.mode).toBe(WitnessMode.CALLING); // now about the shot, as a victim
    expect(n.witness.isVictim).toBe(true);
    // whatever the shot's call rolled, the victim's has at most VICTIM_CALL_S left: no seed in this wait
    expect(n.witness.s).toBeLessThanOrEqual(VICTIM_CALL_S);
    w.run(VICTIM_CALL_S + 0.1);
    expect(w.stars.map(s => s.msg)).toEqual([
      expect.stringContaining('take the car'),
      expect.stringContaining('knock'),
      expect.stringContaining('shoot'),
    ]);
  });

  it('the knock-down a shot gives is no deed of its own: one star, from five who saw it', () => {
    const people = [person(0, -1, Math.PI), ...Array.from({ length: 5 }, (_, i) => person(i * 3 - 6, -10, Math.PI))],
      [victim] = people,
      w = world(people);
    w.lab.deed(DeedKind.SHOT);
    w.lab.victim(victim!);
    victim!.down = true; // the shot floored them (ragdolls.ts): main.ts asks knockedByShot before raising a knock-down
    dropWitness(victim!.witness!);
    expect(w.lab.knockedByShot(victim!)).toBe(true);
    expect(w.lab.state.deeds).toBe(1);
    victim!.down = false;
    w.run(10);
    expect(w.stars.map(s => s.msg)).toEqual([expect.stringContaining('shoot')]);
  });

  it('one your shot knocks out never calls, nor shouts, as they fall or once they come to (knockedOut)', () => {
    const victim = person(0, -20, 0),
      w = world([victim]);
    w.lab.victim(victim);
    victim.down = true; // the shot floored them in the same step (ragdolls.ts), and knocked them out
    dropWitness(victim.witness!);
    w.lab.knockedOut(victim);
    w.run(1);
    victim.down = false; // they come to
    w.run(10);
    expect(w.shouts).toEqual([]);
    expect(w.stars).toEqual([]);
  });

  it('those who saw you knock someone out with a shot still call about it: one star', () => {
    const victim = person(0, -20, 0),
      seers = Array.from({ length: 5 }, (_, i) => person(i * 3 - 6, -10, Math.PI)), // facing you, out of your reach
      w = world([victim, ...seers]);
    w.lab.deed(DeedKind.SHOT); // as your gun fires (main.ts's shotFired)
    w.lab.victim(victim);
    victim.down = true;
    dropWitness(victim.witness!);
    w.lab.knockedOut(victim);
    w.run(10);
    expect(w.stars.map(s => s.msg)).toEqual([expect.stringContaining('shoot')]);
  });

  it('is keyed on the one it hit: someone else knocked down just after is a knock-down, and so is the one hit, later', () => {
    const victim = person(0, -20, 0),
      other = person(5, -20, 0),
      w = world([victim, other]);
    w.lab.victim(victim);
    expect(w.lab.knockedByShot(other)).toBe(false); // your car, a moment later, in the same step
    expect(w.lab.knockedByShot(victim)).toBe(true);
    expect(w.lab.knockedByShot(victim)).toBe(false); // once up, knocked down again by something else
    w.lab.victim(victim); // a shot that doesn't floor them
    w.run(DT);
    expect(w.lab.knockedByShot(victim)).toBe(false); // a later knock-down of them is a deed again
    other.mad = 2; // one already mad at you, shot flat as they come at you: that is a knock-down still
    w.lab.victim(other);
    expect(w.lab.knockedByShot(other)).toBe(false);
  });

  it('a grenade into a crowd gives one star, and the knock-downs of all it floors are no crimes of their own', () => {
    const crowd = Array.from({ length: 4 }, (_, i) => person(i - 1.5, -15, 0)), // its blast, facing away
      bystanders = Array.from({ length: 3 }, (_, i) => person(i * 4 - 4, -6, Math.PI)), // who see it go off
      w = world([...crowd, ...bystanders]);
    w.lab.blast(0, -15, FUSE_S); // it goes off (main.ts's blastWentOff)
    for (const n of crowd) {
      w.lab.victim(n, true); // as pickadoll.ts does: each one the blast reaches, then knocks over
      n.down = true;
      dropWitness(n.witness!);
      expect(w.lab.knockedByShot(n)).toBe(true);
    }
    expect(w.lab.state.deeds).toBe(1);
    w.run(1);
    for (const n of crowd) n.down = false;
    w.run(10);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('grenade go off'), x: 0, z: -15 }]); // its own words, where it went off
    expect(w.shouts).toEqual([expect.stringMatching(BLAST_SHOUT)]);
  });

  it("a gun's shot that hits someone as your grenade goes off elsewhere is the shot's, where you fired it", () => {
    const n = person(0, -3, 0),
      w = world([n]);
    w.lab.blast(12, -15, FUSE_S); // a grenade of yours goes off over there
    w.lab.deed(DeedKind.SHOT); // as your gun fires, in the same step (main.ts's shotFired)
    w.lab.victim(n); // and its shot hits them
    const reported = w.lab.deeds.byId(n.witness!.victimDeedId);
    expect(reported).toMatchObject({ x: 0, z: 0, isBlast: false }); // not the grenade's, where it went off
    expect(w.lab.state.deeds).toBe(2);
  });

  it('a second grenade a moment later, while you keep throwing, is the same crime', () => {
    const n = person(0, -10, Math.PI),
      w = world([n]);
    w.lab.blast(0, -15, FUSE_S);
    w.run(0.9); // thrown as fast as you can (the grenade's coolS): each goes off that long after the last
    w.lab.blast(0, -15, FUSE_S);
    expect(w.lab.state.deeds).toBe(1);
    w.run(DEED_SAME_S + FUSE_S + 0.1); // thrown over DEED_SAME_S after the last went off: a crime of its own
    w.lab.blast(0, -15, FUSE_S);
    expect(w.lab.state.deeds).toBe(2);
  });

  it('a shot, then a grenade thrown at once, is one attack: one crime, though its fuse outlasts DEED_SAME_S', () => {
    expect(FUSE_S).toBeGreaterThan(DEED_SAME_S); // what makes this case
    const n = person(0, -10, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.SHOT);
    w.run(FUSE_S + 0.1); // thrown right after the shot, it goes off a fuse later
    w.lab.blast(0, -15, FUSE_S); // thrown 0.1 s after the shot
    expect(w.lab.state.deeds).toBe(1);
  });

  it('a grenade thrown well after a shot is a crime of its own', () => {
    const n = person(0, -10, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.SHOT);
    w.run(DEED_SAME_S + 0.5 + FUSE_S); // thrown DEED_SAME_S + 0.5 s after the shot
    w.lab.blast(0, -15, FUSE_S);
    expect(w.lab.state.deeds).toBe(2);
  });

  it('is heard where it went off: someone near the bang far from you hears it, someone near you far from it does not', () => {
    const nearBang = person(100, 0, 0), // facing north, away from both
      nearYou = person(0, -10, 0),
      w = world([nearBang, nearYou], [], () => false); // nobody sees anything: only hearing counts
    expect(w.lab.blast(95, 0, FUSE_S)).toBe(true);
    expect(nearBang.witness?.mode).toBe(WitnessMode.ALARMED);
    expect(witnessing(nearYou.witness)).toBe(false);
  });

  it('a grenade amid gunfire is the same crime as the shots, one star, told as the grenade', () => {
    const n = person(0, -10, Math.PI),
      w = world([n]);
    w.lab.deed(DeedKind.SHOT);
    w.run(0.5);
    w.lab.blast(0, -15, FUSE_S);
    expect(w.lab.state.deeds).toBe(1);
    w.run(10);
    expect(w.stars.map(s => s.msg)).toEqual([expect.stringContaining('grenade go off')]);
  });

  it('gunfire well after a grenade is a crime of its own, told as a shot again', () => {
    // enough who see it that one keeps their nerve each time (half of a shot's witnesses run)
    const people = Array.from({ length: 12 }, (_, i) => person(i - 5.5, -10, Math.PI)),
      w = world(people);
    w.lab.blast(0, -15, FUSE_S);
    w.run(10);
    w.lab.deed(DeedKind.SHOT);
    w.run(10);
    expect(w.stars.map(s => s.msg)).toEqual([
      expect.stringContaining('grenade go off'),
      expect.stringContaining('saw you shoot'),
    ]);
  });

  it('a grenade on the range (main.ts gives it no deed): its knock-downs are free too', () => {
    const crowd = [person(0, -15, 0), person(1, -15, 0)],
      w = world(crowd);
    for (const n of crowd) {
      w.lab.shotHit(n); // main.ts on the firing line or in the arena, instead of victim(n)
      expect(w.lab.knockedByShot(n)).toBe(true);
    }
    w.run(10);
    expect(w.lab.state.deeds).toBe(0);
    expect(w.stars).toHaveLength(0);
  });

  it('a shot that floors someone where shooting is free (the range, the arena) is no knock-down either', () => {
    const n = person(0, -20, 0),
      w = world([n]);
    w.lab.shotHit(n); // main.ts: off the firing line it would be victim(n)
    expect(w.lab.knockedByShot(n)).toBe(true);
    expect(w.lab.state.deeds).toBe(0);
    expect(witnessing(n.witness)).toBe(false);
  });

  it('on the phone about another deed when shot, and reached by you, they report neither', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false),
      first = w.lab.deeds.raise(DeedKind.CAR_TAKEN, { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING }).deed;
    n.witness = { ...newWitness(), mode: WitnessMode.CALLING, s: 3, callS: 6, deedId: first.id, doerWasFar: true };
    w.lab.victim(n);
    w.you.z = -18; // you walk up to them
    w.run(DT * 2);
    expect(n.witness.mode).toBe(WitnessMode.NONE);
    expect(n.witness.victimDeedId).toBe(0);
    w.you.z = 0; // and walk off
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('busy with another deed when shot, they may run scared from it, and then turn back to call the shot', () => {
    const n = person(0, -20, 0),
      w = world([n], [], () => false),
      first = w.lab.deeds.raise(DeedKind.SHOT, { x: 50, z: 50, baseY: 0, pose: SightPose.STANDING }).deed;
    n.witness = { ...newWitness(), mode: WitnessMode.SAW, s: 1, deedId: first.id };
    w.lab.victim(n);
    n.witness.mode = WitnessMode.SCARED; // they ran from the first shot (a roll, set here)
    n.witness.s = 2;
    n.witness.nextDeedId = 0;
    w.run(DT);
    expect(n.witness.mode).toBe(WitnessMode.SAW); // being shot, they call: a victim's nerve holds
    expect(n.witness.isVictim).toBe(true);
    w.run(SAW_S + VICTIM_CALL_S * 1.3 + 0.1);
    expect(w.stars).toEqual([{ msg: expect.stringContaining('shoot'), x: 0, z: 0 }]);
  });

  it('a burst fired from a car past someone is asked again as it passes them, not only every half second', () => {
    const n = person(30, -10, Math.PI), // beside the road ahead, facing it
      w = world([n], [], (_ax, _ay, _az, bx) => bx > 20); // a wall hides the road before x = 20
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(false); // quiet shots with nobody close, so only sight counts
    w.run(0.1);
    w.you.x = REJUDGE_M * 5; // 30 m on in a tenth of a second, still one burst
    expect(w.lab.deed(DeedKind.SHOT, false)).toBe(true);
    expect(w.lab.state.deeds).toBe(1);
  });
});

describe('the callers whose rings show', () => {
  it('are the nearest two, nearest first', () => {
    const npcs = [person(0, -30, Math.PI), person(0, -10, Math.PI), person(0, -20, Math.PI)],
      w = world(npcs);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(SAW_S + 0.3);
    const out: Npc[] = [];
    w.lab.nearestCallers(0, 0, 2, out);
    expect(out.map(n => n.z)).toEqual([-10, -20]);
  });

  it('are none once you were put back somewhere safe, and no star comes', () => {
    const w = world([person(0, -20, Math.PI)]);
    w.lab.deed(DeedKind.CAR_TAKEN);
    w.run(SAW_S + 0.3);
    w.lab.forget();
    expect(w.lab.nearestCallers(0, 0, 2, [])).toHaveLength(0);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });
});

describe('who is asked', () => {
  it('not the one knocked down: they are down before the deed is raised', () => {
    const victim = person(0, -1, Math.PI),
      w = world([victim]);
    victim.down = true;
    expect(w.lab.deed(DeedKind.KNOCK_DOWN)).toBe(false);
    expect(witnessing(victim.witness)).toBe(false);
  });

  it('not an arena dummy, though it faces you: it stands to be shot at', () => {
    const dummy = person(0, -5, Math.PI),
      w = world([dummy]);
    dummy.fighter = {} as NonNullable<Npc['fighter']>;
    expect(w.lab.deed(DeedKind.SHOT, true)).toBe(false);
    expect(witnessing(dummy.witness)).toBe(false);
    w.run(10);
    expect(w.stars).toHaveLength(0);
  });

  it('those who heard a shot in a crowd look round without casting more than 16 rays a step', () => {
    const npcs = Array.from({ length: 40 }, (_, i) =>
      person(Math.cos(i) * 30, Math.sin(i) * 30, Math.atan2(Math.cos(i), -Math.sin(i))),
    );
    let rays = 0;
    const w = world(npcs, [], () => {
      rays++;
      return false;
    });
    w.lab.deed(DeedKind.SHOT);
    for (let i = 0; i < 30; i++) {
      rays = 0;
      w.lab.step(DT);
      expect(rays).toBeLessThanOrEqual(16);
    }
  });
});
