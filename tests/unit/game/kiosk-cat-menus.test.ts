import { describe, expect, it } from 'vitest';
import { KioskSide } from '#game/cast/kiosk-keeper';
import { CAT_TREAT, type Cat, CatState, treatsOf } from '#game/cats';
import { brokeLine, KORV_KR, TREATS_KR } from '#game/economy';
import { HP_MAX, KORV_HP } from '#game/health';
import { KioskCatMenus, type KioskCatMenusDeps } from '#game/kiosk-cat-menus';
import { KIOSK_GREETING_LINES, KIOSK_PLAIN_GREETING, KioskVisit, KioskVisits } from '#game/kiosk-visits';
import type { MenuItem } from '#game/pets';
import type { Place } from '#game/places';
import { give, Items } from '#game/sim/inventory';
import { newGameState } from '#game/state';

// The menus with a stub plate: `open` holds the last menu opened, and `choose` picks from it.
function menus(
  o: {
    hp?: number;
    treats?: number;
    kr?: number;
    side?: KioskSide;
    atKiosk?: boolean;
    stars?: number;
    outOfReach?: boolean;
  } = {},
) {
  const calls: string[] = [];
  const hours = { side: o.side ?? KioskSide.DAY };
  let open: {
    kind: string;
    title: string;
    items: MenuItem[];
    pick: (k: string) => void;
    stay?: (() => boolean) | null;
  } | null = null;
  const visits = new KioskVisits();
  const items = new Items();
  items.register(CAT_TREAT);
  const game = newGameState(),
    health = { hp: o.hp ?? 50, calm: 0, god: false },
    player = { x: 0, z: 0 },
    wallet = { kr: o.kr ?? 1000 };
  give(items, game.inventory, CAT_TREAT.id, o.treats ?? 0);
  const treats = () => treatsOf(game.inventory);
  const colony = {
    pet: () => {
      calls.push('pet');
      return !o.outOfReach; // whether the pet started: not past E's reach (cats.ts)
    },
    adopt: () => void calls.push('adopt'),
    decline: () => void calls.push('decline'),
    treat: () => true,
    play: () => void calls.push('play'),
    sendHome: () => void calls.push('home'),
  };
  const g: KioskCatMenusDeps = {
    game,
    items,
    player,
    colony,
    health,
    openMenu: (kind, title, items, pick, stay) => {
      open = { kind, title, items, pick, stay };
    },
    esc: t => t,
    toast: m => void calls.push('toast ' + m),
    scratch: () => void calls.push('scratch'),
    potato: () => void calls.push('potato'),
    wallet,
    nearPlace: () => (o.atKiosk ? ({ kind: 'kiosk' } as Place) : null),
    get kioskSide() {
      return hours.side;
    },
    visits,
    stars: o.stars ?? 0,
    showHeart: () => void calls.push('heart'),
    drawPets: () => {},
    drawTreats: () => void calls.push('treats ' + treats()),
    drawHealth: () => {},
  };
  const choose = (k: string) => open!.pick(k);
  return {
    m: new KioskCatMenus(g),
    hours,
    visits,
    calls,
    game,
    treats,
    health,
    player,
    wallet,
    menu: () => open,
    choose,
  };
}

describe('the kiosk', () => {
  it("greets you on the menu's title, and notices the sirens while you're wanted", () => {
    expect(
      (() => {
        const t = menus();
        t.m.openKiosk();
        return t.menu()!.title;
      })(),
    ).toBe(KIOSK_PLAIN_GREETING);
    const t = menus({ stars: 1 });
    t.m.openKiosk();
    expect(KIOSK_GREETING_LINES[KioskVisit.AFTER_TROUBLE]).toContain(t.menu()!.title);
  });

  it('counts no visit while it is shut, so the next day it opens still greets you as new', () => {
    const t = menus({ side: KioskSide.SHUT });
    t.m.openKiosk();
    expect(t.calls).toEqual(['toast ”Dä ä stängt. Ja har öppet 5 te 17.”']);
    t.hours.side = KioskSide.DAY;
    t.m.openKiosk();
    expect(t.menu()!.title).toBe(KIOSK_PLAIN_GREETING);
  });

  it('turns you away with when it opens while the shutter is down, and sells nothing', () => {
    const t = menus({ side: KioskSide.SHUT });
    t.m.openKiosk();
    expect(t.menu()).toBeNull();
    expect(t.calls).toEqual(['toast ”Dä ä stängt. Ja har öppet 5 te 17.”']);
  });

  it('stays shut at the front on her night side too, which is round the back', () => {
    const t = menus({ side: KioskSide.NIGHT });
    t.m.openKiosk();
    expect(t.menu()).toBeNull();
    expect(t.calls).toEqual(['toast ”Dä ä stängt. Ja har öppet 5 te 17.”']);
  });

  it('shuts the menu when the shutter comes down, and she says why', () => {
    const t = menus({ atKiosk: true });
    t.m.openKiosk();
    expect(t.menu()!.stay!()).toBe(true);
    expect(t.calls).toEqual([]);
    t.hours.side = KioskSide.SHUT;
    expect(t.menu()!.stay!()).toBe(false);
    expect(t.calls).toEqual(['toast ”Dä ä stängt. Ja har öppet 5 te 17.”']);
  });

  it('charges for what it sells, and sells nothing to someone who cannot pay', () => {
    const t = menus({ hp: 50, kr: KORV_KR + TREATS_KR });
    t.m.openKiosk();
    t.choose('korv');
    t.choose('treats');
    expect(t.wallet.kr).toBe(0);
    expect(t.health.hp).toBe(50 + KORV_HP);
    expect(t.treats()).toBe(3);
    t.choose('treats');
    expect(t.treats()).toBe(3);
    expect(t.calls.at(-1)).toBe('toast ' + brokeLine(TREATS_KR));
  });

  it('sells treats a bag at a time, up to what fits in your pockets', () => {
    const t = menus({ treats: 7, kr: 1000 });
    t.m.openKiosk();
    t.choose('treats');
    expect(t.treats()).toBe(9);
    expect(t.wallet.kr).toBe(1000 - TREATS_KR); // a bag that doesn't all fit still costs a bag
    t.choose('treats');
    expect(t.treats()).toBe(9);
    expect(t.calls.at(-1)).toBe('toast ”Nämen, du har ju fickera fulla redan!”');
  });

  it('heals you with a korv, unless you are full', () => {
    const t = menus({ hp: 50 });
    t.m.openKiosk();
    t.choose('korv');
    expect(t.health.hp).toBe(50 + KORV_HP);
    const full = menus({ hp: HP_MAX });
    full.m.openKiosk();
    full.choose('korv');
    expect(full.health.hp).toBe(HP_MAX);
  });

  it('scratches a trisslott', () => {
    const t = menus();
    t.m.openKiosk();
    t.choose('triss');
    expect(t.calls).toEqual(['scratch']);
  });

  it('starts a round of het potatis', () => {
    const t = menus();
    t.m.openKiosk();
    t.choose('potato');
    expect(t.calls).toEqual(['potato']);
  });
});

describe('the cat menus', () => {
  const cat = (o: Partial<Cat> = {}) => ({ x: 1, z: 0, name: 'Misse', state: CatState.SIT, owned: false, ...o }) as Cat;

  it('pets a cat, and asks nothing until the pet lands', () => {
    const t = menus();
    t.m.petCat(cat());
    expect(t.calls).toEqual(['pet']);
    expect(t.menu()).toBe(null);
  });

  it("says to go closer when Klappa is chosen from your own cat's menu out of reach", () => {
    const t = menus({ outOfReach: true });
    t.m.petCat(cat({ owned: true }));
    expect(t.calls).toEqual(['pet', 'toast Go closer to pet Misse.']);
  });

  it('a pet that lands shows the heart, and asks nothing unless the cat is ready', () => {
    const t = menus();
    t.m.petted(cat(), false);
    expect(t.calls).toEqual(['heart']);
    expect(t.menu()).toBe(null);
  });

  it('asks whether a stray ready to adopt comes home with you', () => {
    const t = menus();
    t.m.petted(cat(), true);
    expect(t.menu()!.kind).toBe('adopt');
    t.choose('adopt');
    expect(t.calls).toEqual(['heart', 'adopt', 'heart']);
  });

  it('closes a cat menu once you walk away, or it bolts', () => {
    const t = menus(),
      k = cat();
    t.m.petted(k, true);
    const stay = t.menu()!.stay!;
    expect(stay()).toBe(true);
    t.player.x = 9;
    expect(stay()).toBe(false);
    t.player.x = 0;
    k.state = CatState.FLEE;
    expect(stay()).toBe(false);
  });

  it('offers your own cat a treat only while you have one', () => {
    const none = menus();
    none.m.openOwnCat(cat({ owned: true }));
    expect(none.menu()!.items.map(([k]) => k)).toEqual(['pet', 'play', 'home', 'no']);
    const some = menus({ treats: 2 });
    some.m.openOwnCat(cat({ owned: true }));
    expect(some.menu()!.items.map(([k]) => k)).toEqual(['pet', 'treat', 'play', 'home', 'no']);
  });
});
