import { describe, expect, it } from 'vitest';
import { parseArgs } from '../../../tools/measure-sounds-args';

describe('sound:measure takes how long to render its loops', () => {
  it('leaves the length to the tool when none is asked', () => {
    expect(parseArgs(['engine-volvo:revs=1', 'tyres'])).toEqual({
      seconds: undefined,
      sounds: ['engine-volvo:revs=1', 'tyres'],
    });
  });

  it('takes --seconds anywhere in the run, for every loop in it', () => {
    expect(parseArgs(['ambience-lake', '--seconds', '60', 'tyres'])).toEqual({
      seconds: 60,
      sounds: ['ambience-lake', 'tyres'],
    });
    expect(parseArgs(['--seconds', '2.5', 'tyres']).seconds).toBe(2.5);
  });

  it.each([[[]], [['abc']], [['0']], [['-3']], [['Infinity']], [['0.1']]])(
    'rejects a length that leaves nothing to measure: %j',
    rest => {
      expect(() => parseArgs(['tyres', '--seconds', ...rest])).toThrow(/--seconds wants a number of seconds over 0.2/);
    },
  );
});
