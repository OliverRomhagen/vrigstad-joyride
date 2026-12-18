import { describe, expect, it } from 'vitest';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
// the studio's Copy as code (docs/plans/audio-studio): what it writes is pasted into src/game/sim/sounds/
// @ts-expect-error: the studio is plain JavaScript, with no types to read
import { patchCode } from '../../../../../docs/plans/audio-studio/logic.js';

describe('the studio’s Copy as code', () => {
  it('writes an oscillator’s firing pattern as a list', () => {
    const code: string = patchCode(SOUNDS[SOUND.ENGINE_IMPALA], SOUND.ENGINE_IMPALA);
    expect(code).toContain('pattern: [1, 0.72, 0.72, 1, 0.72, 1, 1, 0.72]');
  });
});
