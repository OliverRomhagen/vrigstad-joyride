import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import {
  newStamina,
  REFILL_DRY_S,
  REFILL_WADING_S,
  registerStaminaCommands,
  STAMINA_S,
  StaminaEvent,
  StaminaUse,
  staminaShare,
  stepStamina,
  TREAD_SHARE,
} from '#game/stamina';

const STEP = 1 / 60;
/** steps `s` for `secs` as `use`, and every event it gave but none */
function run(s = newStamina(), secs: number, use: StaminaUse) {
  const events: StaminaEvent[] = [];
  for (let t = 0; t < secs - 1e-9; t += STEP) {
    const e = stepStamina(s, STEP, use);
    if (e !== StaminaEvent.NONE) events.push(e);
  }
  return { s, events };
}

describe('stamina (#92)', () => {
  it('starts full', () => {
    const s = newStamina();
    expect(s.leftS).toBe(STAMINA_S);
    expect(s.maxS).toBe(STAMINA_S);
    expect(staminaShare(s)).toBe(1);
  });

  it('runs down a second a second while you stroke, and slower while you tread', () => {
    expect(run(undefined, 10, StaminaUse.STROKING).s.leftS).toBeCloseTo(STAMINA_S - 10);
    expect(run(undefined, 10, StaminaUse.TREADING).s.leftS).toBeCloseTo(STAMINA_S - 10 * TREAD_SHARE);
  });

  it('warns once at half, once again near the end, and runs out at the end, once', () => {
    const { s, events } = run(undefined, STAMINA_S + 5, StaminaUse.STROKING);
    expect(events.slice(0, 3)).toEqual([StaminaEvent.TIRED, StaminaEvent.SPENT, StaminaEvent.OUT]);
    expect(events.slice(3).every(e => e === StaminaEvent.OUT)).toBe(true); // until whoever drowns you fills it up
    expect(s.leftS).toBe(0);
  });

  it('fills back up out of deep water, faster on dry ground than wading, and never past full', () => {
    const s = newStamina();
    s.leftS = 0;
    run(s, 1, StaminaUse.DRY);
    expect(s.leftS).toBeCloseTo(REFILL_DRY_S);
    run(s, 1, StaminaUse.WADING);
    expect(s.leftS).toBeCloseTo(REFILL_DRY_S + REFILL_WADING_S);
    expect(REFILL_WADING_S).toBeLessThan(REFILL_DRY_S);
    run(s, STAMINA_S, StaminaUse.DRY);
    expect(s.leftS).toBe(STAMINA_S);
  });

  it('warns again on the next swim out, once it filled back past the mark', () => {
    const s = newStamina();
    expect(run(s, STAMINA_S * 0.6, StaminaUse.STROKING).events).toEqual([StaminaEvent.TIRED]);
    run(s, STAMINA_S, StaminaUse.DRY);
    expect(run(s, STAMINA_S * 0.6, StaminaUse.STROKING).events).toEqual([StaminaEvent.TIRED]);
  });

  it('holds still, neither running down nor out, while something else has the game (god mode, a title card)', () => {
    const s = newStamina();
    s.leftS = 0.01;
    expect(run(s, 5, StaminaUse.HELD).events).toEqual([]);
    expect(s.leftS).toBe(0.01);
  });

  it('keeps maxS a field, so something can lengthen it later', () => {
    const s = newStamina();
    s.maxS = s.leftS = 200;
    expect(run(s, 100, StaminaUse.STROKING).events).toEqual([StaminaEvent.TIRED]);
  });
});

describe('the stamina command', () => {
  it('shows what is left, and sets it within 0 and full', () => {
    const s = newStamina(),
      c = new Commands();
    registerStaminaCommands(c, s);
    expect(c.run('stamina')).toBe(`Stamina: ${STAMINA_S} of ${STAMINA_S} s.`);
    expect(c.run('stamina 5')).toBe(`Stamina: 5 of ${STAMINA_S} s.`);
    expect(s.leftS).toBe(5);
    c.run(`stamina ${STAMINA_S + 1}`);
    expect(s.leftS).toBe(5);
  });
});
