import { describe, expect, it } from 'vitest';
import { HornSound, MIN_HONK_S, PREVIEW_S } from '#game/audio/horn-sound';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { CUCARACHA_S, HORN_PARTS } from '#game/sim/sounds/horns';
import { hornSoundFor, SOUND, SOUNDS } from '#game/sim/sounds/library';
import { PRIORITY } from '#game/sim/sounds/patch';

// a stub player: it starts what it is asked for and remembers where each voice was
function hornOf() {
  const started: { id: string; at: WorldPoint[]; stopped: boolean; cut: boolean; placed: boolean }[] = [];
  const refusals = { left: 0 };
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>): PlayingSound | null {
      if (refusals.left > 0) {
        refusals.left--;
        return null;
      }
      const voice = { id, at: at ? [{ ...at }] : [], stopped: false, cut: false, placed: !!at };
      started.push(voice);
      return {
        stop() {
          voice.stopped = true;
        },
        cut() {
          voice.stopped = true;
          voice.cut = true;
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

const car = (more: { type?: string; model?: string | null; h?: number; parts?: object } = {}) =>
  ({ x: 0, z: 0, h: 0, type: 'volvo', model: 'volvo240', parts: {}, T: { lengthM: 4.8 }, ...more }) as Parameters<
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

  it('sound the horn bought from Plåt-Pelle instead of the car’s own, its model’s too, but never on a car with no horn', () => {
    const cow = { [PART_SLOTS.HORN]: HORN_PARTS.COW };
    expect(hornSoundFor({ type: 'volvo', model: 'volvo240', parts: cow })).toBe(SOUND.HORN_COW);
    expect(
      hornSoundFor({ type: 'volvo', model: 'impala1970', parts: { [PART_SLOTS.HORN]: HORN_PARTS.CUCARACHA } }),
    ).toBe(SOUND.HORN_CUCARACHA);
    expect(hornSoundFor({ type: 'volvo', model: 'volvo240', parts: { [PART_SLOTS.HORN]: 'kazoo' } })).toBe(
      SOUND.HORN_VOLVO,
    );
    expect(hornSoundFor({ type: 'crosser', model: 'husqvarna-250cr', parts: cow })).toBeNull();
  });

  it('make the cow a held loop and La Cucaracha a tune of about two seconds, both from where the car is', () => {
    expect(SOUNDS[SOUND.HORN_COW].isLoop).toBe(true);
    expect(SOUNDS[SOUND.HORN_CUCARACHA].isLoop).toBe(false);
    expect(SOUNDS[SOUND.HORN_CUCARACHA].mix.positional).toBe(true);
    expect(CUCARACHA_S).toBeGreaterThan(1.8);
    expect(CUCARACHA_S).toBeLessThan(2.2);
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

  it('plays La Cucaracha through once a press, a tap as much as a hold, and a press while it plays is ignored', () => {
    const { started, clock, horn } = hornOf();
    const impala = car({ parts: { [PART_SLOTS.HORN]: HORN_PARTS.CUCARACHA } });
    horn.press(impala);
    horn.release();
    clock.s = 1;
    horn.update(impala, false);
    horn.press(impala);
    horn.release();
    expect(started).toHaveLength(1);
    expect(started[0].stopped).toBe(false);
    expect(horn.isBlown).toBe(true);
    clock.s = CUCARACHA_S;
    horn.update(impala, false);
    expect(horn.isBlown).toBe(false);
    expect(started[0].cut).toBe(false); // it ends itself, on the audio clock
    horn.press(impala);
    expect(started).toHaveLength(2);
  });

  it('cuts the tune short out of the car or under a menu, as it has no release of its own', () => {
    const { started, clock, horn } = hornOf();
    const impala = car({ parts: { [PART_SLOTS.HORN]: HORN_PARTS.CUCARACHA } });
    horn.press(impala);
    clock.s = 0.5;
    horn.update(impala, true);
    expect(started[0].cut).toBe(true);
  });

  it('tries a refused tune again only just after the press, so it never starts late', () => {
    const { started, clock, refusals, horn } = hornOf();
    const impala = car({ parts: { [PART_SLOTS.HORN]: HORN_PARTS.CUCARACHA } });
    refusals.left = 99;
    horn.press(impala);
    clock.s = 0.05;
    horn.update(impala, false);
    refusals.left = 0;
    clock.s = 0.3;
    horn.update(impala, false);
    expect(started).toHaveLength(0);
    expect(horn.isBlown).toBe(true);
  });

  it('lets a tap of the cow moo long enough to be heard as one', () => {
    const { started, clock, horn } = hornOf();
    const cow = car({ parts: { [PART_SLOTS.HORN]: HORN_PARTS.COW } });
    horn.press(cow);
    horn.release();
    clock.s = MIN_HONK_S;
    horn.update(cow, false);
    expect(started[0].stopped).toBe(false);
    clock.s = 0.45;
    horn.update(cow, false);
    expect(started[0].stopped).toBe(true);
  });

  it('honks the garage’s try-on once, the same in both ears, and a new try-on replaces the one sounding', () => {
    const { started, clock, horn } = hornOf();
    const volvo = car();
    horn.preview(volvo);
    expect(started[0].placed).toBe(false);
    clock.s = PREVIEW_S / 2;
    horn.update(volvo, false);
    expect(started[0].stopped).toBe(false);
    volvo.parts = { [PART_SLOTS.HORN]: HORN_PARTS.COW };
    horn.preview(volvo);
    expect(started[0].stopped).toBe(true);
    expect(started[1].id).toBe(SOUND.HORN_COW);
    clock.s += 1;
    horn.update(volvo, false);
    expect(started[1].stopped).toBe(false);
    clock.s += 0.5;
    horn.update(volvo, false);
    expect(started[1].stopped).toBe(true);
  });

  it('ends a try-on as the garage closes, raises no noise with it, and leaves a real honk be', () => {
    const { started, horn } = hornOf();
    const impala = car({ parts: { [PART_SLOTS.HORN]: HORN_PARTS.CUCARACHA } });
    horn.preview(impala);
    expect(horn.isBlown).toBe(false);
    horn.endPreview();
    expect(started[0].cut).toBe(true);
    horn.press(impala);
    horn.endPreview();
    expect(started[1].stopped).toBe(false);
    expect(horn.isBlown).toBe(true);
  });
});
