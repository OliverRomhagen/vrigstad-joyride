import { describe, expect, it } from 'vitest';
import { MOON_LIGHT } from '#game/light-at';
import { seenLiftM } from '#game/player';
import { newSegmentHit, SurfaceKind } from '#game/sim/physics-world';
import {
  fillPoliceEye,
  HEARD_SUSPICION_MAX,
  inHeadlights,
  NOISE_SUSPICION,
  newPoliceEyes,
  type PoliceEyes,
  type PoliceMarker,
  PoliceMode,
  physicsClearLine,
  policeLightAt,
  SEARCH_S,
  SUSPICION_DRAIN_PER_S,
  SUSPICION_HOLD_S,
  SUSPICIOUS_AT,
  stepPoliceEyes,
} from '#game/sim/police-sight';
import { type ClearLine, NOISE_RADIUS_M, NoiseKind, NoiseSource, Noises, newEye, SightPose } from '#game/sim/senses';

const DT = 1 / 60; // the game's fixed step (s)
const car = fillPoliceEye(newEye(), { x: 0, z: 0, h: 0 }, 0); // looks north, towards −z, on flat ground at 0
const DAY = 0,
  NIGHT = 1; // lightLevel's darkness

interface Scene {
  player: { x: number; z: number };
  speed?: number;
  light: number;
  dark: number;
  noises?: Noises | null;
  clearLine?: ClearLine;
}

/** Steps `eyes` for `secs` (s) in `scene`; stops early when `until` says so, and returns the time it took (s). */
function watch(eyes: PoliceEyes, scene: Scene, secs: number, until = (_e: PoliceEyes) => false): number {
  let t = 0;
  for (; t < secs && !until(eyes); t += DT)
    stepPoliceEyes(
      eyes,
      car,
      { ...scene.player, baseY: 0, pose: SightPose.STANDING },
      scene.speed ?? 0,
      scene.light,
      scene.dark,
      DT,
      scene.noises ?? null,
      scene.clearLine ?? (() => true),
    );
  return t;
}
const alerted = (e: PoliceEyes) => e.mode === PoliceMode.ALERT;
const blocked: ClearLine = () => false;

describe('stepPoliceEyes', () => {
  it('loses you crouched behind a hedge that your head shows over standing', () => {
    // a 1.2 m hedge at z = -28, between the car and you at z = -30
    const hedge: ClearLine = (_ax, ay, az, _bx, by, bz) => ay + ((by - ay) * (-28 - az)) / (bz - az) > 1.2;
    const seen = (crouched: boolean) => {
      const eyes = newPoliceEyes(),
        baseY = seenLiftM(0, { crouched });
      stepPoliceEyes(eyes, car, { x: 0, z: -30, baseY, pose: SightPose.STANDING }, 0, 1, DAY, DT, null, hedge);
      return eyes.suspicion > 0;
    };
    expect(seen(false)).toBe(true);
    expect(seen(true)).toBe(false);
  });

  it('notices a lit player 30 m ahead and alerts within 2 s, sooner when they move', () => {
    const still = newPoliceEyes(),
      moving = newPoliceEyes();
    const tStill = watch(still, { player: { x: 0, z: -30 }, light: 1, dark: DAY }, 3, alerted),
      tMoving = watch(moving, { player: { x: 0, z: -30 }, speed: 3, light: 1, dark: DAY }, 3, alerted);
    expect(still.noticed).toBe(true);
    expect(still.mode).toBe(PoliceMode.ALERT);
    expect(tStill).toBeLessThan(2);
    expect(tMoving).toBeLessThan(tStill);
    expect(still.mem).toMatchObject({ known: true, x: 0, z: -30 });
  });

  it('passes through SUSPICIOUS on the way to ALERT', () => {
    const eyes = newPoliceEyes();
    watch(eyes, { player: { x: 0, z: -30 }, light: 1, dark: DAY }, 3, e => e.suspicion >= SUSPICIOUS_AT);
    expect(eyes.mode).toBe(PoliceMode.SUSPICIOUS);
    const marker: PoliceMarker = eyes; // what the heist's "?" reads
    expect(marker.suspicion).toBeGreaterThanOrEqual(SUSPICIOUS_AT);
  });

  it('misses the same player in the dark, out of its beam, and at most wonders at one close by', () => {
    const far = newPoliceEyes(),
      near = newPoliceEyes();
    // 30 m off, 0.4 rad to the side: outside the beam, and past what it sees by moonlight
    watch(far, { player: { x: 12, z: -28 }, light: MOON_LIGHT, dark: NIGHT }, 2);
    expect(far.noticed).toBe(false);
    expect(far.suspicion).toBe(0);
    // 10 m off, out of the beam: sensed, but the "?" barely fills
    watch(near, { player: { x: 6, z: -8 }, light: MOON_LIGHT, dark: NIGHT }, 2);
    expect(near.noticed).toBe(true);
    expect(near.suspicion).toBeGreaterThan(0);
    expect(near.suspicion).toBeLessThan(SUSPICIOUS_AT);
    expect(near.mode).toBe(PoliceMode.PATROL);
  });

  it('lights a dark player who stands in its headlights', () => {
    expect(inHeadlights(car, 0, -30)).toBe(true);
    expect(inHeadlights(car, 12, -28)).toBe(false); // 0.4 rad off
    expect(inHeadlights(car, 0, -45)).toBe(false); // past the beam's 40 m
  });

  it('takes about 4 s to be sure of a moving player in its beam 30 m off, and about 1.5 s at 8 to 15 m, wondering first', () => {
    const seenWondering = (z: number) => {
      const eyes = newPoliceEyes();
      let wondered = false;
      const t = watch(eyes, { player: { x: 0, z }, speed: 3, light: MOON_LIGHT, dark: NIGHT }, 8, e => {
        wondered ||= e.mode === PoliceMode.SUSPICIOUS;
        return alerted(e);
      });
      expect(eyes.mode).toBe(PoliceMode.ALERT);
      expect(wondered).toBe(true); // a "?" before the "!"
      return t;
    };
    const far = seenWondering(-30);
    expect(far).toBeGreaterThan(3.5);
    expect(far).toBeLessThan(5);
    for (const z of [-8, -15]) {
      const t = seenWondering(z);
      expect(t).toBeGreaterThan(1.2);
      expect(t).toBeLessThan(2);
    }
  });

  it('lights no more than a lamp already does', () => {
    const lamp = newPoliceEyes(),
      beam = newPoliceEyes();
    const tLamp = watch(lamp, { player: { x: 0, z: -20 }, light: 1, dark: NIGHT }, 8, alerted),
      tBeam = watch(beam, { player: { x: 0, z: -20 }, light: MOON_LIGHT, dark: NIGHT }, 8, alerted);
    expect(tLamp).toBeLessThan(tBeam);
  });

  it('says how lit you are to it as its eyes take it: its beam at night, the light you stand in otherwise', () => {
    expect(policeLightAt(car, 0, -20, MOON_LIGHT, NIGHT)).toBeGreaterThan(MOON_LIGHT); // in its beam
    expect(policeLightAt(car, 20, 0, MOON_LIGHT, NIGHT)).toBe(MOON_LIGHT); // beside it, out of the beam
    expect(policeLightAt(car, 0, -20, 0, DAY)).toBe(0);
    expect(policeLightAt(car, 0, -20, 1, NIGHT)).toBe(1); // a lamp lights you more than the beam
  });

  it('only lights with its headlights after dark', () => {
    const eyes = newPoliceEyes();
    // a dark spot by day (under a roof, say): the beam isn't what lights it
    watch(eyes, { player: { x: 0, z: -30 }, light: 0, dark: DAY }, 2);
    expect(eyes.noticed).toBe(false);
  });

  it('does not see a lit player behind a blocked line', () => {
    const eyes = newPoliceEyes();
    watch(eyes, { player: { x: 0, z: -30 }, light: 1, dark: DAY, clearLine: blocked }, 3);
    expect(eyes.noticed).toBe(false);
    expect(eyes.suspicion).toBe(0);
    expect(eyes.mode).toBe(PoliceMode.PATROL);
  });

  it('goes to search where a noise behind it was, not where the player is', () => {
    const noises = new Noises(),
      eyes = newPoliceEyes();
    noises.raise(3, 6, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER); // 6.7 m behind it
    watch(eyes, { player: { x: 50, z: 50 }, light: 1, dark: DAY, noises }, DT);
    expect(eyes.mode).toBe(PoliceMode.SEARCH);
    expect(eyes.mem).toMatchObject({ known: true, x: 3, z: 6 });
    expect(eyes.suspicion).toBeCloseTo(NOISE_SUSPICION);
  });

  it('counts a run of noise once, and never alerts from hearing alone', () => {
    const noises = new Noises(),
      eyes = newPoliceEyes();
    noises.raise(3, 6, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
    watch(eyes, { player: { x: 50, z: 50 }, light: 1, dark: DAY, noises }, 1); // a sprint, step after step
    expect(eyes.suspicion).toBeCloseTo(NOISE_SUSPICION);
    // three separate noises
    const quiet = new Noises();
    for (let i = 0; i < 3; i++) {
      watch(eyes, { player: { x: 50, z: 50 }, light: 1, dark: DAY, noises: quiet }, DT);
      watch(eyes, { player: { x: 50, z: 50 }, light: 1, dark: DAY, noises }, DT);
    }
    expect(eyes.suspicion).toBeCloseTo(HEARD_SUSPICION_MAX);
    expect(eyes.mode).toBe(PoliceMode.SEARCH);
  });

  it('searches where it lost a player it was suspicious of, then gives up and goes back to its rounds', () => {
    const eyes = newPoliceEyes(),
      seen = { player: { x: 0, z: -30 }, light: 1, dark: DAY };
    watch(eyes, seen, 3, e => e.mode === PoliceMode.SUSPICIOUS);
    // the player steps behind a wall and walks off
    const gone = { player: { x: 20, z: -60 }, light: 1, dark: DAY, clearLine: blocked };
    watch(eyes, gone, DT);
    expect(eyes.mode).toBe(PoliceMode.SEARCH);
    expect(eyes.mem).toMatchObject({ x: 0, z: -30 });
    watch(eyes, gone, SEARCH_S - 0.5);
    expect(eyes.mode).toBe(PoliceMode.SEARCH);
    watch(eyes, gone, 1);
    expect(eyes.mode).toBe(PoliceMode.PATROL);
    expect(eyes.mem.known).toBe(false);
  });

  it('holds its suspicion for a while after losing the player, then drains it', () => {
    const eyes = newPoliceEyes();
    watch(eyes, { player: { x: 0, z: -30 }, light: 1, dark: DAY }, 0.3);
    const held = eyes.suspicion;
    expect(held).toBeGreaterThan(0);
    expect(held).toBeLessThan(SUSPICIOUS_AT);
    const gone = { player: { x: 0, z: -30 }, light: 1, dark: DAY, clearLine: blocked };
    watch(eyes, gone, SUSPICION_HOLD_S - 0.1);
    expect(eyes.suspicion).toBe(held);
    watch(eyes, gone, 1);
    expect(eyes.suspicion).toBeLessThan(held);
    expect(eyes.suspicion).toBeGreaterThan(held - SUSPICION_DRAIN_PER_S * 1.2);
    watch(eyes, gone, 5);
    expect(eyes.suspicion).toBe(0);
  });

  it('stays alert once sure, and follows the player only while it sees them', () => {
    const eyes = newPoliceEyes();
    watch(eyes, { player: { x: 0, z: -30 }, light: 1, dark: DAY }, 3, alerted);
    watch(eyes, { player: { x: 5, z: -60 }, light: 1, dark: DAY, clearLine: blocked }, 30);
    expect(eyes.mode).toBe(PoliceMode.ALERT);
    expect(eyes.mem).toMatchObject({ x: 0, z: -30 });
  });
});

describe('physicsClearLine', () => {
  /**
   * A physics world whose every cast meets `meets` (a surface, or nothing), and whose sight-only things (roofs, hedges)
   * block the line when `sightOnly`; it records each cast's ends and what it was told to pass through.
   */
  function world(meets: SurfaceKind | null, sightOnly = false) {
    const casts: number[][] = [],
      skipped: unknown[] = [];
    return {
      casts,
      skipped,
      physics: {
        castSegment(
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          skip: unknown,
          out = newSegmentHit(),
        ) {
          casts.push([x0, y0, z0, x1, y1, z1]);
          skipped.push(skip);
          if (meets === null) return false;
          out.kind = meets;
          return true;
        },
        sightBlocked: () => sightOnly,
      },
    };
  }
  const yours = { x: 0, z: -30 } as never; // the car the player drives

  it('counts the line as clear until the physics world has loaded', () => {
    expect(
      physicsClearLine(
        () => null,
        () => null,
      )(0, 1, 0, 0, 1, -30),
    ).toBe(true);
  });

  it('casts the line as given, and is blocked by a wall', () => {
    const { physics, casts } = world(SurfaceKind.WALL);
    expect(
      physicsClearLine(
        () => physics,
        () => null,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(false);
    expect(casts[0]).toEqual([0, 1.3, -3, 0, 1.1, -30]);
    expect(
      physicsClearLine(
        () => world(null).physics,
        () => null,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(true);
  });

  it('is blocked by what only sight meets, a roof or a hedge', () => {
    expect(
      physicsClearLine(
        () => world(null, true).physics,
        () => null,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(false);
  });

  it('looks past a see-through fence panel to what is behind it, and is blocked by one that is not', () => {
    // a picket panel (prop 3) at z −10, then a wall at z −20 when `wall`; every cast from past the panel meets the wall or nothing
    const fence = (wall: boolean) => {
      const casts: number[][] = [];
      return {
        casts,
        castSegment(
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          _skip: unknown,
          out = newSegmentHit(),
        ) {
          casts.push([x0, y0, z0, x1, y1, z1]);
          if (z0 > -10) Object.assign(out, { x: 0, y: 1.2, z: -10, prop: 3, kind: SurfaceKind.WALL });
          else if (wall) Object.assign(out, { x: 0, y: 1.2, z: -20, prop: -1, kind: SurfaceKind.WALL });
          else return false;
          return true;
        },
        sightBlocked: () => false,
      };
    };
    const picket = (prop: number) => prop === 3,
      open = fence(false);
    expect(
      physicsClearLine(
        () => open,
        () => null,
        () => null,
        picket,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(true);
    expect(open.casts).toHaveLength(2);
    expect(open.casts[1]![2]).toBeLessThan(-10); // the second cast starts past the panel
    expect(
      physicsClearLine(
        () => fence(true),
        () => null,
        () => null,
        picket,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(false);
    expect(
      physicsClearLine(
        () => fence(false),
        () => null,
      )(0, 1.3, -3, 0, 1.1, -30),
    ).toBe(false); // a board panel hides you
  });

  it('looks past a panel the line crosses at a slant, inside it for several casts, as one panel', () => {
    // a panel 0.1 m thick across x = 0.0 … 0.1, which the line from x −3 to x 30 crosses nearly along z: about 0.5 m inside it
    const slab = {
      castSegment(
        x0: number,
        _y0: number,
        z0: number,
        x1: number,
        _y1: number,
        z1: number,
        _skip: unknown,
        out = newSegmentHit(),
      ) {
        if (x0 >= 0.1 || x1 < 0) return false;
        const t = x0 >= 0 ? 0 : -x0 / (x1 - x0); // a cast that starts inside meets it at once
        Object.assign(out, { x: x0 + (x1 - x0) * t, y: 1.2, z: z0 + (z1 - z0) * t, prop: 3, kind: SurfaceKind.WALL });
        return true;
      },
      sightBlocked: () => false,
    };
    expect(
      physicsClearLine(
        () => slab,
        () => null,
        () => null,
        prop => prop === 3,
      )(-3, 1.3, 0, 30, 1.1, -150),
    ).toBe(true);
  });

  it('passes through the car it looks at, the one you drive', () => {
    const { physics, skipped } = world(null);
    physicsClearLine(
      () => physics,
      () => yours,
    )(0, 1.3, -3, 0, 1.2, -30);
    expect(skipped[0]).toBe(yours);
  });
});

describe('fillPoliceEye', () => {
  it('puts the driver 1.3 m over the wheels, a jump included, and the ray past the bonnet', () => {
    const eye = fillPoliceEye(newEye(), { x: 4, z: 5, h: 1, air: 0.5 }, 10);
    expect(eye).toMatchObject({ x: 4, z: 5, h: 1, clearM: 3 });
    expect(eye.y).toBeCloseTo(11.8);
  });
});
