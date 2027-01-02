import { describe, expect, it } from 'vitest';
import { type ClearLine, fillEye, newEye, SENSES, SenseKind, SightPose, type SightTarget } from '#game/sim/senses';
import {
  ATTENTIVENESS_MIN_SHARE,
  attentiveness,
  DEEDS_MAX,
  DeedKind,
  dropWitness,
  NOTICE_GOOD_LIGHT,
  NOTICE_MAX_S,
  NOTICE_START_SHARE,
  newWitness,
  noticeS,
  WitnessMode,
  witnessing,
  witnessSenses,
} from '#game/sim/witness-modes';
import {
  ALARMED_S,
  CALL_DROP_M,
  CALL_SPREAD,
  callsAbout,
  canWitness,
  DEED_MAX_S,
  DEED_SAME_S,
  DEED_SPECS,
  Deeds,
  NOTICE_DRAIN_PER_S,
  NOTICE_GIVE_UP_S,
  NOTICE_LOOK_S,
  NoticeLook,
  noticeLook,
  ringFill,
  SAW_S,
  SCARED_S,
  Sensing,
  senseDeed,
  senseReachM,
  startAlarmed,
  startNoticing,
  startSaw,
  stepWitness,
  WITNESS_LOOK_S,
  WitnessStep,
} from '#game/sim/witnesses';
import { makeRnd } from '#world/random';

const walker = SENSES[SenseKind.PEDESTRIAN]; // sight 35 m by day, half angle 1.2 rad, near 8 m
const open: ClearLine = () => true;
const walled: ClearLine = () => false;
const noHouses = () => 0;
const doerAt = (x: number, z: number): SightTarget => ({ x, z, baseY: 0, pose: SightPose.STANDING });
/** a walker at the origin, on flat ground, looking north (−z) */
const lookingNorth = () => fillEye(newEye(), walker, 0, 0, 0, 0);
const DT = 1 / 60;

/** Steps `w` until its mode changes or `maxS` passes, returning the step that ended it. */
function runUntilChange(
  w: ReturnType<typeof newWitness>,
  deed: Parameters<typeof stepWitness>[3],
  roll: () => number,
  doerDistM = 20,
  maxS = 20,
) {
  const mode = w.mode;
  let r: WitnessStep = WitnessStep.NONE;
  for (let t = 0; t < maxS && w.mode === mode; t += DT) r = stepWitness(w, DT, doerDistM, deed, roll);
  return r;
}

describe('sensing a deed', () => {
  it('sees a deed done in plain view in front, by day', () => {
    expect(senseDeed(lookingNorth(), walker, DeedKind.CAR_TAKEN, doerAt(0, -20), 1, open, noHouses)).toBe(Sensing.SAW);
  });

  it('senses nothing of a theft behind its back, past its all-round 8 m', () => {
    expect(senseDeed(lookingNorth(), walker, DeedKind.CAR_TAKEN, doerAt(0, 20), 1, open, noHouses)).toBe(
      Sensing.NOTHING,
    );
  });

  it('hears a shot behind its back, which it cannot see', () => {
    expect(senseDeed(lookingNorth(), walker, DeedKind.SHOT, doerAt(0, 50), 1, open, noHouses)).toBe(Sensing.HEARD);
  });

  it('hears a quiet shot (a suppressed gun) only within a quarter of a loud one’s reach, yet sees one further off', () => {
    const quiet = (z: number) =>
      senseDeed(lookingNorth(), walker, DeedKind.SHOT, doerAt(0, z), 1, open, noHouses, false);
    expect(quiet(14)).toBe(Sensing.HEARD);
    expect(quiet(16)).toBe(Sensing.NOTHING);
    expect(senseDeed(lookingNorth(), walker, DeedKind.SHOT, doerAt(0, -20), 1, open, noHouses, false)).toBe(
      Sensing.SAW,
    );
  });

  it('hears a shot past one house only within half its reach', () => {
    const oneHouse = () => 1;
    expect(senseDeed(lookingNorth(), walker, DeedKind.SHOT, doerAt(0, 25), 1, walled, oneHouse)).toBe(Sensing.HEARD);
    expect(senseDeed(lookingNorth(), walker, DeedKind.SHOT, doerAt(0, 35), 1, walled, oneHouse)).toBe(Sensing.NOTHING);
  });

  it('a theft behind a wall is neither seen nor heard', () => {
    expect(senseDeed(lookingNorth(), walker, DeedKind.CAR_TAKEN, doerAt(0, -20), 1, walled, noHouses)).toBe(
      Sensing.NOTHING,
    );
  });

  it('a knock-down out of sight is heard as a crash within 40 m', () => {
    expect(senseDeed(lookingNorth(), walker, DeedKind.KNOCK_DOWN, doerAt(0, 39), 1, open, noHouses)).toBe(
      Sensing.HEARD,
    );
    expect(senseDeed(lookingNorth(), walker, DeedKind.KNOCK_DOWN, doerAt(0, 41), 1, open, noHouses)).toBe(
      Sensing.NOTHING,
    );
  });

  it('reaches as far as sight for a theft, and as far as the shot carries for a shot', () => {
    expect(senseReachM(walker, DeedKind.CAR_TAKEN)).toBe(35);
    expect(senseReachM(walker, DeedKind.SHOT)).toBe(60);
    expect(senseReachM(walker, DeedKind.SHOT, false)).toBe(35); // a quiet shot: no further than sight
  });
});

describe('the deeds buffer', () => {
  it('a deed of the same kind near and soon after is the same deed', () => {
    const deeds = new Deeds(),
      first = deeds.raise(DeedKind.SHOT, doerAt(0, 0));
    expect(first.fresh).toBe(true);
    const id = first.deed.id;
    deeds.step(0.5);
    const again = deeds.raise(DeedKind.SHOT, doerAt(3, 0));
    expect(again.fresh).toBe(false);
    expect(again.deed.id).toBe(id);
    expect(again.deed.x).toBe(3);
  });

  it('a deed of another kind, too far or too late is a new one', () => {
    const deeds = new Deeds(),
      id = deeds.raise(DeedKind.SHOT, doerAt(0, 0)).deed.id;
    expect(deeds.raise(DeedKind.KNOCK_DOWN, doerAt(0, 0)).deed.id).not.toBe(id);
    const theft = deeds.raise(DeedKind.CAR_TAKEN, doerAt(0, 0)).deed.id;
    expect(deeds.raise(DeedKind.CAR_TAKEN, doerAt(20, 0)).deed.id).not.toBe(theft);
    deeds.step(DEED_SAME_S + 0.1);
    expect(deeds.raise(DeedKind.SHOT, doerAt(0, 0)).fresh).toBe(true);
  });

  it('a burst you keep firing is one shot deed wherever you drive it, up to DEED_MAX_S; then a new one', () => {
    const deeds = new Deeds(),
      id = deeds.raise(DeedKind.SHOT, doerAt(0, 0)).deed.id;
    for (let t = 1; t <= DEED_MAX_S; t++) {
      deeds.step(1); // a shot a second, from a car 30 m on each time
      expect(deeds.raise(DeedKind.SHOT, doerAt(t * 30, 0)).deed.id).toBe(id);
    }
    deeds.step(1);
    expect(deeds.raise(DeedKind.SHOT, doerAt(270, 0)).fresh).toBe(true);
  });

  it('a grenade’s windows count from its throw, not its bang, whichever comes first, it or the shot', () => {
    const fuseS = 2.2;
    // you throw, and fire DEED_SAME_S + 0.5 s after the throw, once it has gone off: two deeds
    let deeds = new Deeds();
    deeds.step(fuseS);
    const blast = deeds.raise(DeedKind.SHOT, doerAt(0, 0), fuseS).deed.id;
    deeds.step(DEED_SAME_S + 0.5 - fuseS);
    expect(deeds.raise(DeedKind.SHOT, doerAt(0, 0)).deed.id).not.toBe(blast);
    // you fire, and throw DEED_SAME_S + 0.1 s later: two deeds too, as in the other order
    deeds = new Deeds();
    const shot = deeds.raise(DeedKind.SHOT, doerAt(0, 0)).deed.id;
    deeds.step(DEED_SAME_S + 0.1 + fuseS);
    expect(deeds.raise(DeedKind.SHOT, doerAt(0, 0), fuseS).deed.id).not.toBe(shot);
  });

  it('a grenade thrown before a burst began starts the burst’s DEED_MAX_S at the throw', () => {
    const deeds = new Deeds(),
      shot = deeds.raise(DeedKind.SHOT, doerAt(0, 0)).deed;
    deeds.step(1);
    deeds.raise(DeedKind.SHOT, doerAt(0, 0), 1.5); // thrown half a second before the shot, gone off now
    expect(shot.firstAtS).toBeCloseTo(-0.5);
    expect(shot.atS).toBeCloseTo(0); // not newer than the shot that came after the throw
  });

  it('knock-downs are one crash for its crashS wherever they are, a car through a group; then a new one', () => {
    const deeds = new Deeds(),
      crashS = DEED_SPECS[DeedKind.KNOCK_DOWN].crashS!,
      id = deeds.raise(DeedKind.KNOCK_DOWN, doerAt(0, 0)).deed.id;
    deeds.step(1);
    expect(deeds.raise(DeedKind.KNOCK_DOWN, doerAt(14, 0)).deed.id).toBe(id); // 14 m on, a second later
    deeds.step(1.5);
    expect(deeds.raise(DeedKind.KNOCK_DOWN, doerAt(14, 0)).deed.id).toBe(id);
    deeds.step(crashS - 2.5 + 0.1); // a hit every 1.5 s at one spot doesn't keep it going for good
    expect(deeds.raise(DeedKind.KNOCK_DOWN, doerAt(14, 0)).fresh).toBe(true);
  });

  it('keeps a deed someone still needs, and forgets the oldest nobody does', () => {
    let neededId = 0;
    const deeds = new Deeds(out => out.add(neededId)),
      first = deeds.raise(DeedKind.CAR_TAKEN, doerAt(0, 0)).deed.id,
      second = deeds.raise(DeedKind.CAR_TAKEN, doerAt(100, 0)).deed.id;
    neededId = first; // a witness is on the phone about the first
    for (let i = 2; i <= DEEDS_MAX; i++) deeds.raise(DeedKind.CAR_TAKEN, doerAt(i * 100, 0));
    expect(deeds.byId(first)).not.toBeNull();
    expect(deeds.byId(second)).toBeNull();
  });

  it('forgets the oldest once full', () => {
    const deeds = new Deeds(),
      first = deeds.raise(DeedKind.CAR_TAKEN, doerAt(0, 0)).deed.id;
    for (let i = 1; i <= DEEDS_MAX; i++) deeds.raise(DeedKind.CAR_TAKEN, doerAt(i * 100, 0));
    expect(deeds.byId(first)).toBeNull();
    expect(deeds.byId(first + DEEDS_MAX)).not.toBeNull();
  });
});

describe('a witness', () => {
  const deedOf = (kind: (typeof DeedKind)[keyof typeof DeedKind]) => {
    const deeds = new Deeds();
    return deeds.raise(kind, doerAt(0, 0)).deed;
  };

  it('who saw freezes, then calls once their nerve holds, and the call gets through after about its delay', () => {
    const deed = deedOf(DeedKind.CAR_TAKEN),
      w = newWitness();
    startSaw(w, deed, 0, 0);
    expect(witnessing(w)).toBe(true);
    expect(canWitness(w)).toBe(false);
    let t = 0;
    while (w.mode === WitnessMode.SAW) {
      stepWitness(w, DT, 20, deed, () => 0.5); // nerve 0.5 holds; spread 0.5 is the middle
      t += DT;
    }
    expect(t).toBeCloseTo(SAW_S, 1);
    expect(w.mode).toBe(WitnessMode.CALLING);
    expect(w.callS).toBeCloseTo(DEED_SPECS[DeedKind.CAR_TAKEN].callS, 5);
    expect(runUntilChange(w, deed, () => 0.5)).toBe(WitnessStep.CALLED);
  });

  it("whose nerve fails runs for SCARED_S and doesn't call", () => {
    const deed = deedOf(DeedKind.SHOT),
      w = newWitness();
    startSaw(w, deed, 0, 0);
    expect(runUntilChange(w, deed, () => 0)).toBe(WitnessStep.SCARED);
    let t = 0;
    while (w.mode === WitnessMode.SCARED) {
      expect(stepWitness(w, DT, 20, deed, () => 0)).toBe(WitnessStep.NONE);
      t += DT;
    }
    expect(t).toBeCloseTo(SCARED_S, 1);
    expect(w.mode).toBe(WitnessMode.NONE);
  });

  it('drops the call when you reach them, or someone else got through first', () => {
    const deed = deedOf(DeedKind.KNOCK_DOWN),
      w = newWitness();
    startSaw(w, deed, 0, 0);
    runUntilChange(w, deed, () => 0.9);
    expect(w.mode).toBe(WitnessMode.CALLING);
    expect(stepWitness(w, DT, 20, deed, () => 0.9)).toBe(WitnessStep.NONE);
    expect(stepWitness(w, DT, CALL_DROP_M - 0.1, deed, () => 0.9)).toBe(WitnessStep.DROPPED);
    startSaw(w, deed, 0, 0);
    runUntilChange(w, deed, () => 0.9);
    deed.called = true;
    expect(stepWitness(w, DT, 20, deed, () => 0.9)).toBe(WitnessStep.DROPPED);
  });

  it('keeps calling with you beside them from the start: reaching them is coming from farther off', () => {
    const deed = deedOf(DeedKind.KNOCK_DOWN),
      w = newWitness();
    startSaw(w, deed, 0, 0);
    runUntilChange(w, deed, () => 0.9);
    expect(stepWitness(w, DT, CALL_DROP_M - 1, deed, () => 0.9)).toBe(WitnessStep.NONE);
    expect(w.mode).toBe(WitnessMode.CALLING);
    stepWitness(w, DT, CALL_DROP_M + 1, deed, () => 0.9); // you step back …
    expect(stepWitness(w, DT, CALL_DROP_M - 1, deed, () => 0.9)).toBe(WitnessStep.DROPPED); // … and come up to them
  });

  it("a call's length spreads by CALL_SPREAD either way", () => {
    const deed = deedOf(DeedKind.SHOT),
      callS = DEED_SPECS[DeedKind.SHOT].callS;
    for (const [spread, want] of [
      [0, callS * (1 - CALL_SPREAD)],
      [1, callS * (1 + CALL_SPREAD)],
    ] as const) {
      const w = newWitness();
      startSaw(w, deed, 0, 0);
      const rolls = [0.99, spread];
      runUntilChange(w, deed, () => rolls.shift()!);
      expect(w.callS).toBeCloseTo(want, 5);
    }
  });

  it('the ring fills over the call', () => {
    const deed = deedOf(DeedKind.SHOT),
      w = newWitness();
    expect(ringFill(w)).toBe(0);
    startSaw(w, deed, 0, 0);
    runUntilChange(w, deed, () => 0.9);
    expect(ringFill(w)).toBeCloseTo(0, 1);
    for (let t = 0; t < w.callS / 2; t += DT) stepWitness(w, DT, 20, deed, () => 0.9);
    expect(ringFill(w)).toBeCloseTo(0.5, 1);
  });

  it('who heard it looks every WITNESS_LOOK_S for ALARMED_S, then goes back to their day', () => {
    const deed = deedOf(DeedKind.SHOT),
      w = newWitness();
    startAlarmed(w, deed);
    expect(canWitness(w)).toBe(true); // a deed they see after hearing makes them a witness of it
    let looks = 0;
    for (let t = 0; t < ALARMED_S + 0.5; t += DT)
      if (stepWitness(w, DT, 20, deed, () => 0) === WitnessStep.LOOK) looks++;
    expect(looks).toBe(Math.ceil(ALARMED_S / WITNESS_LOOK_S));
    expect(w.mode).toBe(WitnessMode.NONE);
  });

  it('knocked down, a witness stops at once', () => {
    const deed = deedOf(DeedKind.SHOT),
      w = newWitness();
    startSaw(w, deed, 0, 0);
    dropWitness(w);
    expect(witnessing(w)).toBe(false);
  });

  it('with a seeded stream, a group of ten who saw a shot splits the same way every time', () => {
    const split = () => {
      const roll = makeRnd(34),
        deed = deedOf(DeedKind.SHOT);
      let scared = 0;
      for (let i = 0; i < 10; i++) {
        const w = newWitness();
        startSaw(w, deed, 0, 0);
        if (runUntilChange(w, deed, roll) === WitnessStep.SCARED) scared++;
      }
      return scared;
    };
    expect(split()).toBe(split());
  });
});

describe('a deed some shrug off (#3057)', () => {
  it('leaves the crimes nobody shrugs off as they were: everyone whose nerve holds calls, with no roll for it', () => {
    for (const kind of [DeedKind.CAR_TAKEN, DeedKind.KNOCK_DOWN, DeedKind.SHOT]) {
      expect(DEED_SPECS[kind].callShare).toBe(1);
      let rolls = 0;
      const roll = () => {
        rolls++;
        return 0.99;
      };
      expect(callsAbout(kind, roll)).toBe(true);
      expect(rolls).toBe(0); // the witnesses' stream is read as before
    }
  });

  it('has about a third of those who saw smashed glass, nerve held, call it in, on the seeded stream', () => {
    const roll = makeRnd(34),
      n = 2000;
    let calls = 0;
    for (let i = 0; i < n; i++) if (callsAbout(DeedKind.VANDALISM, roll)) calls++;
    expect(calls / n).toBeCloseTo(DEED_SPECS[DeedKind.VANDALISM].callShare, 1);
    expect(DEED_SPECS[DeedKind.VANDALISM].callShare).toBeLessThan(1);
  });

  it('lets one who shrugs it off go back to what they did, calling nobody', () => {
    const deed = new Deeds().raise(DeedKind.VANDALISM, doerAt(0, 0)).deed,
      w = newWitness();
    startSaw(w, deed, 0, 0);
    // nerve 0.99 holds, then the call roll 0.99 is over the share: they let it be
    expect(runUntilChange(w, deed, () => 0.99)).toBe(WitnessStep.DECLINED);
    expect(w.mode).toBe(WitnessMode.NONE);
    expect(witnessing(w)).toBe(false);
    const caller = newWitness();
    startSaw(caller, deed, 0, 0);
    expect(runUntilChange(caller, deed, () => 0.2)).toBe(WitnessStep.CALLING); // 0.2 under both the nerve and the share
  });
});

describe('attentiveness', () => {
  it('is the same for the same person every time, and within its range', () => {
    const ids = Array.from({ length: 200 }, (_, i) => i + 1),
      shares = ids.map(attentiveness);
    expect(ids.map(attentiveness)).toEqual(shares);
    for (const a of shares) {
      expect(a).toBeGreaterThanOrEqual(ATTENTIVENESS_MIN_SHARE);
      expect(a).toBeLessThanOrEqual(1);
    }
    expect(Math.min(...shares)).toBeLessThan(0.75); // it spreads over the range, not all one value
    expect(Math.max(...shares)).toBeGreaterThan(0.95);
  });

  it('scales only how far a person sees by day: up close and the field of view stay a pedestrian’s', () => {
    const s = witnessSenses({ ...walker }, 0.8);
    expect(s.sightM).toBeCloseTo(walker.sightM * 0.8);
    expect(s.nearSenseM).toBe(walker.nearSenseM);
    expect(s.sightHalfAngleRad).toBe(walker.sightHalfAngleRad);
    expect(witnessSenses(s, 1).sightM).toBe(walker.sightM); // reused, it starts from a pedestrian's again
  });

  it('a less observant person misses a deed that a sharp one sees, at the same spot', () => {
    const eye = fillEye(newEye(), walker, 0, 0, 0, 0), // looks north
      doer = doerAt(0, -30);
    const sharp = witnessSenses({ ...walker }, 1),
      dull = witnessSenses({ ...walker }, ATTENTIVENESS_MIN_SHARE); // sees 24.5 m by day
    expect(senseDeed(eye, sharp, DeedKind.CAR_TAKEN, doer, 1, open, noHouses)).toBe(Sensing.SAW);
    expect(senseDeed(eye, dull, DeedKind.CAR_TAKEN, doer, 1, open, noHouses)).toBe(Sensing.NOTHING);
  });
});

describe('noticing takes time at the edge', () => {
  const eye = fillEye(newEye(), walker, 0, 0, 0, 0); // looks north; sees 8 m all round, 35 m by day
  const at = (z: number) => doerAt(0, -z);

  it('is instant within near range, in any light, and in good light up to half the way to the range', () => {
    expect(noticeS(eye, walker, at(7), 0)).toBe(0);
    expect(noticeS(eye, walker, at(8 + (35 - 8) * NOTICE_START_SHARE), 1)).toBe(0);
  });

  it('rises smoothly to NOTICE_MAX_S at the edge of the range', () => {
    const mid = noticeS(eye, walker, at(29), 1),
      edge = noticeS(eye, walker, at(35), 1);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(edge);
    expect(edge).toBeCloseTo(NOTICE_MAX_S);
  });

  it('takes longer in poor light, past near range', () => {
    const lit = NOTICE_GOOD_LIGHT / 2; // half of good light: sees 8 + 27 × 0.3 = 16.1 m
    expect(noticeS(eye, walker, at(9), lit)).toBeCloseTo(NOTICE_MAX_S / 2);
    expect(noticeS(eye, walker, at(9), 1)).toBe(0);
  });

  it('one noticing sees it once watched long enough; a look that loses you drains it, and empty they let it go', () => {
    const deeds = new Deeds(),
      deed = deeds.raise(DeedKind.CAR_TAKEN, at(30)).deed,
      w = newWitness();
    startNoticing(w, deed, 0.75, 0, -30);
    expect(w.mode).toBe(WitnessMode.NOTICING);
    expect(w.seenS).toBe(NOTICE_LOOK_S); // the sighting that started it counts as a look …
    expect(noticeLook(w, false, 0.75)).toBe(NoticeLook.WATCHING); // … so one miss just after doesn't end it
    expect(w.seenS).toBeCloseTo(NOTICE_LOOK_S - NOTICE_DRAIN_PER_S * NOTICE_LOOK_S);
    expect(noticeLook(w, false, 0.75)).toBe(NoticeLook.LOST); // missed more often than seen
    expect(w.mode).toBe(WitnessMode.NONE);
    startNoticing(w, deed, 0.75, 0, -30);
    for (let i = 0; i < 2; i++) expect(noticeLook(w, true, 0.75)).toBe(NoticeLook.WATCHING);
    expect(noticeLook(w, false, 0.75)).toBe(NoticeLook.WATCHING); // drained, not wiped
    startNoticing(w, deed, 0.75, 0, -30); // a new sighting while noticing keeps what they watched
    expect(w.seenS).toBeCloseTo(3 * NOTICE_LOOK_S - NOTICE_DRAIN_PER_S * NOTICE_LOOK_S);
    for (let i = 0; i < 2; i++) expect(noticeLook(w, true, 0.75)).toBe(NoticeLook.WATCHING);
    expect(noticeLook(w, true, 0.75)).toBe(NoticeLook.SAW);
  });

  it('looks every NOTICE_LOOK_S, and gives up after NOTICE_GIVE_UP_S or once the deed is called in', () => {
    const deeds = new Deeds(),
      deed = deeds.raise(DeedKind.CAR_TAKEN, at(30)).deed,
      w = newWitness(),
      rnd = makeRnd(1);
    startNoticing(w, deed, 1, 0, -30);
    let looks = 0;
    for (let t = 0; t < NOTICE_GIVE_UP_S - 0.01; t += 1 / 60)
      if (stepWitness(w, 1 / 60, 30, deed, rnd) === WitnessStep.LOOK) looks++;
    expect(Math.abs(looks - NOTICE_GIVE_UP_S / NOTICE_LOOK_S)).toBeLessThanOrEqual(2); // about one a NOTICE_LOOK_S
    stepWitness(w, 0.02, 30, deed, rnd);
    expect(w.mode).toBe(WitnessMode.NONE);
    startNoticing(w, deed, 1, 0, -30);
    deed.called = true;
    stepWitness(w, 1 / 60, 30, deed, rnd);
    expect(w.mode).toBe(WitnessMode.NONE);
  });
});
