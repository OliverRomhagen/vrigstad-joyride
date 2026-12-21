// The console's `play-as` (#1872): who you play as, with ?lab=characters. The character is read once, at page load, as
// the lab flags are, so picking another loads the page again, where you stand: the character builder's Characters tab
// runs this command, as the menu's Lab tab runs `lab on`. No DOM here: the page hands in how to reload as someone.
import { choice, command } from './command-args';
import { type Commands, reloading } from './commands';
import { PLAYABLE_ORDER, PLAYABLES, type Playable } from './sim/playable';

export interface PlayAsDeps {
  /** who this page load plays as */
  playingAs: Playable;
  /** loads the page again as them, where you stand */
  reloadAs(who: Playable): void;
}

/** Adds `play-as <character>`, which a player may run: the picker's switch, typed. */
export function registerPlayAs(commands: Pick<Commands, 'register'>, deps: PlayAsDeps): void {
  commands.register(
    'play-as',
    command({
      help: 'play as another character, and load the page again',
      details:
        'You start again where you stand, on foot: the car, your money and the stars are as at a new start. `you` plays you, in the look the character builder gives you.',
      examples: ['play-as conny', 'play-as you'],
      access: 'player',
      args: [choice('character', PLAYABLE_ORDER)],
      run: ({ character }) => {
        const { name } = PLAYABLES[character];
        if (character === deps.playingAs) return `You already play as ${name}.`;
        deps.reloadAs(character);
        return reloading(`Playing as ${name}. Loading the page again…`);
      },
    }),
  );
}
