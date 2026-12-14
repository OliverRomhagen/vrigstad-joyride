import { describe, expect, it } from 'vitest';
import { admit, type VoiceRequest, type VoiceSlot } from '#game/sim/sounds/voices';

const slot = (id: number, sound: string, priority: number, more: Partial<VoiceSlot> = {}): VoiceSlot => ({
  id,
  sound,
  priority,
  distanceM: 0,
  startedS: id, // started in the order of their ids
  ...more,
});
const ask = (sound: string, priority: number, more: Partial<VoiceRequest> = {}): VoiceRequest => ({
  sound,
  mix: { maxVoices: 8, priority },
  nowS: 100,
  ...more,
});

describe('admit', () => {
  it('starts a sound when there is room, and stops nothing', () => {
    expect(admit([slot(1, 'engine', 5)], ask('click', 1), 2)).toEqual({ admitted: true, stop: [] });
    expect(admit([], ask('click', 1), 0)).toEqual({ admitted: false, stop: [] }); // no voices at all
  });

  it('refuses a sound inside its own cooldown', () => {
    const click = (lastStartedS?: number) =>
      ask('click', 1, { mix: { maxVoices: 8, priority: 1, cooldownS: 0.5 }, lastStartedS });
    expect(admit([], click(99.8), 4).admitted).toBe(false);
    expect(admit([], click(99.5), 4).admitted).toBe(true); // the cooldown is over at its end
    expect(admit([], click(), 4).admitted).toBe(true); // never played
  });

  it('refuses a sound placed farther away than its range, which nobody would hear', () => {
    const crash = (distanceM: number) =>
      ask('crash', 7, { mix: { maxVoices: 3, priority: 7, positional: true, maxM: 150 }, distanceM });
    expect(admit([], crash(150), 8).admitted).toBe(true);
    expect(admit([], crash(400), 8).admitted).toBe(false);
    // a flat sound has no distance to be too far at
    expect(
      admit([], ask('click', 1, { mix: { maxVoices: 2, priority: 1, maxM: 10 }, distanceM: 50 }), 8).admitted,
    ).toBe(true);
  });

  it('stops the oldest of a sound’s own voices when it has as many as its mix allows', () => {
    const playing = [slot(1, 'pop', 3), slot(2, 'pop', 3), slot(3, 'engine', 5), slot(4, 'pop', 3)];
    const pop = (maxVoices: number) => ask('pop', 3, { mix: { maxVoices, priority: 3 } });
    expect(admit(playing, pop(3), 16)).toEqual({ admitted: true, stop: [1] });
    expect(admit(playing, pop(1), 16)).toEqual({ admitted: true, stop: [1, 2, 4] });
    expect(admit(playing, pop(4), 16)).toEqual({ admitted: true, stop: [] });
  });

  it('with the budget full, stops the voice with the lowest priority', () => {
    const playing = [slot(1, 'siren', 9), slot(2, 'pop', 3), slot(3, 'engine', 5)];
    expect(admit(playing, ask('crash', 7), 3)).toEqual({ admitted: true, stop: [2] });
  });

  it('refuses a sound that matters less than everything playing, and stops nothing for it', () => {
    const playing = [slot(1, 'siren', 9), slot(2, 'engine', 5)];
    expect(admit(playing, ask('click', 1), 2)).toEqual({ admitted: false, stop: [] });
  });

  it('among equals, stops the most distant first, then the oldest', () => {
    const near = slot(1, 'siren', 9, { distanceM: 40 });
    const far = slot(2, 'siren', 9, { distanceM: 300 });
    expect(admit([near, far], ask('horn', 9, { distanceM: 100 }), 2)).toEqual({ admitted: true, stop: [2] });
    // the new one is the most distant of the three: it is the one that goes
    expect(admit([near, far], ask('horn', 9, { distanceM: 350 }), 2)).toEqual({ admitted: false, stop: [] });
    // flat sounds are all at 0: the oldest gives way to the new
    expect(admit([slot(1, 'a', 4), slot(2, 'b', 4)], ask('c', 4), 2)).toEqual({ admitted: true, stop: [1] });
  });

  it('counts a voice stopped for the sound’s own limit as room in the budget', () => {
    const playing = [slot(1, 'pop', 3), slot(2, 'siren', 9)];
    expect(admit(playing, ask('pop', 3, { mix: { maxVoices: 1, priority: 3 } }), 2)).toEqual({
      admitted: true,
      stop: [1],
    });
  });
});
