import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import {
  CRASH_AGAIN_S,
  crashHardness,
  crashHeard,
  IMPACT,
  IMPACTS,
  type ImpactMember,
  impact,
  PART,
  personHardness,
  propHardness,
} from '#game/sim/sounds/impacts';
import { GAME_INPUT, KIND, KNOB, NOISE } from '#game/sim/sounds/kinds';
import { BUS, PRIORITY } from '#game/sim/sounds/patch';
import { knobValue, rollTake, settleInputs } from '#game/sim/sounds/play';

const MIX = { bus: BUS.EFFECTS, gainDb: 0, positional: true, maxVoices: 1, priority: PRIORITY.AMBIENT };

describe('the impact recipe', () => {
  it('makes every member a one-shot the checker passes', () => {
    for (const [name, patch] of Object.entries(IMPACTS)) {
      expect(checkPatch(patch), name).toEqual([]);
      expect(patch.isLoop).toBe(false);
    }
  });

  it('keeps the debris at 3300 Hz unless a member names its own, and gives the glass its fine grit', () => {
    const band = (member: ImpactMember) => {
      const mod = IMPACTS[member].modules[PART.DEBRIS_BAND];
      return mod?.kind === KIND.FILTER ? mod.cutoffHz : null;
    };
    expect(band(IMPACT.CAR)).toBe(3300);
    expect(band(IMPACT.GLASS)).toBe(5000);
  });

  it('bursts the glass unbroken, where a crunch without a crumple is gated', () => {
    expect(IMPACTS[IMPACT.GLASS].modules[PART.CRUMPLE]).toBeUndefined();
    expect(IMPACTS[IMPACT.TIN].modules[PART.CRUMPLE]).toBeDefined();
  });

  it('leaves out the layers a member doesn’t name', () => {
    const thud = { hz: 100, q: 1, colour: NOISE.BROWN, releaseS: 0.2, depth: { from: 0.5, to: 1 } };
    const thudOnly = impact({ thud, mix: MIX });
    expect(Object.keys(thudOnly.modules).sort()).toEqual(
      [PART.THUD, PART.THUD_AMP, PART.THUD_BAND, PART.THUD_HARD, PART.THUD_LEVEL].sort(),
    );
    expect(Object.keys(IMPACTS[IMPACT.CAR_GLASS].modules)).toContain(PART.GLASS_SUM);
    expect(Object.keys(IMPACTS[IMPACT.CAR].modules)).not.toContain(PART.GLASS_SUM); // no glass built for a crash that cracks none
    expect(Object.keys(IMPACTS[IMPACT.PERSON].modules)).not.toContain(PART.CRUNCH_LEVEL);
  });

  it('lets the hit’s hardness set the level of every layer it scales', () => {
    for (const m of Object.values(IMPACTS[IMPACT.CAR_GLASS].modules))
      if (m.kind === KIND.INPUT) expect(m.input).toBe(GAME_INPUT.IMPACT);
  });

  const tones = [PART.CLANG_1, PART.CLANG_2];
  const toneGroups = (member: ImpactMember) =>
    (IMPACTS[member].variation ?? []).filter(v => tones.includes(v.module as (typeof tones)[number])).map(v => v.group);
  const releases = (member: ImpactMember) =>
    [PART.CLANG_1_AMP, PART.CLANG_2_AMP].map(a => {
      const m = IMPACTS[member].modules[a];
      return m?.kind === KIND.ENVELOPE ? m.releaseS : 0;
    });

  it('rings a pole’s tones at its ratios, rolled together, the higher dying first', () => {
    expect(new Set(toneGroups(IMPACT.POLE)).size).toBe(1);
    const [low, high] = releases(IMPACT.POLE);
    expect(low).toBeGreaterThan(high);
  });

  it('rolls the crumple’s burst rate from play to play, though the hit sets it', () => {
    const rateOf = (roll: number) => {
      const take = rollTake(IMPACTS[IMPACT.CAR], () => roll);
      settleInputs(IMPACTS[IMPACT.CAR], take, { [GAME_INPUT.IMPACT]: 0.5 });
      return knobValue(take[PART.CRUMPLE_LFO], KNOB.RATE_HZ);
    };
    expect(rateOf(0)).toBeLessThan(rateOf(0.5));
    expect(rateOf(1)).toBeGreaterThan(rateOf(0.5));
  });

  it('crumples a car in bursts under the panel’s clang, its tones rolled together', () => {
    const { modules } = IMPACTS[IMPACT.CAR];
    for (const part of [PART.CRUMPLE_B, PART.CRACK_GATE, PART.DEBRIS_SCATTER, PART.CLANG_4])
      expect(modules[part]).toBeDefined();
    expect(modules[PART.RATTLE_LEVEL]).toBeUndefined(); // the debris in its place
    expect(new Set(toneGroups(IMPACT.CAR)).size).toBe(1);
    const [low, high] = releases(IMPACT.CAR);
    expect(low).toBeGreaterThan(high);
  });
});

describe('how hard a hit sounds', () => {
  it('rises from a soft knock to full, and stays inside 0 to 1', () => {
    expect(crashHardness(0)).toBe(0);
    expect(crashHardness(7)).toBeCloseTo(5 / 28); // where damage begins
    expect(crashHardness(30)).toBe(1);
    expect(crashHardness(80)).toBe(1);
    expect(personHardness(15 / 3.6)).toBeCloseTo(0); // the slowest car that knocks anyone over
    expect(personHardness(40)).toBe(1);
    expect(propHardness(10)).toBe(0.5);
  });
});

describe('which crashes are heard', () => {
  it('hears a car resting against something as nothing', () => {
    expect(crashHeard(undefined, 0, 1)).toBe(false);
    expect(crashHeard(undefined, 0, 5)).toBe(true);
  });

  it('keeps a scrape from sounding every step, but lets a harder hit through', () => {
    const last = { atS: 10, impactMs: 8 };
    expect(crashHeard(last, 10.1, 8)).toBe(false);
    expect(crashHeard(last, 10 + CRASH_AGAIN_S, 8)).toBe(true);
    expect(crashHeard(last, 10.1, 20)).toBe(true);
  });
});
