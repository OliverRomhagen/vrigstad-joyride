import { describe, expect, it } from 'vitest';
import { fmtKr } from '#game/economy';
import { GameEvents } from '#game/sim/events';
import { RadioEvent } from '#game/sim/police-radio';
import { toastSecs } from '#game/sim/toast-secs';
import { reactToWanted } from '#game/wanted-reactions';

function reacting(line = '') {
  const bus = new GameEvents(),
    shown: string[] = [],
    asked: { e: RadioEvent; at?: { x: number; z: number } }[] = [],
    secs: (number | undefined)[] = [];
  const off = reactToWanted(bus, {
    drawStars: () => shown.push('stars'),
    toast: msg => shown.push(msg),
    titleCard: (title, msg, s) => {
      shown.push(`${title}: ${msg}`);
      secs.push(s);
    },
    radio: (e, at) => {
      asked.push(at ? { e, at } : { e });
      return line;
    },
  });
  return { bus, shown, asked, secs, off };
}

describe('reactToWanted', () => {
  it('redraws the stars for a star, and toasts its reason with the radio’s line for its moment', () => {
    const t = reacting('”Vi ä på väg.”');
    t.bus.emit('star-added', { stars: 2, why: 'A neighbour called the police.', radio: RadioEvent.STAR_2 });
    t.bus.flush();
    expect(t.shown).toEqual(['stars', 'A neighbour called the police.\nPolice radio: ”Vi ä på väg.”']);
    expect(t.asked).toEqual([{ e: RadioEvent.STAR_2 }]); // where you are now: the star is yours
  });

  it('only redraws the stars for a star with no reason, and asks the radio nothing', () => {
    const t = reacting('”Vi ä på väg.”');
    t.bus.emit('star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    t.bus.flush();
    expect(t.shown).toEqual(['stars']);
    expect(t.asked).toEqual([]);
  });

  it('shows Gripen! with the fine, and the radio names the street where you were caught', () => {
    const t = reacting('”Ja känner din mor.”');
    t.bus.emit('caught', { stars: 2, fineKr: 400, x: 120, z: -40 });
    t.bus.flush();
    const msg = `Busted. The police fine you ${fmtKr(400)} and drop you off at Torget.\nPolice radio: ”Ja känner din mor.”`;
    expect(t.shown).toEqual([`Gripen!: ${msg}`]);
    expect(t.asked).toEqual([{ e: RadioEvent.CAUGHT, at: { x: 120, z: -40 } }]);
    expect(t.secs).toEqual([toastSecs(msg)]); // long enough to read the line
  });

  it('leaves out the fine when there was none, and the card its usual time with no radio line', () => {
    const t = reacting();
    t.bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    t.bus.flush();
    expect(t.shown).toEqual(['Gripen!: Busted. The police drop you off at Torget.']);
    expect(t.secs).toEqual([undefined]);
  });

  it('stops showing anything once the function it returns is called', () => {
    const t = reacting();
    t.off();
    t.bus.emit('star-added', { stars: 1, why: 'Seen.', radio: RadioEvent.STAR_1 });
    t.bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    t.bus.flush();
    expect(t.shown).toEqual([]);
  });
});
