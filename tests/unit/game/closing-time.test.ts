import { describe, expect, it } from 'vitest';
import { ClosingTime, LEAVE_LINES } from '#game/closing-time';
import { OWNER_SAYS } from '#game/skroten';

const DT = 0.5;

function closingTime() {
  const said: string[] = [],
    at = { isOpen: false, inYard: true, canSpeak: true };
  const c = new ClosingTime({
    get isOpen() {
      return at.isOpen;
    },
    inYard: () => at.inYard,
    get canSpeak() {
      return at.canSpeak;
    },
    toast: m => void said.push(m.replace(OWNER_SAYS, '')),
  });
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += DT) c.update(DT);
  };
  return { said, at, run, c };
}

describe('closing time', () => {
  it('says nothing while open, and tells you to leave as soon as it closes', () => {
    const t = closingTime();
    t.at.isOpen = true;
    t.run(60);
    expect(t.said).toEqual([]);
    t.at.isOpen = false;
    t.run(1);
    expect(t.said).toEqual([LEAVE_LINES[0]]);
  });

  it('says nothing to someone outside the yard', () => {
    const t = closingTime();
    t.at.inYard = false;
    t.run(60);
    expect(t.said).toEqual([]);
  });

  it('gets angrier every 12 s, every 6 s once he has lost his patience, then keeps to its furious lines', () => {
    const t = closingTime();
    t.run(36 + 1); // at 0, 12, 24 and 36 s
    expect(t.said).toEqual(LEAVE_LINES.slice(0, 4));
    t.run(18); // then at 42, 48 and 54 s: his count to three within a minute
    expect(t.said).toEqual(LEAVE_LINES);
    t.run(18);
    expect(t.said).toEqual([...LEAVE_LINES, ...LEAVE_LINES.slice(-3)]);
  });

  it('waits for what is being said, but gets angrier all the while', () => {
    const t = closingTime();
    t.at.canSpeak = false;
    t.run(30);
    expect(t.said).toEqual([]);
    t.at.canSpeak = true;
    t.run(1);
    expect(t.said).toEqual([LEAVE_LINES[2]]);
  });

  it('sends Bulten only once his count to three is said, not on a later line said in its place', () => {
    const t = closingTime();
    t.run(36 + 12 + 1); // his first six lines, at 0 to 48 s
    expect(t.said).toEqual(LEAVE_LINES.slice(0, 6));
    t.at.canSpeak = false; // something else is said while his count to three, and the line after, come due
    t.run(12);
    t.at.canSpeak = true;
    t.run(DT);
    expect(t.said.at(-1)).toBe(LEAVE_LINES[4]);
    expect(t.c.sendsDog).toBe(false);
  });

  it('drops a line he never got to say when you leave the yard', () => {
    const t = closingTime();
    t.at.canSpeak = false;
    t.run(1);
    t.at.inYard = false;
    t.run(1);
    t.at.canSpeak = true;
    t.at.inYard = true;
    t.run(1);
    expect(t.said).toEqual([]);
    t.run(12);
    expect(t.said).toEqual([LEAVE_LINES[1]]);
  });

  it('stays angry when you step out and in again, and calms down once it opens', () => {
    const t = closingTime();
    t.run(13);
    t.at.inYard = false;
    t.run(60);
    t.at.inYard = true;
    t.run(1);
    expect(t.said).toEqual(LEAVE_LINES.slice(0, 3));
    t.at.isOpen = true;
    t.run(1);
    t.at.isOpen = false;
    t.run(1);
    expect(t.said.at(-1)).toBe(LEAVE_LINES[0]);
  });
});
