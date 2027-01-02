import { describe, expect, it } from 'vitest';
import { ACTION_REFUSAL, Actions, type ActionsDeps } from '#game/actions';
import { type Car, CarMode } from '#game/cars';
import { KioskSide } from '#game/cast/kiosk-keeper';
import { WandEnd } from '#game/cat-wand';
import type { Cat } from '#game/cats';
import { Commands, refuse } from '#game/commands';
import { FINE_PER_STAR_KR } from '#game/economy';
import { EmoteId, type Emoting, startEmote } from '#game/emotes';
import { HP_MAX } from '#game/health';
import type { Place } from '#game/places';
import { ASHORE_REACH_M, HOME } from '#game/player';
import { BassBoxMode } from '#game/sim/parts/bass-box';
import { Keeper, type RideControl } from '#game/sim/riding';
import { toastSecs } from '#game/sim/toast-secs';
import { ToyKind } from '#game/sim/toy-kinds';
import { Locomotion, specFor } from '#game/sim/vehicle-spec';
import { newStamina, STAMINA_S } from '#game/stamina';
import { newGameState, newViewState, TITLE_CARD_S } from '#game/state';
import { throwDriver } from '#game/thrown-driver';
import { reactToWanted, type WantedReactionsDeps } from '#game/wanted-reactions';
import { HEALTH_CENTRE, landmarkPoint } from '#world/landmarks';
import { ridden } from './ridden';
import { eventsAtOnce } from './sim/events-at-once';
import { throwWorld } from './throw-world';

// A parked car 2 m east of (0, 0), facing north; only the fields E reads and writes.
const parked = (o: Partial<Car> = {}) =>
  ({
    x: 2,
    z: 0,
    h: 0,
    vh: 0,
    v: 0,
    mode: CarMode.PARKED,
    keeper: Keeper.VILLAGE,
    type: 'volvo',
    T: { name: 'Volvo' },
    parts: {},
    slip: 0,
    drift: 0,
    boost: 0,
    loose: 0,
    thr: 0,
    st: 0,
    ...o,
  }) as Car;

// You at (0, 0) next to whatever `cars` holds; `roll` is what rnd() returns. Calls record what E did, in order.
function actions(
  o: {
    cars?: Car[];
    roll?: number;
    stars?: number;
    place?: Place | null;
    places?: Place[];
    inside?: Place | null;
    cat?: Cat | null;
    menuOpen?: boolean;
    plateOpen?: boolean; // defaults to menuOpen: the open screen is the menu plate
    skroten?: boolean;
    owner?: boolean;
    dog?: boolean;
    range?: boolean;
    back?: { canKnock: boolean; canTalk: boolean; answering?: boolean }; // standing at the kiosk's back hatch
    person?: { x: number; z: number }; // someone in the street in reach, standing there (#718)
    kr?: number;
    remote?: (calls: string[]) => ActionsDeps['remote']; // the RC toys' remotes, recording into calls
    box?: { on: boolean; near: boolean }; // a bass box you man, or stand at the tail of (lab crews)
    pickup?: boolean; // an item lying in reach, which E takes (the shovel)
    wet?: (x: number, z: number) => boolean; // where the lake is; dry everywhere when left out
  } = {},
) {
  const calls: string[] = [],
    screens: string[] = [],
    cardSecs: (number | undefined)[] = [],
    settled = { n: 0 },
    stowed = { n: 0 }, // times getting into a car put away what you held
    down = { on: false }; // knocked flat (sim/knockdown.ts)
  const game = { ...newGameState(), started: true },
    view = newViewState(0, 0);
  const player = {
      x: 0,
      z: 0,
      y: 1,
      vy: 2,
      floor: 0,
      landedMs: 0,
      h: 0,
      speed: 0,
      phase: 0,
      emote: null as Emoting['emote'],
    },
    mesh = { visible: true };
  const wanted = {
    stars: o.stars ?? 0,
    police: [] as ActionsDeps['wanted']['police'],
    addStar: (msg?: string) => void calls.push('star ' + (msg ?? '')),
    clear: () => {
      wanted.stars = 0;
      calls.push('clear');
    },
  };
  // every command E runs, as a hook sees it: its name and where it came from
  const commands = new Commands(),
    ran: string[] = [];
  commands.use((call, next) => {
    ran.push(call.name + ' from ' + call.source);
    return next();
  });
  const health = { hp: 7, calm: 0, god: false },
    stamina = newStamina(),
    wallet = { kr: o.kr ?? 0 };
  const { bus, events } = eventsAtOnce();
  // the police radio, silent: the radio's own tests are in sim/police-radio.test.ts; a test may give it a line
  const radio: { say: WantedReactionsDeps['radio'] } = { say: () => '' };
  const g: ActionsDeps = {
    game,
    view,
    player,
    cars: o.cars ?? [],
    places: { inside: o.inside ?? null, list: o.places ?? [] },
    wanted,
    health,
    stamina,
    wallet,
    commands,
    menuOpen: () => !!o.menuOpen,
    plateOpen: () => o.plateOpen ?? !!o.menuOpen,
    showPlayer: v => {
      mesh.visible = v;
    },
    closeMenu: () => void calls.push('closeMenu'),
    nearPlace: () => o.place ?? null,
    enterHouse: p => void calls.push('enter ' + p.name),
    leaveHouse: () => {},
    nearCat: () => o.cat ?? null,
    catFirst: kt => !!kt,
    openOwnCat: () => void calls.push('ownCat'),
    petCat: () => void calls.push('pet'),
    openKiosk: () => void calls.push('kiosk'),
    openSkroten: () => {
      if (!o.skroten) return false;
      calls.push('skroten');
      return true;
    },
    nearOwner: () => !!o.owner,
    talkToOwner: () => void calls.push('owner'),
    nearDog: () => !!o.dog,
    kioskBack: o.back
      ? {
          answering: false,
          ...o.back,
          knock: () => {
            if (o.back?.canKnock) calls.push('knock');
            return !!o.back?.canKnock;
          },
        }
      : null,
    petDog: () => void calls.push('dog'),
    nearRange: () => (o.range ? 'Shoot Pistolserien' : null),
    offerCar: c => void calls.push('offer ' + c.saleKr),
    collide: () => {},
    inWater: o.wet ?? (() => false),
    placeCar: () => {},
    rnd: () => o.roll ?? 0.9,
    pick: a => a[0],
    toast: m => void calls.push('toast ' + m),
    carName: c => c.T.name,
    spokenName: () => undefined,
    driverOut: () => void calls.push('driverOut'),
    replaceTaken: () => void calls.push('traffic'),
    drawStolen: () => void calls.push('stolen ' + game.stolen),
    stowForCar: () => void stowed.n++,
    stowAll: () => void stowed.n++,
    knockOff: (dx: number, dz: number, hp: number) => void calls.push(`thrown ${dx.toFixed(1)} ${dz.toFixed(1)} ${hp}`),
    drawHealth: () => {},
    titleCard: (t, msg, secs) => {
      calls.push('title card ' + t);
      screens.push(msg);
      cardSecs.push(secs);
    },
    sayLater: l => void calls.push('later ' + l),
    events,
    pickLine: a => a[0],
    caught: () => void calls.push('caught'),
    pickup: o.pickup
      ? {
          // as the real one, which offers nothing while you ride (main.ts nearPickup)
          get offer() {
            return game.ride ? null : { label: 'Take the shovel', run: 'pick-up' };
          },
          press: () => {
            calls.push('pickup');
            return true;
          },
        }
      : null,
    // as the real one, which only talks to someone in reach (main.ts and pedestrians.ts nearestToTalk)
    person: o.person
      ? {
          near: () => o.person ?? null,
          talk: () => {
            calls.push('talk');
            return 'Tjena.';
          },
        }
      : null,
    abandonHeist: () => void calls.push('abandon'),
    settleMoves: () => void settled.n++,
    remote: o.remote?.(calls) ?? null,
    bassBoxSeat: o.box
      ? {
          get on() {
            return !!o.box?.on;
          },
          mode: BassBoxMode.MUSIC,
          near: () => !!o.box?.near,
          climb: () => void calls.push('climb'),
          leave: () => void calls.push('get down'),
        }
      : null,
    get knockedDown() {
      return down.on;
    },
    kioskSide: KioskSide.DAY,
    wandOut: false,
    endWand: (why?: WandEnd) => void calls.push(why ? `wand away: ${why}` : 'wand away'),
    skrotenHere: () => o.skroten !== undefined, // on his ring: skroten says whether he makes an offer there
    skrotenBuys: () => false,
    skrotenLiftRepairKr: () => null,
    skrotenDeals: () => true,
    coarse: false,
    inDriverSeat: false,
    hasDriverSeat: false,
  };
  // the Gripen! card, as the game shows it when Actions raises `caught` (wanted-reactions.ts)
  reactToWanted(bus, {
    drawStars: () => {},
    toast: m => g.toast(m),
    toastsShownAtOnce: () => 0, // stars raised straight on the bus: nothing for the star's toast to give way to
    titleCard: (t, m, secs) => g.titleCard(t, m, secs),
    radio: (e, at) => radio.say(e, at),
  });
  const a = new Actions(g);
  a.registerCommands(commands);
  return {
    a,
    radio,
    deps: g,
    commands,
    ran,
    calls,
    screens,
    cardSecs,
    settled,
    stowed,
    down,
    game,
    view,
    player,
    mesh,
    wanted,
    health,
    stamina,
    wallet,
  };
}

describe('Actions.action', () => {
  it('does nothing before Start or under the title card', () => {
    const t = actions({ cars: [parked()] });
    t.game.started = false;
    t.a.action();
    t.game.started = true;
    t.game.titleCardT = 1;
    t.a.action();
    expect(t.game.inCar).toBe(false);
  });

  it('does nothing while you are knocked flat: you get up first', () => {
    const t = actions({ cars: [parked()] });
    t.down.on = true;
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.commands.execute('enter')).toMatchObject({ ok: false, code: ACTION_REFUSAL.KNOCKED_DOWN });
    t.down.on = false;
    t.a.action();
    expect(t.game.inCar).toBe(true);
  });

  it("climbs onto a parked car's bass box at its tail before taking the car, and gets you down from it (#2140)", () => {
    const at = actions({ cars: [parked()], box: { on: false, near: true } });
    at.a.action();
    expect(at.calls).toEqual(['climb']);
    expect(at.game.inCar).toBe(false);
    const up = actions({ cars: [parked()], box: { on: true, near: false } });
    up.a.action();
    expect(up.calls).toEqual(['get down']);
    expect(up.game.inCar).toBe(false);
  });

  it('reaches nothing below from up on a roof: not the car parked under it', () => {
    const t = actions({ cars: [parked()] });
    t.game.onRoof = true;
    t.a.action();
    expect(t.game.inCar).toBe(false);
    t.game.onRoof = false;
    t.a.action();
    expect(t.game.inCar).toBe(true);
  });

  it('closes an open menu first, then a cat, then a place', () => {
    const cat = { owned: true } as Cat,
      kiosk: Place = { kind: 'kiosk', name: 'Kiosken', x: 0, z: 0 },
      safe: Place = { kind: 'safe', name: 'Gästgivaregatan', x: 0, z: 0 };
    const t1 = actions({ menuOpen: true, cat });
    t1.a.action();
    expect(t1.calls).toEqual(['closeMenu']);
    const t2 = actions({ cat, place: kiosk });
    t2.a.action();
    expect(t2.calls).toEqual(['ownCat']);
    const t3 = actions({ cat: { owned: false } as Cat });
    t3.a.action();
    expect(t3.calls).toEqual(['pet']);
    const t4 = actions({ place: kiosk });
    t4.a.action();
    expect(t4.calls).toEqual(['kiosk']);
    const t5 = actions({ place: safe });
    t5.a.action();
    expect(t5.calls).toEqual(['enter Gästgivaregatan']);
  });

  it('keeps what you ride in step with the car you drive, in and out (#55)', () => {
    const c = parked(),
      t = actions({ cars: [c] });
    t.a.action();
    expect(t.game.ride).toBe(c);
    expect(t.commands.execute('exit')).toMatchObject({ ok: true });
    expect(t.game.ride).toBeNull();
    expect(t.game.pcar).toBeNull();
  });

  it('gets you into a parked car, and counts it as stolen once', () => {
    const c = parked({ h: 1.2 }),
      t = actions({ cars: [c] });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(t.game.pcar).toBe(c);
    expect(c.mode).toBe('player');
    expect(c.vh).toBe(1.2);
    expect(t.view.camYaw).toBe(1.2);
    expect(t.mesh.visible).toBe(false);
    expect(t.player.y).toBe(0);
    expect(t.calls).toEqual(['toast You took the Volvo. Nobody noticed.', 'stolen 1']);

    t.a.action(); // out again
    t.a.action(); // and back in: already yours
    expect(t.game.stolen).toBe(1);
  });

  it('takes a ride nobody keeps with no star, no word of a theft and nothing counted as stolen', () => {
    const c = parked({ keeper: Keeper.NOBODY }),
      t = actions({ cars: [c] });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(c.keeper).toBe('player');
    expect(t.calls).toEqual([]);
    expect(t.game.stolen).toBe(0);
  });

  it("offers to steal only what the village keeps: yours, or nobody's, you just get in", () => {
    const label = (keeper: Keeper) => actions({ cars: [parked({ keeper })] }).a.interactions.top?.label;
    expect(label(Keeper.VILLAGE)).toBe('Steal the Volvo');
    expect(label(Keeper.PLAYER)).toBe('Get in the Volvo');
    expect(label(Keeper.NOBODY)).toBe('Get in the Volvo');
  });

  it("on Skroten's ring, E in the car asks Skroten instead of getting you out", () => {
    const c = parked(),
      t = actions({ cars: [c], skroten: true });
    t.a.action();
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(t.calls.at(-1)).toBe('skroten');
  });

  it('E on foot next to Plåt-Pelle talks to him, when he is nearer than any car', () => {
    const t = actions({ cars: [parked()], owner: true });
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.calls).toEqual(['owner']);
  });

  it("E at the kiosk's back wall on her night side knocks, and through the open hatch gets her night word", () => {
    const knock = actions({ cars: [parked()], back: { canKnock: true, canTalk: false } });
    knock.a.action();
    expect(knock.calls).toEqual(['knock']);
    expect(knock.game.inCar).toBe(false);
    // while she comes, E waits: not into the car parked behind the kiosk
    const waiting = actions({ cars: [parked()], back: { canKnock: false, canTalk: false, answering: true } });
    waiting.a.action();
    expect([waiting.calls, waiting.game.inCar]).toEqual([[], false]);
    const talk = actions({ back: { canKnock: false, canTalk: true } });
    talk.a.action();
    expect(talk.calls).toEqual(['toast ”Nä. Gå hem å lägg dej, natta ä inte för dej.”']);
  });

  it('E on foot next to Bulten pets him, before talking to Plåt-Pelle or getting into a car', () => {
    const t = actions({ cars: [parked()], owner: true, dog: true });
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.calls).toEqual(['dog']);
  });

  it("E on foot at the range's firing line runs gallery, and a refusal is what you see", () => {
    const t = actions({ cars: [parked()], range: true });
    t.commands.register('gallery', { help: 'a round', run: () => refuse('wanted', 'Not with the police after you.') });
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.ran).toEqual(['gallery from input']);
    expect(t.calls).toEqual(['toast Not with the police after you.']);
  });

  it('takes the RC helicopter back from range only when no car is in reach', () => {
    // nothing in your hands' reach; the helicopter on a roof or in the air within its range
    const remote = (calls: string[]) => ({
      steering: null,
      prompt: null,
      plate: null,
      buildPrompt: null,
      putDownKey: 'E',
      rangePrompt: 'Fly the RC helicopter',
      nearM: null,
      press: () => false,
      pressFromRange: () => {
        calls.push('heli from range');
        return true;
      },
    });
    const beside = actions({ cars: [parked()], remote });
    beside.a.action();
    expect(beside.game.inCar).toBe(true); // the car, not the helicopter
    expect(beside.calls).not.toContain('heli from range');
    const alone = actions({ remote });
    alone.a.action();
    expect(alone.calls).toEqual(['heli from range']);
  });

  it("asks Plåt-Pelle his price for a car on Skroten's lot instead of stealing it", () => {
    const c = parked({ saleKr: 2000 }),
      t = actions({ cars: [c] });
    t.a.action();
    expect(t.calls).toEqual(['offer 2000']);
    expect(t.game.inCar).toBe(false);
    expect(c.keeper).toBe('village');
  });

  it("gets you back into the car you got out of before a nearer car on Skroten's lot", () => {
    const forSale = parked({ x: 0.9, saleKr: 2000 }),
      yours = parked({ x: -2, mode: CarMode.IDLE, keeper: Keeper.PLAYER }),
      t = actions({ cars: [forSale, yours] });
    t.a.action();
    expect(t.calls).not.toContain('offer 2000');
    expect(t.game.pcar).toBe(yours);
  });

  it('leaves the bus at its stop: neither E nor enter gets you in, and a car behind it is taken (#194)', () => {
    const bus = parked({ x: 0.9, type: 'buss', T: specFor('buss') }),
      t = actions({ cars: [bus] });
    t.a.action();
    expect(t.commands.execute('enter', 'test').ok).toBe(false);
    expect(t.game.inCar).toBe(false);
    const car = parked({ x: -2 });
    expect(actions({ cars: [bus, car] }).a.nearestCar()).toBe(car);
  });

  it('takes the nearer car over the one you got out of, away from the lot', () => {
    const other = parked({ x: 0.9 }),
      yours = parked({ x: -2, mode: CarMode.IDLE, keeper: Keeper.PLAYER }),
      t = actions({ cars: [other, yours] });
    expect(t.a.nearestCar()).toBe(other);
    t.a.action();
    expect(t.game.pcar).toBe(other);
  });

  it("offers the nearer car on Skroten's lot over a wreck, or a car you bought and haven't driven", () => {
    for (const other of [
      parked({ x: -2, mode: CarMode.IDLE, keeper: Keeper.PLAYER, dmg: 999 }),
      parked({ x: -2, keeper: Keeper.PLAYER }),
    ]) {
      const t = actions({ cars: [parked({ x: 0.9, saleKr: 2000 }), other] });
      t.a.action();
      expect(t.calls).toEqual(['offer 2000']);
    }
  });

  it('gets you out when Skroten makes no offer: off its ring, or refused', () => {
    const c = parked(),
      t = actions({ cars: [c], skroten: false });
    t.a.action();
    t.a.action();
    expect(t.game.inCar).toBe(false);
  });

  it('calls the police when a neighbour sees you take a car', () => {
    const t = actions({ cars: [parked()], roll: 0.1 });
    t.a.action();
    expect(t.calls[0]).toBe(
      'star ”Oj, nu ä länsman efter mä!” A neighbour saw you take the Volvo and called the police.',
    );
  });

  it('pulls the driver out of a car on the road, who calls the police', () => {
    const t = actions({ cars: [parked({ mode: CarMode.AI })] });
    t.a.action();
    expect(t.calls).toEqual([
      'driverOut',
      'star ”Hörru! Det där är min bil!” The driver calls the police.',
      'traffic',
      'stolen 1',
    ]);
  });

  it("takes a crew's car with a star and a line of the gang's own, nobody thrown out and nothing in its place", () => {
    const t = actions({ cars: [parked({ mode: CarMode.CREW, v: 2, type: 'epa' })], roll: 0.9 });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(t.calls).toEqual(['star ”Hörru! Dä ä våran EPA!” Someone nearby calls the police.', 'stolen 1']);
  });

  it('has a crew that drives something other than an EPA shout about its car, not an EPA', () => {
    const t = actions({ cars: [parked({ mode: CarMode.CREW, v: 2 })], roll: 0.9 });
    t.a.action();
    expect(t.calls).toEqual(['star ”Hörru! Dä ä våran bil!” Someone nearby calls the police.', 'stolen 1']);
  });

  it('throws the driver out of a car you take: one downed in the crowd, one ragdoll and one star (#1763)', () => {
    const w = throwWorld(),
      t = actions({ cars: [parked({ mode: CarMode.AI })] });
    t.deps.driverOut = c => void throwDriver(c, w.deps);
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(w.crowd.npcs.length).toBe(1);
    expect(w.crowd.npcs[0].down).toBe(true);
    expect(w.ragdolls.count).toBe(1);
    expect(t.calls.filter(c => c.startsWith('star'))).toEqual([
      'star ”Hörru! Det där är min bil!” The driver calls the police.',
    ]);
  });

  it('refuses a car someone drives faster than you could get out of one, with no star and no driver out', () => {
    const c = parked({ mode: CarMode.AI, v: 4 }),
      t = actions({ cars: [c] });
    const outcome = t.commands.execute('enter', 'input');
    expect(outcome.ok).toBe(false);
    expect(!outcome.ok && outcome.code).toBe(ACTION_REFUSAL.CAR_MOVING);
    expect(t.calls).toEqual([]);
    expect(t.game.inCar).toBe(false);
    expect(c.mode).toBe(CarMode.AI);
    c.v = 3; // as slow as you can get out of a car: you can take it
    t.a.action();
    expect(t.game.inCar).toBe(true);
  });

  it("won't let you out of a car that is going too fast", () => {
    const c = parked(),
      t = actions({ cars: [c] });
    t.a.action();
    c.v = 20;
    t.a.action();
    expect(t.game.inCar).toBe(true);
    c.v = 0;
    t.view.lookOff = 0.5;
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(c.mode).toBe('idle');
    expect(t.view.lookOff).toBe(0);
    expect(t.view.camYaw).toBeCloseTo(0.5);
    expect(t.mesh.visible).toBe(true);
  });
});

describe('getting off a jetski (#2786)', () => {
  // a lake east of x = 10: a jetski 2 m out from its shore, or far out on it, facing north
  const lakeEast = (x: number) => x > 10;
  const jetski = (x: number) =>
    parked({
      x,
      type: 'jetski',
      T: { name: 'Vattenskoter', locomotion: Locomotion.WATER } as Car['T'],
      mode: CarMode.PLAYER,
    });
  const riding = (c: Car) => {
    const t = actions({ cars: [c], wet: lakeEast });
    t.game.pcar = c;
    t.game.inCar = true;
    return t;
  };

  it('is refused out on the lake, with no dry ground in a stride, and you stay aboard', () => {
    const c = jetski(10 + ASHORE_REACH_M + 2),
      t = riding(c);
    expect(t.a.interactions.top).toMatchObject({ label: '', noKey: true, run: 'exit' });
    expect(t.commands.execute('exit')).toMatchObject({ ok: false, code: ACTION_REFUSAL.NO_SHORE });
    expect(t.game.inCar).toBe(true);
  });

  it('puts you on the shore beside it, facing its way, when it lies in a stride of it', () => {
    const c = jetski(12),
      t = riding(c);
    expect(t.a.interactions.top).toMatchObject({ label: 'Get out', run: 'exit' });
    expect(t.commands.execute('exit')).toMatchObject({ ok: true });
    expect(t.game.inCar).toBe(false);
    expect(lakeEast(t.player.x)).toBe(false);
    expect(Math.hypot(t.player.x - c.x, t.player.z - c.z)).toBeLessThanOrEqual(ASHORE_REACH_M + 1e-9);
    expect(t.player.h).toBe(c.h);
  });
});

describe('which car lastCar keeps', () => {
  it('exit sets it to the car you got out of', () => {
    const c = parked(),
      t = actions({ cars: [c] });
    t.a.action();
    t.a.action();
    expect(t.game.lastCar).toBe(c);
  });

  it('a respawn in another car keeps the one you left before, and one in lastCar itself forgets it', () => {
    const left = parked(),
      other = parked(),
      t = actions({ cars: [left, other] });
    t.game.lastCar = left;
    t.game.pcar = t.game.ride = other;
    t.game.inCar = true;
    t.a.respawn();
    expect(t.game.lastCar).toBe(left);
    t.game.pcar = t.game.ride = left;
    t.game.inCar = true;
    t.a.respawn();
    expect(t.game.lastCar).toBeNull();
  });

  it('a respawn and getting into a car settle a lab move under way in the air (#1527)', () => {
    const t = actions({ cars: [parked()] });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(t.settled.n).toBe(1);
    t.a.respawn();
    expect(t.settled.n).toBe(2);
  });
});

describe('an emote playing', () => {
  it.each<[string, (a: Actions) => unknown]>([
    ['E, with nothing in reach', a => a.action()],
    ['the enter command, with no car in reach', a => a.enterCar()],
    ['R', a => a.backToTorget()],
    ['Gripen!', a => a.busted()],
    ['Däckad!', a => a.knockedOut()],
    ['Drunknad!', a => a.drowned()],
  ])('stops on %s (#726, #729)', (_name, run) => {
    const t = actions();
    startEmote(t.player, EmoteId.DANCE);
    run(t.a);
    expect(t.player.emote).toBeNull();
  });
});

describe('the cat wand out', () => {
  it.each<[string, (a: Actions) => unknown]>([
    ['R', a => a.backToTorget()],
    ['Gripen!', a => a.busted()],
    ['Däckad!', a => a.knockedOut()],
    ['Drunknad!', a => a.drowned()],
  ])('%s puts it away as you leaving your cat, with a word', (_name, run) => {
    const t = actions();
    (t.deps as { wandOut: boolean }).wandOut = true;
    run(t.a);
    expect(t.calls).toContain(`wand away: ${WandEnd.LEFT}`);
  });

  it('a respawn with no wand out puts nothing away', () => {
    const t = actions();
    t.a.respawn();
    expect(t.calls.filter(c => c.startsWith('wand away'))).toEqual([]);
  });
});

describe('enter and exit as commands', () => {
  it('E at a car only picks the command: a hook sees enter, then exit, from input', () => {
    const t = actions({ cars: [parked()] });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.ran).toEqual(['enter from input', 'exit from input']);
  });

  it('getting into a car puts away what you hold (the rule is sim/inventory.ts stowForCar)', () => {
    const t = actions({ cars: [parked()] });
    t.a.action();
    expect(t.game.inCar).toBe(true);
    expect(t.stowed.n).toBe(1);
  });

  it('E at an item lying in reach takes it, before a car beside it', () => {
    const t = actions({ cars: [parked()], pickup: true });
    t.a.action();
    expect(t.calls).toContain('pickup');
    expect(t.game.inCar).toBe(false);
    expect(t.ran).toEqual(['pick-up from input']);
  });

  it('E beside someone in the street talks to them, and the prompt says so (#718)', () => {
    const t = actions({ person: { x: 1.4, z: 0 } });
    expect(t.a.interactions.top).toMatchObject({ label: 'Talk', run: 'talk' });
    t.a.action();
    expect(t.calls).toContain('talk');
    expect(t.ran).toEqual(['talk from input']);
  });

  it('a safehouse door or the kiosk keeps E before someone standing nearer than it', () => {
    const house = { kind: 'safe', name: 'Göransgatan', x: 1.5, z: 0 } as Place,
      kiosk = { kind: 'kiosk', name: 'Kiosken', x: 1.5, z: 0 } as Place;
    const door = actions({ place: house, stars: 1, person: { x: 1, z: 0 } });
    door.a.action();
    expect(door.calls).toEqual(['enter Göransgatan']);
    const shop = actions({ place: kiosk, person: { x: 1, z: 0 } });
    expect(shop.a.interactions.top?.run).not.toBe('talk');
    shop.a.action();
    expect(shop.calls).toEqual(['kiosk']);
  });

  it('a car in reach keeps E before someone beside it, and talk refuses with nobody in reach and in a car', () => {
    expect(actions({ cars: [parked()], person: { x: 1.4, z: 0 } }).a.interactions.top?.run).toBe('enter');
    expect(actions().commands.execute('talk', 'test')).toMatchObject({ ok: false, code: 'not-in-reach' });
    const driving = actions({ cars: [parked()], person: { x: 1.4, z: 0 } });
    expect(driving.commands.execute('enter', 'test').ok).toBe(true);
    expect(driving.commands.execute('talk', 'test')).toMatchObject({ ok: false, code: 'already-driving' });
    expect(driving.calls).not.toContain('talk');
  });

  it('pick-up refuses with nothing in reach, from up on a roof, inside a safehouse and in a car (#339)', () => {
    expect(actions().commands.execute('pick-up', 'test')).toMatchObject({ ok: false, code: 'not-in-reach' });
    const roof = actions({ pickup: true });
    roof.game.onRoof = true;
    expect(roof.commands.execute('pick-up', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.ON_ROOF });
    const inside = actions({ pickup: true, inside: { kind: 'safe', name: 'Göransgatan', x: 0, z: 0 } as Place });
    expect(inside.commands.execute('pick-up', 'test').ok).toBe(false);
    const driving = actions({ cars: [parked()], pickup: true });
    expect(driving.commands.execute('enter', 'test').ok).toBe(true);
    expect(driving.commands.execute('pick-up', 'test')).toMatchObject({ ok: false, code: 'already-driving' });
    expect([...roof.calls, ...inside.calls, ...driving.calls]).not.toContain('pickup');
  });

  it('E runs the command its offer names: the price of a car for sale, Skroten on his ring, and none for nothing', () => {
    const t = actions({ cars: [parked({ saleKr: 2000 })] });
    t.a.action(); // Plåt-Pelle's price
    const none = actions();
    none.a.action(); // nothing in reach
    const onRing = actions({ cars: [parked()], skroten: true });
    onRing.a.action();
    onRing.a.action(); // Skroten's offer
    expect(t.ran).toEqual(['price from input']);
    expect(none.ran).toEqual([]);
    expect(onRing.ran).toEqual(['enter from input', 'skroten from input']);
  });

  it('a hook that refuses the command keeps you on foot, and E shows its reason', () => {
    const t = actions({ cars: [parked()] });
    t.commands.use(call => 'No ' + call.name + ' here.');
    t.a.action();
    expect(t.game.inCar).toBe(false);
    expect(t.calls).toEqual(['toast No enter here.']);
  });

  it('E shows the reason when exit refuses, and nothing when a command is done', () => {
    const c = parked({ keeper: Keeper.PLAYER }),
      t = actions({ cars: [c] });
    t.a.action(); // in: done, so no toast for the line
    expect(t.calls).toEqual([]);
    c.v = 20;
    t.a.action();
    expect(t.calls).toEqual(['toast Slow down before you get out.']);
    expect(t.game.inCar).toBe(true);
  });

  it('a run is done or refused: execute says which, and a typed line shows no toast', () => {
    const c = parked({ keeper: Keeper.PLAYER }),
      t = actions({ cars: [c] });
    expect(t.commands.execute('exit')).toEqual({
      ok: false,
      text: 'You are not in a car.',
      code: ACTION_REFUSAL.NOT_DRIVING,
    });
    expect(t.commands.execute('enter')).toEqual({ ok: true, text: 'You are in the Volvo.' });
    expect(t.commands.execute('enter')).toMatchObject({ ok: false, code: ACTION_REFUSAL.ALREADY_DRIVING });
    c.v = 20;
    expect(t.commands.execute('exit')).toEqual({
      ok: false,
      text: 'Slow down before you get out.',
      code: ACTION_REFUSAL.TOO_FAST,
    });
    c.v = 0;
    expect(t.commands.execute('exit')).toEqual({ ok: true, text: 'You got out of the Volvo.' });
    expect(t.calls).toEqual([]); // the console shows the line; only E toasts a reason
  });

  it('enter gets you into the car in reach without a key, as taking it by E does', () => {
    const c = parked(),
      t = actions({ cars: [c] });
    expect(t.commands.run('enter', 'test')).toBe('You are in the Volvo.');
    expect(t.game.pcar).toBe(c);
    expect(c.keeper).toBe('player');
    expect(t.calls).toEqual(['toast You took the Volvo. Nobody noticed.', 'stolen 1']);
    expect(t.commands.run('enter', 'test')).toBe('You are already in the Volvo.');
    expect(t.ran).toEqual(['enter from test', 'enter from test']);
  });

  it('enter says why not: no car, a car for sale, inside a house, a menu open, before Start, or under a title card', () => {
    expect(actions().commands.run('enter')).toBe('No car in reach.');
    const lot = actions({ cars: [parked({ saleKr: 2000 })] });
    expect(lot.commands.run('enter')).toBe('The Volvo is for sale at Skroten.');
    expect(lot.calls).toEqual([]); // the price is what E asks, not what enter does
    const home = actions({ cars: [parked()], inside: { kind: 'safe', name: 'Storgatan', x: 0, z: 0 } });
    expect(home.commands.run('enter')).toBe('You are inside a house.');
    const shopping = actions({ cars: [parked()], menuOpen: true });
    expect(shopping.commands.run('enter')).toBe('Close the menu first.');
    const waiting = actions({ cars: [parked()] });
    waiting.game.started = false;
    expect(waiting.commands.run('enter')).toBe('Press Start first.');
    waiting.game.started = true;
    waiting.game.titleCardT = 1;
    expect(waiting.commands.run('exit')).toBe('Wait a moment.');
    const roof = actions({ cars: [parked()] });
    roof.game.onRoof = true;
    expect(roof.commands.run('enter')).toBe('Get down from the roof first.');
    for (const t of [lot, home, shopping, waiting, roof]) expect(t.game.inCar).toBe(false);
  });

  it('exit gets you out, and says so when you are on foot or too fast', () => {
    const c = parked(),
      t = actions({ cars: [c] });
    expect(t.commands.run('exit')).toBe('You are not in a car.');
    t.commands.run('enter');
    c.v = 20;
    expect(t.commands.run('exit')).toBe('Slow down before you get out.');
    expect(t.game.inCar).toBe(true);
    c.v = 0;
    expect(t.commands.run('exit')).toBe('You got out of the Volvo.');
    expect(t.game.inCar).toBe(false);
    expect(c.mode).toBe('idle');
  });

  it("exit gets you out on Skroten's ring too: the offer is what E asks first", () => {
    const t = actions({ cars: [parked()], skroten: true });
    t.commands.run('enter');
    expect(t.commands.run('exit')).toBe('You got out of the Volvo.');
    expect(t.calls).not.toContain('skroten');
  });

  it('a typed skroten refuses while you roll, as E offers nothing then', () => {
    const c = parked(),
      t = actions({ cars: [c], skroten: true });
    t.commands.run('enter');
    c.v = 20;
    expect(t.commands.execute('skroten')).toMatchObject({ ok: false, code: ACTION_REFUSAL.TOO_FAST });
    expect(t.calls).not.toContain('skroten');
    c.v = 0;
    expect(t.commands.execute('skroten')).toMatchObject({ ok: true });
    expect(t.calls).toContain('skroten');
  });

  it('names each refusal, so code never has to match the sentence', () => {
    const code = (o: Parameters<typeof actions>[0], line: string, before?: (t: ReturnType<typeof actions>) => void) => {
      const t = actions(o);
      before?.(t);
      const outcome = t.commands.execute(line);
      return outcome.ok ? undefined : outcome.code;
    };
    const safe: Place = { kind: 'safe', name: 'Storgatan', x: 0, z: 0 };
    expect(code({}, 'enter')).toBe(ACTION_REFUSAL.NO_CAR_IN_REACH);
    expect(code({ cars: [parked({ saleKr: 2000 })] }, 'enter')).toBe(ACTION_REFUSAL.CAR_FOR_SALE);
    expect(code({ cars: [parked()], inside: safe }, 'enter')).toBe(ACTION_REFUSAL.INDOORS);
    expect(code({ cars: [parked()], menuOpen: true }, 'enter')).toBe(ACTION_REFUSAL.MENU_OPEN);
    expect(
      code({ cars: [parked()] }, 'enter', t => {
        t.game.onRoof = true;
      }),
    ).toBe(ACTION_REFUSAL.ON_ROOF);
    expect(code({ menuOpen: true }, 'exit')).toBe(ACTION_REFUSAL.MENU_OPEN);
    expect(
      code({}, 'enter', t => {
        t.game.started = false;
      }),
    ).toBe(ACTION_REFUSAL.NOT_STARTED);
    expect(
      code({}, 'exit', t => {
        t.game.titleCardT = 1;
      }),
    ).toBe(ACTION_REFUSAL.TITLE_CARD);
    expect(code({ cars: [parked()] }, 'enter')).toBeUndefined(); // done: no code
  });

  it('E with nothing to do runs no command and shows no toast', () => {
    const t = actions();
    t.a.action();
    expect(t.ran).toEqual([]);
    expect(t.calls).toEqual([]);
  });

  it('both take no words, run outside dev mode and explain themselves, as every command E runs does', () => {
    const t = actions();
    expect(t.commands.run('enter now')).toBe('Too many words. Usage: enter');
    expect(t.commands.run('help exit')).toBe(
      'exit: get out of the car you drive, or off what you ride\nWhat E does in a car, once it is slow enough, or on a horse (lab horses): at a trot or faster you jump off and land hard.\nExamples:\n  exit',
    );
    const players = new Commands({ allowed: access => access === 'player' });
    new Actions(t.deps).registerCommands(players);
    // and the rest of what E does, each a command of its own (action-offers.ts)
    expect(players.names()).toEqual([
      'climb',
      'close-menu',
      'enter',
      'exit',
      'gateway',
      'get-down',
      'go-outside',
      'hang-out',
      'help',
      'hide',
      'knock',
      'pet-cat',
      'pet-dog',
      'pick-up',
      'price',
      'put-away-wand',
      'remote',
      'shop',
      'skroten',
      'talk',
      'talk-keeper',
      'talk-pelle',
    ]);
  });
});

describe('what E does, as commands typed or run by a script', () => {
  it('acts only on what is in reach, and names the refusal when nothing is', () => {
    const away = actions();
    for (const line of ['pet-dog', 'talk-pelle', 'hide', 'shop', 'pet-cat', 'knock', 'price', 'climb', 'remote'])
      expect(away.commands.execute(line, 'test')).toMatchObject({ ok: false, code: 'not-in-reach' });
    expect(away.calls).toEqual([]);
    const near = actions({ dog: true, owner: true });
    expect(near.commands.execute('pet-dog', 'test').ok).toBe(true);
    expect(near.commands.execute('talk-pelle', 'test').ok).toBe(true);
    expect(near.calls).toEqual(['dog', 'owner']);
  });

  it('runs the same rule E does: a safehouse door, the kiosk, a menu', () => {
    const house = { kind: 'safe', name: 'Göransgatan', x: 0, z: 0 } as Place,
      kiosk = { kind: 'kiosk', name: 'Kiosken', x: 0, z: 0 } as Place;
    const at = actions({ place: house });
    at.commands.execute('hide', 'test');
    const shop = actions({ place: kiosk });
    shop.commands.execute('shop', 'test');
    const menu = actions({ menuOpen: true });
    menu.commands.execute('close-menu', 'test');
    expect([...at.calls, ...shop.calls, ...menu.calls]).toEqual(['enter Göransgatan', 'kiosk', 'closeMenu']);
  });

  it('refuses on a roof what is below, and behind an open menu all but closing it, as enter does', () => {
    const kiosk = { kind: 'kiosk', name: 'Kiosken', x: 0, z: 0 } as Place,
      t = actions({ place: kiosk, cat: { owned: true, name: 'Misse' } as Cat });
    t.game.onRoof = true;
    expect(t.commands.execute('shop', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.ON_ROOF });
    t.game.onRoof = false;
    const menu = actions({ cat: { owned: true, name: 'Misse' } as Cat, menuOpen: true });
    expect(menu.commands.execute('hang-out', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.MENU_OPEN });
    expect(menu.commands.execute('close-menu', 'test').ok).toBe(true);
    expect([...t.calls, ...menu.calls]).toEqual(['closeMenu']);
  });

  it('closes only the menu plate: behind the garage or the pause menu, E does nothing and close-menu refuses', () => {
    const garage = actions({ cat: { owned: true } as Cat, menuOpen: true, plateOpen: false });
    garage.a.action();
    expect(garage.commands.execute('close-menu', 'test')).toMatchObject({ ok: false, code: 'menu-open' });
    expect(garage.calls).toEqual([]);
  });

  it('remote takes no toy from up on a roof, but puts the remote down there', () => {
    let steering: ToyKind | null = null;
    const remote = (calls: string[]) => ({
      get steering() {
        return steering;
      },
      prompt: 'Take the remote',
      nearM: null,
      plate: null,
      buildPrompt: null,
      putDownKey: 'E',
      rangePrompt: null,
      press: () => {
        calls.push(steering ? 'put down' : 'take');
        steering = steering ? null : ToyKind.CAR;
        return true;
      },
      pressFromRange: () => false,
    });
    const t = actions({ remote });
    t.game.onRoof = true;
    expect(t.commands.execute('remote', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.ON_ROOF });
    expect(t.calls).toEqual([]);
    steering = ToyKind.CAR;
    expect(t.commands.execute('remote', 'test').ok).toBe(true);
    expect(t.calls).toEqual(['put down']);
    t.game.onRoof = false;
    t.game.inCar = true;
    t.game.ride = ridden();
    expect(t.commands.execute('remote', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.ALREADY_DRIVING });
    expect(t.calls).toEqual(['put down']);
  });

  it('puts the wand away on E whatever holds you, knocked flat too', () => {
    const t = actions();
    (t.deps as { wandOut: boolean }).wandOut = true;
    t.down.on = true;
    t.a.action();
    expect(t.calls).toEqual(['wand away']);
  });

  it('refuses before Start and while knocked flat, as enter does', () => {
    const t = actions({ dog: true });
    t.game.started = false;
    expect(t.commands.execute('pet-dog', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.NOT_STARTED });
    t.game.started = true;
    t.down.on = true;
    expect(t.commands.execute('pet-dog', 'test')).toMatchObject({ ok: false, code: ACTION_REFUSAL.KNOCKED_DOWN });
    expect(t.calls).toEqual([]);
  });
});

describe('Actions after a chase or a crash', () => {
  it('busted puts you at Torget at full health under Gripen!', () => {
    const c = parked(),
      t = actions({ cars: [c] });
    t.a.action();
    t.a.busted();
    expect(t.game.inCar).toBe(false);
    expect(t.mesh.visible).toBe(true);
    expect([t.player.x, t.player.z]).toEqual([HOME.x, HOME.z]);
    expect(t.health.hp).toBe(HP_MAX);
    expect(t.calls.at(-1)).toBe('title card Gripen!');
  });

  it('busted holds you still at once, before the caught event shows its card after the step', () => {
    const t = actions(),
      raised: string[] = [];
    t.deps.events = { emit: name => void raised.push(name) }; // queued, not delivered: no card yet
    t.a.busted(2);
    expect(raised).toEqual(['caught']);
    expect(t.calls).not.toContain('title card Gripen!');
    expect(t.game.titleCardT).toBe(TITLE_CARD_S); // so E, a jump or an emote waits, as under the card
  });

  it('busted asks the radio on the spot you were caught, and shows its line on the Gripen! card', () => {
    const t = actions();
    t.player.x = 120;
    t.player.z = -40;
    let at: [number, number] | null = null;
    t.radio.say = (_e, p) => {
      at = p ? [p.x, p.z] : null;
      return '”Ja känner din mor, ska du veta.”';
    };
    t.a.busted();
    expect(at).toEqual([120, -40]); // not Torget, where Gripen! puts you
    expect(t.screens.at(-1)).toBe(
      'Busted. The police drop you off at Torget.\nPolice radio: ”Ja känner din mor, ska du veta.”',
    );
    expect(t.cardSecs.at(-1)).toBe(toastSecs(t.screens.at(-1) ?? '')); // long enough to read the line, as a toast with one
    expect(t.cardSecs.at(-1)).toBeGreaterThan(3); // outlasts a plain card's 3 s
  });

  it('a Gripen! card with no radio line stays up its usual time', () => {
    const t = actions();
    t.a.busted();
    expect(t.cardSecs.at(-1)).toBeUndefined();
  });

  it('busted fines you by the stars you had, never more than you have', () => {
    const t = actions({ kr: 1000 });
    t.a.busted(3);
    expect(t.wallet.kr).toBe(1000 - 3 * FINE_PER_STAR_KR);
    expect(t.screens.at(-1)).toBe('Busted. The police fine you 300 riksdaler and drop you off at Torget.');
    const poor = actions({ kr: 0 });
    poor.a.busted(3);
    expect(poor.wallet.kr).toBe(0);
    expect(poor.screens.at(-1)).toBe('Busted. The police drop you off at Torget.');
  });

  it('R without stars just takes you to Torget', () => {
    const t = actions({ kr: 500 });
    t.a.backToTorget();
    expect([t.player.x, t.player.z]).toEqual([HOME.x, HOME.z]);
    expect(t.wallet.kr).toBe(500);
    expect(t.calls).toEqual(['abandon']); // a night heist ends: R is no way out with the loot either
  });

  it('R with stars is Gripen!, so it is no escape from the police', () => {
    const t = actions({ stars: 2, kr: 500 });
    t.a.backToTorget();
    expect(t.wanted.stars).toBe(0);
    expect(t.wallet.kr).toBe(500 - 2 * FINE_PER_STAR_KR);
    expect(t.calls).toEqual(['clear', 'caught', 'title card Gripen!']); // a night heist ends too
  });

  it('a knock-out with stars is Gripen!, without them Däckad! and a line after', () => {
    const chased = actions({ stars: 2 });
    chased.a.knockedOut();
    expect(chased.wanted.stars).toBe(0);
    expect(chased.calls).toEqual(['clear', 'caught', 'title card Gripen!']);

    const t = actions();
    t.a.knockedOut();
    expect(t.calls).toEqual(['abandon', 'title card Däckad!', 'later ”Va hände? Ja minns ingenting.”']);
    expect(t.health.hp).toBe(HP_MAX);
    expect(t.screens.at(-1)).toBe('Knocked out. You come to at the health centre.');
  });

  it('drowning takes you to Torget with the stars cleared, as Gripen! does, but with no fine (#92)', () => {
    const t = actions({ stars: 3, kr: 500 });
    t.stamina.leftS = 0;
    t.player.x = 300;
    t.a.drowned();
    expect([t.player.x, t.player.z]).toEqual([HOME.x, HOME.z]);
    expect(t.wanted.stars).toBe(0);
    expect(t.wallet.kr).toBe(500); // the police didn't catch you
    expect(t.health.hp).toBe(HP_MAX);
    expect(t.stamina.leftS).toBe(STAMINA_S); // fished out and rested
    // a night heist ends as on R or a knock-out, not as caught: nobody caught you
    expect(t.calls).toEqual(['clear', 'abandon', 'title card Drunknad!']);
    expect(t.screens.at(-1)).toBe('You ran out of strength. Someone fished you out and dropped you off at Torget.');
  });

  it('a knock-out wakes you outside the health centre, facing its doors, wherever you were', () => {
    const t = actions({ places: [{ kind: 'safe', name: 'Storgatan', x: 1, z: 0 }] }); // not at a safehouse, however near
    t.view.camYaw = 2;
    t.a.knockedOut();
    const doors = landmarkPoint(HEALTH_CENTRE, HEALTH_CENTRE.masses.porch.u1, 8.3),
      [dx, dz] = [doors.x - t.player.x, doors.z - t.player.z];
    expect(Math.hypot(dx, dz)).toBeCloseTo(2.6);
    // the camera looks along (sin yaw, -cos yaw)
    expect(Math.sin(t.view.camYaw)).toBeCloseTo(dx / 2.6);
    expect(Math.cos(t.view.camYaw)).toBeCloseTo(-dz / 2.6);
    expect(t.player.h).toBe(t.view.camYaw);
  });
});

describe('riding a horse (lab horses)', () => {
  // a horse ready for you, as the horses lab makes it, recording what is done to it
  function horse(v = 0) {
    const done: string[] = [],
      ride = { x: 0, z: 0, h: 0, v, keeper: Keeper.VILLAGE, dmg: 0 },
      c: RideControl = {
        ride,
        noun: 'horse',
        name: 'Sir Kaffekask',
        get tooFastToStepOff() {
          return ride.v > 3.2;
        },
        radiusM: 0.9,
        view: { distM: 7, distPerMs: 0.1, lookM: 2 },
        step: () => void done.push('step'),
        bumped: () => void done.push('bumped'),
        letGo: () => void done.push('let go'),
        sendHome: () => void done.push('home'),
      };
    return { c, done };
  }

  it('puts you on it, with your hands empty, looking where it faces', () => {
    const { a, game, view, stowed } = actions(),
      { c } = horse();
    c.ride.h = 1;
    a.getOnRide(c);
    expect(game.ride).toBe(c.ride);
    expect(game.inCar).toBe(false);
    expect(a.rideControl).toBe(c);
    expect(stowed.n).toBe(1);
    expect(view.camYaw).toBe(1);
  });

  it('refuses a car and what needs you on foot with "Get off the horse first."', () => {
    const { a, commands } = actions({ cars: [parked()] });
    a.getOnRide(horse().c);
    expect(a.offFirst).toBe('Get off the horse first.');
    expect(commands.execute('enter', 'input')).toMatchObject({ ok: false, text: 'Get off the horse first.' });
    expect(commands.execute('talk', 'input')).toMatchObject({ ok: false, text: 'Get off the horse first.' });
  });

  it('exit steps you off at a walk, and at a trot you jump off and land hard', () => {
    const slow = actions(),
      walk = horse(1);
    slow.a.getOnRide(walk.c);
    expect(slow.commands.execute('exit', 'input')).toMatchObject({ ok: true, text: 'You got off Sir Kaffekask.' });
    expect(slow.game.ride).toBeNull();
    expect(slow.a.rideControl).toBeNull();
    expect(walk.done).toEqual(['let go']);
    expect(slow.calls.filter(l => l.startsWith('thrown'))).toEqual([]);
    const fast = actions(),
      gallop = horse(12);
    fast.a.getOnRide(gallop.c);
    expect(fast.commands.execute('exit', 'input')).toMatchObject({ ok: true, text: 'You jumped off Sir Kaffekask.' });
    expect(fast.calls.filter(l => l.startsWith('thrown'))).toEqual(['thrown 0.0 -3.0 30']); // on, the way it went (north), hurt by how fast
  });

  it('steps you off on your feet at any speed when a script moves you, and a car hit throws you off', () => {
    const moved = actions(),
      gallop = horse(16);
    moved.a.getOnRide(gallop.c);
    moved.a.stepOffRide();
    expect(moved.game.ride).toBeNull();
    expect(gallop.done).toEqual(['let go']);
    expect(moved.calls.filter(l => l.startsWith('thrown'))).toEqual([]);
    const hit = actions(),
      walk = horse(2);
    hit.a.getOnRide(walk.c);
    hit.a.throwOffRide(2, 0, 12);
    expect(hit.game.ride).toBeNull();
    expect(walk.done).toEqual(['let go']);
    expect(hit.calls.filter(l => l.startsWith('thrown'))).toEqual(['thrown 2.0 0.0 12']);
  });

  it('sends it home when you are caught on it', () => {
    const { a, game, wanted } = actions({ stars: 2 }),
      { c, done } = horse(5);
    a.getOnRide(c);
    wanted.stars = 2;
    a.backToTorget();
    expect(game.ride).toBeNull();
    expect(done).toEqual(['home']);
  });
});
