import { describe, expect, it } from 'vitest';
import { eachKick, type KickTrack, kickTrack } from '#game/sim/bass-cannon';
import { conePush } from '#game/sim/shots';
import { SOUND } from '#game/sim/sounds/library';
import { definePiece } from '#game/sim/sounds/music';

const KICK = 'kick';
// one bar of 4/4, kicks on its first three beats
const piece = definePiece({
  id: 'dunk',
  bpm: 150,
  swing: 0,
  beatsPerBar: 4,
  loopBars: 1,
  voices: { kick: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 }, lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 } },
  tracks: [
    { voice: KICK, notes: [0, 1, 2].map(b => [b, 33, 0.25] as const) },
    { voice: 'lead', notes: [[0.5, 69, 0.25]] },
  ],
  stings: {},
});

describe('the bass cannon (#2136)', () => {
  it("fires on its piece's kicks only, the loop's first a drop", () => {
    const track: KickTrack = kickTrack(piece, KICK);
    expect(track.beats).toEqual([0, 1, 2]);
    const kicks: [number, boolean][] = [];
    eachKick(track, 0.5, 4.5, (beat, isDrop) => kicks.push([beat, isDrop]));
    expect(kicks).toEqual([
      [1, false],
      [2, false],
      [4, true],
    ]);
  });

  it('reaches what stands in its cone, hardest at the tip, and pushes it away', () => {
    const out = { dx: 0, dz: 0 };
    // a cone south (+z) from the origin, 10 m long, 0.5 rad either side
    expect(conePush(0, 0, Math.PI, 10, 0.5, 0, 1, out)).toBeCloseTo(0.94);
    expect(out.dz).toBeCloseTo(1);
    expect(conePush(0, 0, Math.PI, 10, 0.5, 0, 10, out)).toBeCloseTo(0.4);
    expect(conePush(0, 0, Math.PI, 10, 0.5, 0, 10.5, out)).toBe(0); // past its end
    expect(conePush(0, 0, Math.PI, 10, 0.5, 5, 5, out)).toBe(0); // outside its opening
    expect(conePush(0, 0, Math.PI, 10, 0.5, 0, -3, out)).toBe(0); // behind it
  });
});
