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
  let toasts = 0, // as the HUD counts them: every toast shown at once, the star's own included
    holding = false; // the HUD holds toasts to wait their turn (paused, or after Gripen!): they aren't counted
  const reactions = reactToWanted(bus, {
    drawStars: () => shown.push('stars'),
    toast: msg => {
      if (!holding) toasts++;
      shown.push(msg);
    },
    toastsShownAtOnce: () => toasts,
    titleCard: (title, msg, s) => {
      shown.push(`${title}: ${msg}`);
      secs.push(s);
    },
    radio: (e, at) => {
      asked.push(at ? { e, at } : { e });
      return line;
    },
  });
  /** a rule's own toast, raised at once as the rules raise theirs (crashes.ts) */
  const ruleToast = (msg: string) => {
    if (!holding) toasts++;
    shown.push(msg);
  };
  const hold = (isHeld: boolean) => {
    holding = isHeld;
  };
  return { bus, hold, raising: reactions.raising, ruleToast, shown, asked, secs, off: reactions.off };
}

describe('reactToWanted', () => {
  it('redraws the stars for a star, and toasts its reason with the radio’s line for its moment', () => {
    const t = reacting('”Vi ä på väg.”');
    t.bus.emit('star-added', { stars: 2, why: 'A neighbour called the police.', radio: RadioEvent.STAR_2 });
    t.bus.flush();
    expect(t.shown).toEqual(['stars', 'A neighbour called the police.\nPolice radio: ”Vi ä på väg.”']);
    expect(t.asked).toEqual([{ e: RadioEvent.STAR_2 }]); // where you are now: the star is yours
  });

  it('leaves the wreck line showing when ramming a police car gives a star and wrecks your car in one step', () => {
    const t = reacting();
    // the step: the ram's star first (rammedPolice), then the crash's own line (Crashes.crash)
    t.raising.emit('star-added', { stars: 1, why: 'Ramming a police car.', radio: RadioEvent.RAMMED });
    t.ruleToast('The car is wrecked. Get out and find another.');
    t.bus.flush(); // after the step
    expect(t.shown).toEqual(['The car is wrecked. Get out and find another.', 'stars']); // no star toast after it
  });

  it('still covers a toast raised before the star in its step, as the star toasted at once before', () => {
    const t = reacting();
    t.ruleToast('”Hallå där!”');
    t.raising.emit('star-added', { stars: 1, why: 'Someone calls the police.', radio: RadioEvent.STAR_1 });
    t.bus.flush();
    expect(t.shown).toEqual(['”Hallå där!”', 'stars', 'Someone calls the police.']);
  });

  it('lets a second star in one step replace the first star’s toast, and gives way again in the next step', () => {
    const t = reacting();
    t.raising.emit('star-added', { stars: 1, why: 'Seen.', radio: RadioEvent.STAR_1 });
    t.raising.emit('star-added', { stars: 2, why: 'Seen again.', radio: RadioEvent.STAR_2 });
    t.bus.flush();
    expect(t.shown).toEqual(['stars', 'Seen.', 'stars', 'Seen again.']);
    t.raising.emit('star-added', { stars: 3, why: 'Rammed.', radio: RadioEvent.RAMMED });
    t.ruleToast('The police car is wrecked.');
    t.bus.flush();
    expect(t.shown.slice(4)).toEqual(['The police car is wrecked.', 'stars']);
  });

  it('keeps the star’s toast when the toast after it was held to wait its turn, and counts its own held toast as nothing', () => {
    const t = reacting();
    t.hold(true);
    t.raising.emit('star-added', { stars: 1, why: 'Rammed.', radio: RadioEvent.RAMMED });
    t.ruleToast('The car is wrecked. Get out and find another.');
    t.raising.emit('star-added', { stars: 2, why: 'Seen.', radio: RadioEvent.STAR_2 });
    t.bus.flush();
    // both held, so both show in turn, as before the bus
    expect(t.shown).toEqual(['The car is wrecked. Get out and find another.', 'stars', 'Rammed.', 'stars', 'Seen.']);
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

  it('shows a friend’s Gripen! as a line with the radio naming their street, and ignores a friend’s star', () => {
    const t = reacting('”Vi har en på Storgatan.”');
    t.bus.receive('anna', 'caught', { stars: 2, fineKr: 400, x: 120, z: -40 });
    t.bus.receive('anna', 'star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    t.bus.flush();
    expect(t.shown).toEqual(['A friend got caught.\nPolice radio: ”Vi har en på Storgatan.”']);
    expect(t.asked).toEqual([{ e: RadioEvent.CAUGHT, at: { x: 120, z: -40 } }]);
    expect(t.secs).toEqual([]); // no card: that holds you still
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
