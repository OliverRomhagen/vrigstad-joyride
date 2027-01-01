// A conversation with a named character (#719), as data: they say a line, you pick one of two or three answers, and
// the answer leads to their next line, runs a command (a sale, an errand) or ends it. What they say and which answers
// you get can depend on what holds now (`Condition`): whether you have met before, whether it is night, how wanted you
// are, or what an earlier answer of yours set. A second character is a second `Conversation`, data alone; the checker
// below (`conversationProblems`) finds a link to nowhere or a flag nobody declared before a player does.
//
// Plain data and functions: no DOM, no three.js. What is being talked about now (`Talk`) and what a character remembers
// of you (`TalkMemory`) are plain objects too, so they copy to a save or over the network.
import { type Line, pickLine } from './lines';

/** The most answers one line can have: as many as fit under it on a phone held upright, and as a key each (1–3). */
export const ANSWERS_MAX = 3;

/** What a condition can ask about. The game answers all but MET, which a conversation's memory answers itself. */
export const Fact = {
  /** you had talked to this character before this conversation: false all through the first, true from the next on */
  MET: 'met',
  /** it is dark: between dusk and dawn (true or false) */
  NIGHT: 'night',
  /** your wanted level now, 0–3 */
  STARS: 'stars',
} as const;
export type Fact = (typeof Fact)[keyof typeof Fact];

/** A fact's value: a flag, a count, or later a quest's state (`not-started`, `under-way`, `done`, #720). */
export type FactValue = boolean | number | string;

/**
 * When a line or an answer applies. Data, so a conversation is written without code:
 * - `{ fact, is }` holds when the fact has that value; `{ fact }` alone when it is true (or a number above 0);
 * - `{ fact, atLeast }` when the fact is a number at least that big;
 * - `{ flag }` when an earlier answer to this character set the flag (`sets`);
 * - `{ not }`, `{ all }` and `{ any }` combine the others.
 */
export type Condition =
  | { readonly fact: Fact; readonly is?: FactValue; readonly atLeast?: number }
  | { readonly flag: string }
  | { readonly not: Condition }
  | { readonly all: readonly Condition[] }
  | { readonly any: readonly Condition[] };

/** One version of a character's line: said when `when` holds, or always without it. A set of lines is picked from
 * with the conversation's roll, so a greeting heard every visit isn't the same each time. */
export interface Said {
  readonly when?: Condition;
  readonly line: Line | readonly Line[];
}

/** Where a conversation starts: at node `to`, when `when` holds, or always without it. */
export interface TalkOpening {
  readonly when?: Condition;
  readonly to: string;
}

/** One answer you can give. */
export interface Answer {
  /** what you say, in your own voice */
  readonly line: Line;
  /** offered only when this holds; always without it */
  readonly when?: Condition;
  /** flags this character remembers once you have said it, for a later `{ flag }` */
  readonly sets?: readonly string[];
  /** a command line to run when you say it (`buy korv`, later an errand), as if you had typed it in the console */
  readonly run?: string;
  /** the node it leads to; without one, saying it ends the conversation */
  readonly to?: string;
  /** the node it leads to instead when `run` was refused (no money for the sale); without one, the same `to` */
  readonly refusedTo?: string;
}

/** One step of a conversation: the character's line, then what you can answer. With no answer to give, it ends there. */
export interface TalkNode {
  /** the versions of the line, in order: the first whose `when` holds is said, so the last should have none */
  readonly says: readonly Said[];
  readonly answers: readonly Answer[];
}

/** A named character's conversation. */
export interface Conversation {
  /** names it, and starts every line id in it: `pastorn` for `pastorn.greet.first` */
  readonly id: string;
  /** the flags its answers set and its conditions read, each named once here */
  readonly flags?: readonly string[];
  /** where it starts, in order: the first whose `when` holds, so the last should have none */
  readonly opens: readonly TalkOpening[];
  readonly nodes: Readonly<Record<string, TalkNode>>;
}

/** What one character remembers of you between conversations: whether you have met, and the flags your answers set. */
export interface TalkMemory {
  met: boolean;
  flags: string[];
}

/** A conversation going on now: with whom, at which node, and what they just said. */
export interface TalkStep {
  readonly with: string;
  readonly node: string;
  readonly said: Line;
  /** the answers you can give now, in the order shown: the first is key 1 */
  readonly answers: readonly Answer[];
  /** whether you had met before this conversation began: what MET is at every step of it */
  readonly met: boolean;
}

/** What the game knows for a condition: each fact's value now, one answer per fact, so a new fact can't go unanswered.
 * MET never reaches it. */
export type Facts = { readonly [F in Exclude<Fact, typeof Fact.MET>]: () => FactValue };

/** What a conversation reads as it goes: the game's facts, this character's memory of you, and a seeded roll of 0 … 1
 * for a set of lines, so the pick is seeded as the rest of the game is. */
export interface TalkContext {
  readonly facts: Facts;
  readonly memory: TalkMemory;
  readonly roll: () => number;
}

const linesOf = (s: Said): readonly Line[] => ('id' in s.line ? [s.line] : s.line);

/** A fresh memory: never met, nothing said. */
export const newMemory = (): TalkMemory => ({ met: false, flags: [] });

/** Whether `c` holds, given what the game knows now and what this character remembers. */
export function holds(c: Condition | undefined, facts: Facts, memory: TalkMemory): boolean {
  if (!c) return true;
  if ('not' in c) return !holds(c.not, facts, memory);
  if ('all' in c) return c.all.every(x => holds(x, facts, memory));
  if ('any' in c) return c.any.some(x => holds(x, facts, memory));
  if ('flag' in c) return memory.flags.includes(c.flag);
  const v = c.fact === Fact.MET ? memory.met : facts[c.fact]();
  if (c.atLeast !== undefined) return typeof v === 'number' && v >= c.atLeast;
  if (c.is !== undefined) return v === c.is;
  return v === true || (typeof v === 'number' && v > 0);
}

// the step at `node`, its conditions read with MET as `met`, whatever the memory says by now
function at(conv: Conversation, node: string, { facts, memory, roll }: TalkContext, met: boolean): TalkStep | null {
  const n = conv.nodes[node];
  if (met !== memory.met) memory = { met, flags: memory.flags };
  const said = n?.says.find(s => holds(s.when, facts, memory));
  if (!n || !said) return null;
  const lines = linesOf(said);
  const line = lines.length === 1 ? lines[0]! : pickLine(roll, lines);
  const answers = n.answers.filter(a => holds(a.when, facts, memory)).slice(0, ANSWERS_MAX);
  return { with: conv.id, node, said: line, answers, met };
}

/**
 * Starts `conv`: the first opening that holds, and its line. The character remembers you from then on, so the memory's
 * `met` is true once it has started, while MET stays what it was at the start for every step of this conversation (the
 * step's `met`). Null when no opening holds.
 */
export function openTalk(conv: Conversation, ctx: TalkContext): TalkStep | null {
  const { met } = ctx.memory;
  const open = conv.opens.find(o => holds(o.when, ctx.facts, ctx.memory));
  const talk = open ? at(conv, open.to, ctx, met) : null;
  ctx.memory.met = true;
  return talk;
}

/** What saying an answer comes to: the command to run first, if any, and where the conversation goes. */
export interface Reply {
  /** the answer that was said */
  readonly answer: Answer;
  /** the next step after `run` was done, or null when the conversation ends there */
  next(refused: boolean): TalkStep | null;
}

/**
 * You say answer `i` (0 for key 1) of `talk`: its flags are remembered at once; run `reply.answer.run` if it has one,
 * then ask `reply.next` with whether the command was refused. Null when there is no such answer.
 */
export function answerTalk(conv: Conversation, talk: TalkStep, i: number, ctx: TalkContext): Reply | null {
  const answer = talk.answers[i];
  if (!answer) return null;
  const { flags } = ctx.memory;
  for (const f of answer.sets ?? []) if (!flags.includes(f)) flags.push(f);
  return {
    answer,
    next(refused) {
      const to = refused ? (answer.refusedTo ?? answer.to) : answer.to;
      return to === undefined ? null : at(conv, to, ctx, talk.met);
    },
  };
}

function flagsIn(c: Condition | undefined, out: string[]) {
  if (!c) return;
  if ('not' in c) flagsIn(c.not, out);
  else if ('all' in c || 'any' in c) for (const x of 'all' in c ? c.all : c.any) flagsIn(x, out);
  else if ('flag' in c) out.push(c.flag);
}

/**
 * What is wrong with a conversation's data, one sentence each; empty when nothing is. Every link leads to a node, every
 * node can be reached, the opening and each line have a version that always applies, no line has more answers than fit,
 * every flag is declared, and every line id is the conversation's own and says one thing: the same answer can be offered in several places.
 */
export function conversationProblems(conv: Conversation): string[] {
  const problems: string[] = [];
  const names = Object.keys(conv.nodes);
  const declared = new Set(conv.flags ?? []);
  const reached = new Set<string>();
  const texts = new Map<string, string>(); // what each line id says, to find one id given two texts
  const link = (from: string, to: string | undefined) => {
    if (to === undefined) return;
    if (!(to in conv.nodes)) problems.push(`${from} leads to "${to}", which is no node`);
    reached.add(to);
  };
  const lineOk = (where: string, line: Line) => {
    if (!line.id.startsWith(conv.id + '.')) problems.push(`${where}: line "${line.id}" isn't under "${conv.id}."`);
    const was = texts.get(line.id);
    if (was !== undefined && was !== line.sv) problems.push(`${where}: line "${line.id}" says two different things`);
    texts.set(line.id, line.sv);
  };
  const flagsOk = (where: string, c: Condition | undefined, sets: readonly string[] = []) => {
    const used: string[] = [...sets];
    flagsIn(c, used);
    for (const f of used) if (!declared.has(f)) problems.push(`${where}: flag "${f}" isn't in flags`);
  };

  if (!conv.opens.length || conv.opens[conv.opens.length - 1]!.when)
    problems.push('the last opening has a condition, so some conversations would start nowhere');
  conv.opens.forEach((o, i) => {
    link(`opening ${i + 1}`, o.to);
    flagsOk(`opening ${i + 1}`, o.when);
  });
  for (const name of names) {
    const n = conv.nodes[name]!;
    if (!n.says.length || n.says[n.says.length - 1]!.when)
      problems.push(`${name}: the last version of its line has a condition, so it could say nothing`);
    for (const s of n.says) {
      if (!linesOf(s).length) problems.push(`${name}: a version of its line has no lines`);
      for (const l of linesOf(s)) lineOk(name, l);
      flagsOk(name, s.when);
    }
    if (n.answers.length > ANSWERS_MAX) problems.push(`${name}: ${n.answers.length} answers, more than ${ANSWERS_MAX}`);
    n.answers.forEach((a, i) => {
      const where = `${name}, answer ${i + 1}`;
      lineOk(where, a.line);
      flagsOk(where, a.when, a.sets);
      link(where, a.to);
      link(where, a.refusedTo);
      if (a.refusedTo !== undefined && a.run === undefined)
        problems.push(`${where}: refusedTo without a command to refuse`);
    });
  }
  for (const name of names) if (!reached.has(name)) problems.push(`${name} can't be reached`);
  return problems;
}
