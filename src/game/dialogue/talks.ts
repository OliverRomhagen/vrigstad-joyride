// Talking to a named character (#719): the one conversation going on now, whoever it is with. E beside someone starts
// theirs (pastorn.ts for Pastorn); their line shows in their bubble, your answers on the menu plate, and `answer` (the
// number keys) gives one. A character is a `Talker`: their `Conversation` (data, dialogue/pastorn.ts) and who speaks
// it, so a second character needs a second conversation and a body, not a second runner. What they remember of you is
// yours, not theirs (memories.ts), by conversation id.
//
// Plain data and rules, no DOM: main.ts shows the answers on the menu plate.
import { choice, command, int, optional } from '#game/command-args';
import type { Commands, Outcome } from '#game/commands';
import { refuse } from '#game/commands';
import { INTERACTION_REFUSAL } from '#game/interactions';
import type { Speaker, Speech } from '#game/sim/speech';
import {
  ANSWERS_MAX,
  answerTalk,
  type Conversation,
  type Facts,
  openTalk,
  type TalkContext,
  type TalkStep,
} from './conversation';
import type { TalkMemories } from './memories';

/** the menu plate's kind while a conversation's answers show (menu.ts) */
export const TALK_MENU_KIND = 'talk';

/** the command an answer on the menu plate runs, and the two for what characters remember of you (#3129): not
 * subcommands of `talk`, which is what E does beside someone in the street */
export const TalkCommand = { ANSWER: 'answer', FORGET: 'talk-forget', FRESH: 'talk-fresh' } as const;

/** Why an answer wasn't given, by name (`outcome.code`), beside the sentence shown. */
export const TALK_REFUSAL = {
  /** the number is none of the answers showing */
  NO_SUCH_ANSWER: 'no-such-answer',
} as const;

/** how long a line with answers under it stays up (s): longer than anyone takes to choose, so the question is still
 * there while you read the answers, and finite, so a saying stays plain data. The talk's end hushes it. */
const OPEN_LINE_S = 600;

/** Someone you can talk to. */
export interface Talker {
  /** what they say and what you can answer */
  readonly conversation: Conversation;
  /** who says their lines, for the bubble over them */
  readonly speaker: Speaker;
  /** their name: the menu plate's title, and before their line in the console */
  readonly name: string;
  /** whether the conversation can go on: you are on foot and still near them. The menu plate closes it when not */
  stillHere(): boolean;
}

/** What the talks read from the rest of the game. */
export interface TalksDeps {
  /** what the game knows for a condition: night, your stars */
  facts: Facts;
  /** a seeded roll, 0 … 1, for which of a set of lines is said */
  roll(): number;
  /** what each character remembers of you, saved between visits */
  memories: Pick<TalkMemories, 'of' | 'keep' | 'forget' | 'fresh'>;
  speech: Pick<Speech, 'say' | 'hush'>;
  /** shows the answers you can give to `talk`, from `who` (the menu plate), or closes them with null */
  show(talk: TalkStep | null, who: Talker): void;
  /** whether the answers are still showing: a screen of the game's own can close them */
  showing(): boolean;
  /** runs a command line an answer runs (a sale, later an errand), as if typed */
  run(line: string): Outcome;
}

const nobody = () => refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'You aren’t talking to anyone.');

/** The conversation going on now, if any, and the `answer` command for every character's. */
export class Talks {
  private readonly g: TalksDeps;
  private who: Talker | null = null;
  private talk: TalkStep | null = null;

  constructor(g: TalksDeps) {
    this.g = g;
  }

  /** Whom you are talking to now, while their answers show; null when nobody. */
  get with(): Talker | null {
    return this.talk !== null && this.g.showing() ? this.who : null;
  }

  /** The node of the conversation you are at, or null when you aren't talking. */
  get node(): string | null {
    return this.with ? this.talk!.node : null;
  }

  /** One of the game's steps: a talk the plate closed from outside (Esc, walking away, a screen of the game's) ends. */
  update() {
    if (this.talk && !this.g.showing()) this.end();
  }

  private context(who: Talker): TalkContext {
    return { facts: this.g.facts, memory: this.g.memories.of(who.conversation.id), roll: this.g.roll };
  }

  // they say their line, and the answers show, the line up for as long as they do; with none to give it ends on their
  // line, said for its usual time, and with no line at all it ends in silence
  private reach(who: Talker, talk: TalkStep | null) {
    const open = !!talk?.answers.length;
    this.who = who;
    this.talk = open ? talk : null;
    if (talk) this.g.speech.say(who.speaker, talk.said, open ? { asked: true, secs: OPEN_LINE_S } : { asked: true });
    else this.g.speech.hush(who.speaker.kind, who.speaker.id);
    this.g.show(this.talk, who);
  }

  /** Starts a conversation with `who`, who must be in reach: they greet you, and the answers show. */
  start(who: Talker): string {
    if (this.talk) this.end(); // the one before, if a screen closed it this step
    const talk = openTalk(who.conversation, this.context(who));
    this.g.memories.keep(); // you have met
    this.reach(who, talk);
    return talk ? `${who.name}: ”${talk.said.sv}”` : `${who.name} says nothing.`;
  }

  /** You give answer `n` (1 for the first): what they say to it, or the end. */
  answer(n: number): string | Outcome {
    const who = this.with,
      talk = this.talk;
    if (!who || !talk) return nobody();
    const reply = answerTalk(who.conversation, talk, n - 1, this.context(who));
    if (!reply) return refuse(TALK_REFUSAL.NO_SUCH_ANSWER, `There is no answer ${n}.`);
    this.g.memories.keep(); // its flags, before its command runs
    const ran = reply.answer.run === undefined ? null : this.g.run(reply.answer.run);
    const next = reply.next(ran !== null && !ran.ok);
    this.reach(who, next);
    const you = 'You: ”' + reply.answer.line.sv + '”';
    return next ? `${you} ${who.name}: ”${next.said.sv}”` : you;
  }

  /** The conversation ends without a word: you said goodbye with Esc, walked away or got into a car. Their open line
   * goes with it. */
  end() {
    const who = this.talk ? this.who : null;
    this.talk = null;
    if (who) this.g.speech.hush(who.speaker.kind, who.speaker.id);
  }

  /** The player's `answer`, for whoever they are talking to, and `talk-forget` and `talk-fresh` for what the
   * characters of `conversations` remember of them. */
  registerCommands(commands: Pick<Commands, 'register'>, conversations: readonly string[]) {
    commands.register(
      TalkCommand.ANSWER,
      command({
        help: 'give an answer in a conversation',
        details: 'What the number keys do while a conversation’s answers show: answer 1 is the first.',
        examples: ['answer 1'],
        access: 'player',
        args: [int('n', { min: 1, max: ANSWERS_MAX })],
        run: ({ n }) => this.answer(n),
      }),
    );
    commands.register(
      TalkCommand.FORGET,
      command({
        help: 'make a character, or everyone, forget you, in what is saved too',
        examples: ['talk-forget', 'talk-forget pastorn'],
        args: [optional(choice('who', conversations))],
        run: ({ who }) => {
          const cleared = this.g.memories.forget(who);
          const line = who ? `${who} has forgotten you.` : 'Everyone has forgotten you.';
          return cleared ? line : `${line} Only for this visit: the save couldn’t be changed.`;
        },
      }),
    );
    commands.register(
      TalkCommand.FRESH,
      command({
        help: 'meet a character as a stranger for this visit; what is saved stays',
        examples: ['talk-fresh pastorn'],
        args: [choice('who', conversations)],
        run: ({ who }) => {
          this.g.memories.fresh(who);
          return `${who} takes you for a stranger until you load the page again.`;
        },
      }),
    );
  }
}
