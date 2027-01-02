import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { SPRINT_SWIM_MS, SWIM_MS } from '#game/player';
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
  swimUse,
  TIRED_SHARE,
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
  it('tells treading, a stroke and a sprint apart by how fast you swim (#2831)', () => {
    expect(swimUse(0)).toBe(StaminaUse.TREADING);
    expect(swimUse(SWIM_MS)).toBe(StaminaUse.STROKING);
    expect(swimUse(SPRINT_SWIM_MS)).toBe(StaminaUse.SPRINTING);
  });

  it('drains twice as fast sprinting as stroking, with the same warnings (#2831)', () => {
    expect(run(undefined, 10, StaminaUse.SPRINTING).s.leftS).toBeCloseTo(STAMINA_S - 20);
    expect(run(undefined, STAMINA_S / 2 + 1, StaminaUse.SPRINTING).events).toContain(StaminaEvent.OUT);
  });

  it('starts full', () => {
    const s = newStamina();
    expect(s.leftS).toBe(STAMINA_S);
    expect(s.maxS).toBe(STAMINA_S);
    expect(staminaShare(s)).toBe(1);
  });

  it('lasts 90 m of strokes, so the first warning comes 36 m out', () => {
    const SWIM_MS = 1.5; // player.ts
    expect(STAMINA_S * SWIM_MS).toBe(90);
    expect(STAMINA_S * (1 - TIRED_SHARE) * SWIM_MS).toBeCloseTo(36);
  });

  it('runs down a second a second while you stroke, and slower while you tread', () => {
    expect(run(undefined, 10, StaminaUse.STROKING).s.leftS).toBeCloseTo(STAMINA_S - 10);
    expect(run(undefined, 10, StaminaUse.TREADING).s.leftS).toBeCloseTo(STAMINA_S - 10 * TREAD_SHARE);
  });

  it('warns once at 60%, once again near the end, and runs out at the end, once', () => {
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

  it('warns first at 60%, leaving the way back and a fifth to spare after a straight swim out', () => {
    expect(TIRED_SHARE).toBe(0.6);
    const s = newStamina();
    expect(run(s, STAMINA_S * 0.39, StaminaUse.STROKING).events).toEqual([]);
    expect(run(s, STAMINA_S * 0.02, StaminaUse.STROKING).events).toEqual([StaminaEvent.TIRED]);
  });

  it('warns once a swim: a moment in the shallows lifts it past the mark, but only full again warns again', () => {
    const s = newStamina();
    run(s, STAMINA_S * 0.85, StaminaUse.STROKING); // past both warnings
    run(s, STAMINA_S * 0.1, StaminaUse.WADING); // back over both marks, short of full
    expect(staminaShare(s)).toBeGreaterThan(TIRED_SHARE);
    expect(run(s, STAMINA_S * 0.5, StaminaUse.STROKING).events).toEqual([]);
    run(s, STAMINA_S, StaminaUse.DRY);
    expect(run(s, STAMINA_S * 0.85, StaminaUse.STROKING).events).toEqual([StaminaEvent.TIRED, StaminaEvent.SPENT]);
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
