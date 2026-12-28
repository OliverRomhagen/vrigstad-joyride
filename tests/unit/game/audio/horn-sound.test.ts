import { describe, expect, it } from 'vitest';
import { HornSound, MIN_HONK_S } from '#game/audio/horn-sound';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { hornSoundFor, SOUND, SOUNDS } from '#game/sim/sounds/library';
import { PRIORITY } from '#game/sim/sounds/patch';

// a stub player: it starts what it is asked for and remembers where each voice was
function hornOf() {
  const started: { id: string; at: WorldPoint[]; stopped: boolean }[] = [];
  const refusals = { left: 0 };
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>): PlayingSound | null {
      if (refusals.left > 0) {
        refusals.left--;
        return null;
      }
      const voice = { id, at: at ? [{ ...at }] : [], stopped: false };
      started.push(voice);
      return {
        stop() {
          voice.stopped = true;
        },
        cut() {
          voice.stopped = true;
        },
        setInputs() {},
        moveTo: to => {
          voice.at.push({ ...to });
        },
        get isEnding() {
          return voice.stopped;
        },
      };
    },
  };
  const clock = { s: 0 };
  return {
    started,
    clock,
    refusals,
    horn: new HornSound(
      player,
      () => 0,
      () => clock.s,
    ),
  };
}

const car = (more: { type?: string; model?: string | null; h?: number } = {}) =>
  ({ x: 0, z: 0, h: 0, type: 'volvo', model: 'volvo240', T: { lengthM: 4.8 }, ...more }) as Parameters<
    HornSound['press']
  >[0] &
    object;

describe('the horns', () => {
  it('give each car with a horn its own, from its model, and none to the motocross or a toy', () => {
    expect(hornSoundFor({ type: 'volvo', model: 'volvo240' })).toBe(SOUND.HORN_VOLVO);
    expect(hornSoundFor({ type: 'saab', model: 'saab900' })).toBe(SOUND.HORN_SAAB);
    expect(hornSoundFor({ type: 'polis', model: 'xc70-police' })).toBe(SOUND.HORN_XC70);
    expect(hornSoundFor({ type: 'traktor', model: null })).toBe(SOUND.HORN_TRAKTOR);
    expect(hornSoundFor({ type: 'crosser', model: 'husqvarna-250cr' })).toBeNull();
    expect(hornSoundFor({ type: 'rc', model: null })).toBeNull();
  });

  it('are loops you hold, on your own action’s tier, from where the car is', () => {
    const { mix, isLoop } = SOUNDS[SOUND.HORN_VOLVO];
    expect(isLoop).toBe(true);
    expect(mix.priority).toBe(PRIORITY.OWN_ACTION);
    expect(mix.positional).toBe(true);
  });
});

describe('HornSound', () => {
  it('honks the car’s own horn from behind its grille while H is held, and stops as it is let go', () => {
    const { started, clock, horn } = hornOf();
    const volvo = car({ h: Math.PI / 2 }); // facing east
    horn.press(volvo);
    expect(started.map(v => v.id)).toEqual([SOUND.HORN_VOLVO]);
    expect(started[0].at[0].x).toBeCloseTo(4.8 * 0.45);
    expect(horn.isHonking).toBe(true);
    clock.s = 2;
    horn.update(volvo, false);
    expect(started[0].stopped).toBe(false);
    horn.release();
    horn.update(volvo, false);
    expect(started[0].stopped).toBe(true);
    expect(horn.isHonking).toBe(false);
  });

  it('gives a tap a short honk, not a click', () => {
    const { started, clock, horn } = hornOf();
    const volvo = car();
    horn.press(volvo);
    horn.release();
    clock.s = MIN_HONK_S / 2;
    horn.update(volvo, false);
    expect(started[0].stopped).toBe(false);
    clock.s = MIN_HONK_S;
    horn.update(volvo, false);
    expect(started[0].stopped).toBe(true);
  });

  it('is silent on foot and on the motocross, and stops at once out of the car or under a menu', () => {
    const { started, horn } = hornOf();
    horn.press(null);
    horn.press(car({ type: 'crosser', model: 'husqvarna-250cr' }));
    expect(started).toHaveLength(0);
    horn.release();
    const volvo = car();
    horn.press(volvo);
    horn.update(null, false);
    expect(started[0].stopped).toBe(true);
    horn.press(volvo);
    horn.update(volvo, true);
    expect(started[1].stopped).toBe(true);
  });

  it('tries again while H is held when the player refused it at the press', () => {
    const { started, refusals, horn } = hornOf();
    const volvo = car();
    refusals.left = 1;
    horn.press(volvo);
    expect(started).toHaveLength(0);
    horn.update(volvo, false);
    expect(started.map(v => v.id)).toEqual([SOUND.HORN_VOLVO]);
  });

  it('keeps being blown, but stays silent until the next press, when the player cuts its voice for another sound', () => {
    const { started, horn } = hornOf();
    const volvo = car();
    horn.press(volvo);
    started[0]!.stopped = true; // cut
    horn.update(volvo, false);
    horn.update(volvo, false);
    expect(horn.isBlown).toBe(true);
    expect(horn.isHonking).toBe(false);
    expect(started).toHaveLength(1);
    horn.release();
    horn.press(volvo);
    expect(started).toHaveLength(2);
  });

  it('is blown while H is held even when no sound plays, so the police still hear it with sound off', () => {
    const { started, refusals, clock, horn } = hornOf();
    const volvo = car();
    refusals.left = 99;
    horn.press(volvo);
    horn.update(volvo, false);
    expect(started).toHaveLength(0);
    expect(horn.isHonking).toBe(false);
    expect(horn.isBlown).toBe(true);
    horn.release();
    clock.s = MIN_HONK_S;
    horn.update(volvo, false);
    expect(horn.isBlown).toBe(false);
    horn.press(car({ type: 'crosser', model: 'husqvarna-250cr' }));
    expect(horn.isBlown).toBe(false);
  });
});
