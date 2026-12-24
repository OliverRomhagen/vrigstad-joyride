// The console's way to the sounds (#580, docs/plans/audio.md): `sound` lists them, plays one, shows and changes its
// knobs while it plays, gives the changed patch back as code, and puts it back. The first of the studio's steps: a
// panel would run these same commands. Building a patch (adding modules and wires) isn't here yet.
import { choice, command, group, num, optional, word } from '#game/command-args';
import { type Commands, refuse } from '#game/commands';
import type { SoundBank } from '#game/sim/sounds/bank';
import { GAME_INPUT, KNOB, type Knob, MODULE_KINDS } from '#game/sim/sounds/kinds';
import type { Patch } from '#game/sim/sounds/patch';
import { knobValue } from '#game/sim/sounds/play';
import type { SoundPlayer } from './player';
import type { InputShares } from './voice';

/** How long `sound play` lets a loop run when no time is given (s). */
const LOOP_PLAY_S = 3;
const LOOP_PLAY_MAX_S = 60;
/**
 * A sound played from the console has no car to follow and no hit behind it: every input sits in the middle, so a
 * crash is a middling one, and the tyres are on a road.
 */
const MIDDLE: InputShares = {
  ...Object.fromEntries(Object.values(GAME_INPUT).map(input => [input, 0.5])),
  [GAME_INPUT.SPARK]: 0,
  [GAME_INPUT.STARTER]: 0, // an engine running, not being started
  [GAME_INPUT.KICK]: 0, // nor kicked by a boost: held, the kick is a thump that never stops
  [GAME_INPUT.YELP]: 0, // a siren wailing, not half yelping
  [GAME_INPUT.HARD]: 1,
  [GAME_INPUT.GRAVEL]: 0,
  [GAME_INPUT.GRASS]: 0,
};

/** Why `sound` refused, for code that matches on it. */
export const SOUND_REFUSAL = {
  /** the player wouldn't start it: sound is off or not unlocked yet, or the voices are full */
  NOT_PLAYED: 'not-played',
  /** the patch can't be played with that value */
  BAD_VALUE: 'bad-value',
} as const;

const KNOBS: readonly string[] = Object.values(KNOB);

// each module on a line, with its knobs as they are typed in `sound set`
function knobLines(patch: Patch): string[] {
  return Object.entries(patch.modules).map(([name, mod]) => {
    const knobs = Object.entries(MODULE_KINDS[mod.kind].knobs).map(([knob, spec]) =>
      `${knob} ${knobValue(mod, knob as Knob)} ${spec.unit}`.trimEnd(),
    );
    return `${name} (${mod.kind})${knobs.length ? ': ' + knobs.join(', ') : ''}`;
  });
}

/** Adds `sound`, with `list`, `play`, `show`, `set`, `copy` and `reset` under it. */
export function registerSoundCommands(
  commands: Pick<Commands, 'register'>,
  bank: SoundBank,
  player: Pick<SoundPlayer, 'play' | 'setKnob'>,
): void {
  const sound = () => choice('sound', () => bank.ids);
  const list = () =>
    bank.ids
      .map(id => {
        const { isLoop, mix } = bank.patches[id];
        return `${id}: ${isLoop ? 'a loop' : 'a one-shot'} on ${mix.bus}${bank.isChanged(id) ? ', changed' : ''}`;
      })
      .join('\n');

  commands.register(
    'sound',
    group({
      help: 'list the sounds, play one, and change its knobs while it plays',
      details:
        'A sound is a patch: modules joined by wires (docs/plans/audio.md). `sound show` lists a sound’s modules and ' +
        'their knobs, `sound set` changes one, heard at once in what is playing and in every play after, and `sound ' +
        'copy` gives the changed patch to paste into src/game/sim/sounds/. Changes last until the page reloads.',
      examples: [
        'sound',
        'sound play click',
        'sound play engine-volvo 5',
        'sound show click',
        'sound set click tone.frequency-hz 900',
        'sound copy click',
        'sound reset',
      ],
      subcommands: {
        list: command({ help: 'every sound, with its bus', args: [], run: list }),
        play: command({
          help: 'play a sound, its inputs in the middle; a loop for a few seconds',
          args: [sound(), optional(num('seconds', { min: 0.1, max: LOOP_PLAY_MAX_S }))],
          run: ({ sound: id, seconds = LOOP_PLAY_S }) => {
            const { isLoop } = bank.patches[id];
            const playing = player.play(id, MIDDLE);
            if (!playing)
              return refuse(
                SOUND_REFUSAL.NOT_PLAYED,
                `${id} didn’t play: sound is off, the game hasn’t started, or the voices are full.`,
              );
            if (!isLoop) return `Playing ${id}.`;
            setTimeout(() => playing.stop(), seconds * 1000);
            return `Playing ${id} for ${seconds} s.`;
          },
        }),
        show: command({
          help: 'a sound’s modules and their knobs, as `sound set` names them',
          args: [sound()],
          run: ({ sound: id }) => knobLines(bank.patches[id]).join('\n'),
        }),
        set: command({
          help: 'change one knob: sound set click tone.frequency-hz 900',
          args: [sound(), word('module.knob'), num('value')],
          run: ({ sound: id, 'module.knob': path, value }) => {
            const dot = path.lastIndexOf('.');
            const module = path.slice(0, dot);
            const knob = path.slice(dot + 1);
            if (dot < 1 || !KNOBS.includes(knob))
              return refuse(
                SOUND_REFUSAL.BAD_VALUE,
                `Name the knob as module.knob, as \`sound show ${id}\` lists them.`,
              );
            const problems = bank.set(id, module, knob as Knob, value);
            if (problems.length) return refuse(SOUND_REFUSAL.BAD_VALUE, problems.join('\n'));
            const live = player.setKnob(id, module, knob as Knob, value);
            return `${id} ${path} is ${value}.${live ? '' : ' Heard from its next play.'}`;
          },
        }),
        copy: command({
          help: 'the sound as it is now, as a patch to paste into the code',
          args: [sound()],
          run: ({ sound: id }) => JSON.stringify(bank.patches[id], null, 2),
        }),
        reset: command({
          help: 'put a sound back as the code has it, or every sound',
          args: [optional(sound())],
          run: ({ sound: id }) => {
            bank.reset(id);
            return id ? `${id} is as the code has it.` : 'Every sound is as the code has it.';
          },
        }),
      },
      args: [],
      run: list,
    }),
  );
}
