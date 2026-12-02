import { describe, expect, it } from 'vitest';
import { copyText } from '../../../../src/game/sim/copy-text';

describe('copyText', () => {
  it('writes the text and says it worked', async () => {
    const written: string[] = [];
    const clipboard = {
      writeText: async (text: string) => {
        written.push(text);
      },
    };
    expect(await copyText(clipboard, 'a line')).toBe(true);
    expect(written).toEqual(['a line']);
  });

  it('says it failed where there is no clipboard', async () => {
    expect(await copyText(undefined, 'a line')).toBe(false);
  });

  it('says it failed when the browser refuses the write', async () => {
    const clipboard = { writeText: () => Promise.reject(new Error('NotAllowedError')) };
    expect(await copyText(clipboard, 'a line')).toBe(false);
  });
});
