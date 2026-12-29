// ?lab=horses (#97): the paddock's horses as the game meets them. Makes the herd (sim/horses.ts), and adds what E does
// by a horse, over the fence: an interaction for the prompt and the `pet-horse` command it runs, which the console runs
// too. Loaded with import() behind the lab's gate in main.ts, which draws the herd (render/horse-meshes.ts) and steps it.

import { makeRnd } from '#world/random';
import { command } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction } from './interactions';
import { type Horse, HorseHerd } from './sim/horses';

type Point = { x: number; z: number };

/** What the horses read from the rest of the game. */
export interface HorsesLabDeps {
  /** where you stand on foot, outside a house: null while you ride or drive */
  you(): Point | null;
  commands: Pick<Commands, 'register'>;
  interactions: { add(...items: Interaction[]): void };
  toast(msg: string, secs?: number): void;
  /** why nobody can pet now, if so: before Start, knocked flat, up on a roof, a menu open (Actions.refusal) */
  refusal(): Outcome | undefined;
}

/** The command E runs by a horse, which the console runs too. */
const PET_HORSE = 'pet-horse';

// what a pet sounds like and what you say to the horse, {name} the name it has in the stable (from the writer agent, as Bulten's PET_LINES)
const PET_LINES = [
  '”*frustar*”\n”Lugn, {name}. Ja har inga äpplen mä mä.”',
  '”Hnnhhh-hhh!”\n”Ja, du ä en fin en, du, {name}.”',
  '”*puffar mä mulen*”\n”Hörru {name}, dä ä ingen havre i fickan.”',
  '”*stampar*”\n”Klia på halsen? Där ja, {name}.”',
];
const PET_TOAST_S = 3;

/** The paddock's herd, and E by a horse. */
export class HorsesLab {
  readonly herd: HorseHerd;
  private readonly g: HorsesLabDeps;
  private readonly rnd = makeRnd(971); // the lines' own stream, apart from the herd's

  constructor(g: HorsesLabDeps) {
    this.g = g;
    this.herd = new HorseHerd({ you: g.you });
    g.commands.register(
      PET_HORSE,
      command({
        help: 'pet the horse in reach, over the paddock’s fence',
        details: 'What E does beside a horse (lab horses).',
        examples: [PET_HORSE],
        access: 'player',
        args: [],
        run: () => {
          const no = g.refusal();
          if (no) return no;
          const k = this.near();
          if (!k) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'No horse is in reach.');
          this.pet(k);
          return 'You pet ' + k.name + '.';
        },
      }),
    );
    g.interactions.add({
      rank: INTERACTION_RANK.HORSE,
      reaches: true,
      offer: () => {
        const k = this.near();
        return k ? { label: 'Pet ' + k.name, run: PET_HORSE } : null;
      },
    });
  }

  /** Each of the game's steps. */
  step = (dt: number) => this.herd.update(dt);

  private near(): Horse | null {
    const you = this.g.you();
    return you ? this.herd.petTarget(you) : null;
  }

  private pet(k: Horse) {
    this.herd.pet(k);
    const line = PET_LINES[Math.floor(this.rnd() * PET_LINES.length)]!;
    this.g.toast(line.replaceAll('{name}', k.barnName), PET_TOAST_S);
  }
}
