import { describe, expect, it } from 'vitest';
import {
  answerTalk,
  conversationProblems,
  Fact,
  type FactValue,
  newMemory,
  openTalk,
  type TalkContext,
  type TalkMemory,
} from '#game/dialogue/conversation';
import { PASTORN_TALK } from '#game/dialogue/pastorn';

const ctx = (night: boolean, stars: number, memory: TalkMemory): TalkContext => ({
  facts: (f): FactValue => (f === Fact.NIGHT ? night : stars),
  memory,
  roll: () => 0,
});

/** says the answer whose line id ends in `answer`, and where it leads */
function say(c: TalkContext, talk: ReturnType<typeof openTalk>, answer: string) {
  const i = talk!.answers.findIndex(a => a.line.id === `pastorn.answer.${answer}`);
  expect(i).toBeGreaterThanOrEqual(0);
  return answerTalk(PASTORN_TALK, talk!, i, c)!.next(false);
}

describe("Pastorn's conversation", () => {
  it('has no problem the checker can find', () => {
    expect(conversationProblems(PASTORN_TALK)).toEqual([]);
  });

  it('greets a stranger, then someone he knows, then someone wanted, then at night', () => {
    const memory = newMemory();
    expect(openTalk(PASTORN_TALK, ctx(false, 0, memory))!.node).toBe('greet.first');
    expect(openTalk(PASTORN_TALK, ctx(false, 0, memory))!.node).toBe('greet.again');
    expect(openTalk(PASTORN_TALK, ctx(false, 2, memory))!.node).toBe('greet.wanted');
    expect(openTalk(PASTORN_TALK, ctx(true, 1, memory))!.node).toBe('greet.wanted-night');
    expect(openTalk(PASTORN_TALK, ctx(true, 0, memory))!.node).toBe('greet.night');
  });

  it('tells about his Bible once, and only that it is still lost after', () => {
    const memory = newMemory();
    const c = ctx(false, 0, memory);
    const bible = say(c, openTalk(PASTORN_TALK, c), 'lost-something');
    expect(bible!.said.id).toBe('pastorn.bible.misplaced');
    expect(say(c, bible, 'help-look')!.answers).toEqual([]); // bible.later ends it

    const again = say(c, openTalk(PASTORN_TALK, c), 'lost-something');
    expect(again!.said.id).toBe('pastorn.bible.still-lost');
    expect(again!.answers).toEqual([]);
  });

  it('is too tired to talk about his Bible at night', () => {
    const c = ctx(true, 0, newMemory());
    const bible = say(c, openTalk(PASTORN_TALK, c), 'lost-something');
    expect(bible!.said.id).toBe('pastorn.bible.night');
    expect(bible!.answers).toEqual([]);
  });
});
