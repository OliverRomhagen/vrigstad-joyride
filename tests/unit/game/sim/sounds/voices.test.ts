import { describe, expect, it } from 'vitest';
import { PRIORITY, type Priority } from '#game/sim/sounds/patch';
import { admit, type VoiceRequest, type VoiceSlot } from '#game/sim/sounds/voices';

const slot = (id: number, sound: string, priority: Priority, more: Partial<VoiceSlot> = {}): VoiceSlot => ({
  id,
  sound,
  priority,
  isLoop: false,
  distanceM: 0,
  startedS: id, // started in the order of their ids
  ...more,
});
const ask = (sound: string, priority: Priority, more: Partial<VoiceRequest> = {}): VoiceRequest => ({
  sound,
  mix: { maxVoices: 8, priority },
  nowS: 100,
  ...more,
});

describe('admit', () => {
  it('starts a sound when there is room, and stops nothing', () => {
    expect(admit([slot(1, 'engine', PRIORITY.OWN_ACTION)], ask('click', PRIORITY.AMBIENT), 2)).toEqual({
      admitted: true,
      stop: [],
    });
    expect(admit([], ask('click', PRIORITY.AMBIENT), 0)).toEqual({ admitted: false, stop: [] }); // no voices at all
  });

  it('refuses a sound inside its own cooldown', () => {
    const click = (lastStartedS?: number) =>
      ask('click', PRIORITY.AMBIENT, {
        mix: { maxVoices: 8, priority: PRIORITY.AMBIENT, cooldownS: 0.5 },
        lastStartedS,
      });
    expect(admit([], click(99.8), 4).admitted).toBe(false);
    expect(admit([], click(99.5), 4).admitted).toBe(true); // the cooldown is over at its end
    expect(admit([], click(), 4).admitted).toBe(true); // never played
  });

  it('refuses a sound placed farther away than its range, which nobody would hear', () => {
    const crash = (distanceM: number) =>
      ask('crash', PRIORITY.OWN_ACTION, {
        mix: { maxVoices: 3, priority: PRIORITY.OWN_ACTION, positional: true, maxM: 150 },
        distanceM,
      });
    expect(admit([], crash(150), 8).admitted).toBe(true);
    expect(admit([], crash(400), 8).admitted).toBe(false);
    // a flat sound has no distance to be too far at
    expect(
      admit(
        [],
        ask('click', PRIORITY.AMBIENT, { mix: { maxVoices: 2, priority: PRIORITY.AMBIENT, maxM: 10 }, distanceM: 50 }),
        8,
      ).admitted,
    ).toBe(true);
  });

  it('stops the oldest of a sound’s own voices when it has as many as its mix allows', () => {
    const playing = [
      slot(1, 'pop', PRIORITY.WORLD),
      slot(2, 'pop', PRIORITY.WORLD),
      slot(3, 'engine', PRIORITY.OWN_ACTION),
      slot(4, 'pop', PRIORITY.WORLD),
    ];
    const pop = (maxVoices: number) => ask('pop', PRIORITY.WORLD, { mix: { maxVoices, priority: PRIORITY.WORLD } });
    expect(admit(playing, pop(3), 16)).toEqual({ admitted: true, stop: [1] });
    expect(admit(playing, pop(1), 16)).toEqual({ admitted: true, stop: [1, 2, 4] });
    expect(admit(playing, pop(4), 16)).toEqual({ admitted: true, stop: [] });
  });

  it('makes room among its own with one fading out before an older one that still plays', () => {
    // two sirens sounding, the oldest first, and one winding down (a loop told to stop counts as a one-shot)
    const playing = [
      slot(1, 'siren', PRIORITY.WARNING, { isLoop: true }),
      slot(2, 'siren', PRIORITY.WARNING, { isLoop: true }),
      slot(3, 'siren', PRIORITY.WARNING),
    ];
    const siren = ask('siren', PRIORITY.WARNING, { isLoop: true, mix: { maxVoices: 3, priority: PRIORITY.WARNING } });
    expect(admit(playing, siren, 16)).toEqual({ admitted: true, stop: [3] });
  });

  it('with the budget full, stops the voice with the lowest priority', () => {
    const playing = [
      slot(1, 'siren', PRIORITY.WARNING),
      slot(2, 'pop', PRIORITY.WORLD),
      slot(3, 'engine', PRIORITY.OWN_ACTION),
    ];
    expect(admit(playing, ask('crash', PRIORITY.REWARD), 3)).toEqual({ admitted: true, stop: [2] });
  });

  it('refuses a sound that matters less than everything playing, and stops nothing for it', () => {
    const playing = [slot(1, 'siren', PRIORITY.WARNING), slot(2, 'engine', PRIORITY.OWN_ACTION)];
    expect(admit(playing, ask('click', PRIORITY.AMBIENT), 2)).toEqual({ admitted: false, stop: [] });
  });

  it('among equals, stops the most distant first, then the oldest', () => {
    const near = slot(1, 'siren', PRIORITY.WARNING, { distanceM: 40 });
    const far = slot(2, 'siren', PRIORITY.WARNING, { distanceM: 300 });
    expect(admit([near, far], ask('horn', PRIORITY.WARNING, { distanceM: 100 }), 2)).toEqual({
      admitted: true,
      stop: [2],
    });
    // the new one is the most distant of the three: it is the one that goes
    expect(admit([near, far], ask('horn', PRIORITY.WARNING, { distanceM: 350 }), 2)).toEqual({
      admitted: false,
      stop: [],
    });
    // flat sounds are all at 0: the oldest gives way to the new
    expect(admit([slot(1, 'a', PRIORITY.WORLD), slot(2, 'b', PRIORITY.WORLD)], ask('c', PRIORITY.WORLD), 2)).toEqual({
      admitted: true,
      stop: [1],
    });
  });

  it('counts a voice stopped for the sound’s own limit as room in the budget', () => {
    const playing = [slot(1, 'pop', PRIORITY.WORLD), slot(2, 'siren', PRIORITY.WARNING)];
    expect(admit(playing, ask('pop', PRIORITY.WORLD, { mix: { maxVoices: 1, priority: PRIORITY.WORLD } }), 2)).toEqual({
      admitted: true,
      stop: [1],
    });
  });

  it('keeps a playing loop over a new sound of its own tier however far away the loop is: the rule is blind to distance', () => {
    const farLoop = slot(1, 'engine', PRIORITY.WORLD, { isLoop: true, distanceM: 140 });
    expect(admit([farLoop], ask('door', PRIORITY.WORLD, { distanceM: 1 }), 1)).toEqual({ admitted: false, stop: [] });
  });

  it('keeps a playing loop over a new sound of its own tier, and stops a one-shot of that tier first', () => {
    const engine = slot(1, 'engine', PRIORITY.OWN_ACTION, { isLoop: true, distanceM: 2 });
    const crash = slot(2, 'crash', PRIORITY.OWN_ACTION, { distanceM: 2 });
    // the engine is the oldest and as near: without the rule it would be the one to go
    expect(admit([engine, crash], ask('door', PRIORITY.OWN_ACTION, { distanceM: 2 }), 2)).toEqual({
      admitted: true,
      stop: [2],
    });
    // two loops of one tier don't take each other's voice, so they can't cut each other in turn
    const tyres = (distanceM: number) => ask('tyres', PRIORITY.OWN_ACTION, { distanceM, isLoop: true });
    expect(admit([engine], tyres(1), 1)).toEqual({ admitted: false, stop: [] });
    expect(admit([engine], tyres(300), 1)).toEqual({ admitted: false, stop: [] });
    // a higher tier still takes it
    expect(admit([engine], ask('siren', PRIORITY.WARNING), 1)).toEqual({ admitted: true, stop: [1] });
  });

  it('gives a new loop the voice of a one-shot of its tier, however near the one-shot is', () => {
    const door = slot(1, 'door', PRIORITY.OWN_ACTION, { distanceM: 2 });
    const crash = slot(2, 'crash', PRIORITY.OWN_ACTION, { distanceM: 3 });
    const engine = ask('engine', PRIORITY.OWN_ACTION, { distanceM: 12, isLoop: true });
    expect(admit([door, crash], engine, 2)).toEqual({ admitted: true, stop: [2] });
    // a one-shot as far away doesn't: it is the farther, so it is the one that goes
    expect(admit([door, crash], ask('thud', PRIORITY.OWN_ACTION, { distanceM: 12 }), 2)).toEqual({
      admitted: false,
      stop: [],
    });
    // nor does a loop of a lower tier
    expect(admit([door], ask('wading', PRIORITY.WORLD, { isLoop: true }), 1)).toEqual({ admitted: false, stop: [] });
  });

  it('ranks a priority that is no tier below every tier, so it gives way rather than taking any voice', () => {
    const old = 5 as unknown as Priority; // a number saved before the tiers, from a patch that skipped checkPatch
    const playing = [slot(1, 'old', old), slot(2, 'wind', PRIORITY.AMBIENT)];
    expect(admit(playing, ask('click', PRIORITY.AMBIENT), 2)).toEqual({ admitted: true, stop: [1] });
    expect(admit([slot(1, 'siren', PRIORITY.WARNING)], ask('old', old), 1)).toEqual({ admitted: false, stop: [] });
  });
});
