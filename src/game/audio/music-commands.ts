// The console's way to the music (#1749): `music` lists the pieces, plays one in the music slot as the console's own,
// plays a sting, changes the tempo from the next bar, and stops what the console started. A mode that asked for its
// music keeps it: `music stop` stops only the console's.
import { choice, command, group, num, word } from '#game/command-args';
import { type Commands, refuse } from '#game/commands';
import type { Piece } from '#game/sim/sounds/music';
import type { MusicPlayer } from './music';

/** Who the music slot is playing for when the console asked. */
const CONSOLE_OWNER = 'console';
const BPM_MIN = 20;
const BPM_MAX = 300;

/** Why `music` refused, for code that matches on it. */
export const MUSIC_REFUSAL = {
  /** nothing plays, or not for the console */
  NOT_PLAYING: 'not-playing',
  /** the piece has no sting by that name */
  NO_STING: 'no-sting',
} as const;

/** Adds `music`, with `list`, `play`, `sting`, `tempo` and `stop` under it. */
export function registerMusicCommands(
  commands: Pick<Commands, 'register'>,
  pieces: Readonly<Record<string, Piece>>,
  music: Pick<MusicPlayer, 'play' | 'stop' | 'sting' | 'setTempo'>,
): void {
  const piece = () => choice('piece', () => Object.keys(pieces));
  const list = () =>
    Object.values(pieces)
      .map(({ id, bpm, stings }) => {
        const names = Object.keys(stings);
        return `${id}: ${bpm} bpm${names.length ? `, stings ${names.join(', ')}` : ''}`;
      })
      .join('\n');

  commands.register(
    'music',
    group({
      help: 'play a piece of music, a sting, or change its tempo',
      details:
        'The game has one music slot (src/game/audio/music.ts): the last to ask for it plays, and only who asked ' +
        'stops it. A piece is notes as data (src/game/sim/sounds/music.ts) played on the music bus, as loud as the ' +
        'Music setting.',
      examples: ['music', 'music play scale', 'music tempo 160', 'music sting scale end', 'music stop'],
      subcommands: {
        list: command({ help: 'every piece, its tempo and its stings', args: [], run: list }),
        play: command({
          help: 'play a piece from its start, in place of what plays',
          args: [piece()],
          run: ({ piece: id }) => {
            music.play(id, CONSOLE_OWNER);
            return `Playing ${id}.`;
          },
        }),
        sting: command({
          help: 'play one of a piece’s stings once, in place of what plays',
          args: [piece(), word('sting')],
          run: ({ piece: id, sting }) =>
            music.sting(id, sting)
              ? `Playing ${id}’s ${sting}.`
              : refuse(MUSIC_REFUSAL.NO_STING, `${id} has no sting called ${sting}.`),
        }),
        tempo: command({
          help: 'change the tempo of what plays, from its next bar',
          args: [num('bpm', { min: BPM_MIN, max: BPM_MAX })],
          run: ({ bpm }) =>
            music.setTempo(bpm)
              ? `${bpm} bpm from the next bar.`
              : refuse(MUSIC_REFUSAL.NOT_PLAYING, 'No music plays.'),
        }),
        stop: command({
          help: 'stop the music the console started',
          args: [],
          run: () =>
            music.stop(CONSOLE_OWNER)
              ? 'Music stopped.'
              : refuse(MUSIC_REFUSAL.NOT_PLAYING, 'No music plays for the console.'),
        }),
      },
      args: [],
      run: list,
    }),
  );
}
