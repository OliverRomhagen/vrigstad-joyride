import { describe, expect, it } from 'vitest';
import { MUSIC_REFUSAL, registerMusicCommands } from '#game/audio/music-commands';
import { Commands } from '#game/commands';
import { PIECE, PIECES, SCALE_STING } from '#game/sim/sounds/music';

// the console over the game's pieces and a stub music slot that remembers what it was asked
function console_() {
  const asked: string[] = [];
  let owner: string | null = null;
  const music = {
    play: (id: string, by: string) => {
      asked.push(`play ${id}`);
      owner = by;
      return true;
    },
    stop: (by: string) => {
      const stopped = owner === by;
      if (stopped) owner = null;
      return stopped;
    },
    sting: (id: string, name: string) => Object.hasOwn(PIECES[id].stings, name),
    setTempo: (bpm: number) => {
      asked.push(`tempo ${bpm}`);
      return owner !== null;
    },
  };
  const c = new Commands();
  registerMusicCommands(c, PIECES, music);
  return { c, asked };
}

describe('music command', () => {
  it('lists the pieces with their tempo and stings', () => {
    expect(console_().c.run('music')).toBe(
      `${PIECE.SCALE}: 120 bpm, stings ${SCALE_STING}\n${PIECE.RANGE_SCHOTTIS}: 132 bpm, stings start, end, record\n${PIECE.EPA_DUNK}: 150 bpm`,
    );
  });

  it('plays a piece as the console’s, changes its tempo, and stops only what the console started', () => {
    const { c, asked } = console_();
    expect(c.execute('music tempo 140')).toMatchObject({ ok: false, code: MUSIC_REFUSAL.NOT_PLAYING });
    expect(c.execute('music stop')).toMatchObject({ ok: false, code: MUSIC_REFUSAL.NOT_PLAYING });
    expect(c.run(`music play ${PIECE.SCALE}`)).toBe(`Playing ${PIECE.SCALE}.`);
    expect(c.run('music tempo 140')).toBe('140 bpm from the next bar.');
    expect(c.run('music stop')).toBe('Music stopped.');
    expect(asked).toEqual(['tempo 140', `play ${PIECE.SCALE}`, 'tempo 140']);
  });

  it('plays a sting the piece has, and refuses one it hasn’t', () => {
    const { c } = console_();
    expect(c.run(`music sting ${PIECE.SCALE} ${SCALE_STING}`)).toBe(`Playing ${PIECE.SCALE}’s ${SCALE_STING}.`);
    expect(c.execute(`music sting ${PIECE.SCALE} encore`)).toMatchObject({ ok: false, code: MUSIC_REFUSAL.NO_STING });
  });
});
