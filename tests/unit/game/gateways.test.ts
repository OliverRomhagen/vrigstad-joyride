import { describe, expect, it, vi } from 'vitest';
import { Commands, refuse } from '#game/commands';
import { Gateways, type GatewaysDeps, SEEN_KEY } from '#game/gateways';
import { MenuKey } from '#game/menu-key';
import { ModeNow } from '#game/menu-tabs.svelte';
import { HOME } from '#game/player';
import {
  arenaSite,
  GatewayId,
  type GatewaySite,
  gatewayMark,
  gilletNoticeSite,
  hagabananSite,
  type ModeGateway,
  rcStandSite,
  skjutbananSite,
  spotBeside,
  wardrobeSite,
} from '#game/sim/gateways';
import { NoteId } from '#game/sim/notes';

const rc = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
  haga = hagabananSite({ x: 100, z: 0, h: 0 }),
  hagaMode = haga.gateway as ModeGateway, // what the motocross says: a mode's
  wardrobe = wardrobeSite({ x: 200, z: 0 });

/** A game with both gateways, the lines they run recorded, and the menu plate's last menu kept to press. */
function setUp(over: Partial<GatewaysDeps> = {}, labs: string[] = []) {
  const ran: string[] = [],
    commands = new Commands(),
    store = new Map<string, string>(),
    menus: { title: string; items: [string, string][]; pick: (k: string) => void; note: string | null }[] = [];
  commands.register('go', {
    help: 'a stand-in',
    run: a => {
      ran.push('go ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('rc', {
    help: 'a stand-in',
    run: a => {
      ran.push('rc ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('macro', {
    help: 'a stand-in',
    run: a => {
      ran.push('macro ' + a.join(' '));
      return 'ok';
    },
  });
  // seen: a police car sees the door, so `hide` keeps you outside, though it isn't refused (as action-offers.ts's)
  const where = { inside: false, seen: false };
  commands.register('look', {
    help: 'a stand-in',
    run: a => {
      ran.push('look ' + a.join(' '));
      return 'ok';
    },
  });
  commands.register('hide', {
    help: 'a stand-in: in through the door you stand at',
    run: () => {
      ran.push('hide');
      if (where.seen) return 'You stay outside.';
      where.inside = true;
      return 'ok';
    },
  });
  const player = { x: rc.x, z: rc.z },
    game = { started: true, inCar: false },
    deps: GatewaysDeps = {
      sites: [rc, haga],
      player,
      game,
      inside: () => where.inside,
      labOn: id => labs.includes(id),
      labLoaded: () => true,
      inRoom: false,
      wanted: () => false,
      commands,
      openMenu: (_kind, title, items, pick, _stay, note) => {
        menus.push({ title, items, pick, note: note ?? null });
      },
      toast: vi.fn(),
      readNote: vi.fn(() => true),
      standAt: vi.fn((x: number, z: number) => {
        player.x = x;
        player.z = z;
      }),
      reloadWith: vi.fn(),
      pending: null,
      forgetPending: vi.fn(),
      storage: () => ({ getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }),
      plate: { hidden: true, textContent: '' } as HTMLElement,
      modeNow: new ModeNow(),
      ...over,
    };
  return { gateways: new Gateways(deps), deps, ran, menus, store, player, game, commands, where };
}

describe('a gateway without a lab', () => {
  it('runs its lines on E and puts you in its mode', () => {
    const { gateways, deps, ran, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    expect(gateways.offer).toMatchObject({ label: 'Ride the motocross', run: 'gateway', mark: 'gateway:hagabanan' });
    expect(gateways.press()).toBe(true);
    expect(ran).toEqual(['macro hagabanan']);
    expect(gateways.on).toBe('hagabanan');
    expect(deps.modeNow.name).toBe("Hagabanan's motocross");
    expect(deps.plate.hidden).toBe(false);
  });

  it('offers to leave at the gateway, and E there puts you back beside it', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(gateways.offer?.label).toBe('Leave the motocross');
    gateways.press();
    const at = spotBeside(haga);
    expect(deps.standAt).toHaveBeenCalledWith(at.x, at.z, at.h);
    expect(gateways.on).toBeNull();
    expect(deps.modeNow.name).toBeNull();
    expect(deps.plate.hidden).toBe(true);
  });

  it('stays out of the mode when a line is refused, and says why', () => {
    const refusing = new Commands();
    refusing.register('macro', { help: 'a stand-in', run: () => refuse('no-bike', 'No bike here.') });
    const { gateways, deps, player } = setUp({ commands: refusing });
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledWith('No bike here.', 2.5);
  });

  it('is out of reach in a car and away from it, so E does what else is there', () => {
    const { gateways, player, game } = setUp();
    player.x = 50;
    expect(gateways.press()).toBe(false);
    player.x = haga.x;
    player.z = haga.z;
    game.inCar = true;
    expect(gateways.offer).toBeNull();
    expect(gateways.press()).toBe(false);
  });

  it('ends its mode where you are on a respawn, without moving you, and laughs only on Gripen!', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    vi.mocked(deps.toast).mockClear();
    gateways.end();
    expect(gateways.on).toBeNull();
    expect(deps.standAt).not.toHaveBeenCalled();
    expect(deps.toast).not.toHaveBeenCalled(); // R or Back to Torget: you chose to go
    gateways.press();
    gateways.end(true);
    expect(deps.toast).toHaveBeenLastCalledWith(hagaMode.saysEnded, 3);
  });

  it('refuses the Play tab’s Leave while the police are after you, away from the gateway', () => {
    let stars = true;
    const { gateways, deps, player } = setUp({ wanted: () => stars });
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x += 300;
    gateways.leave();
    expect(gateways.on).toBe(haga.gateway.id);
    expect(deps.toast).toHaveBeenLastCalledWith('Lose the police first.', 2.5);
    stars = false;
    gateways.leave();
    expect(gateways.on).toBeNull();
  });
});

describe('a mode left from inside it', () => {
  it('puts you back beside its gateway with its goodbye, as its Leave does', () => {
    const { gateways, deps, player } = setUp();
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x += 300; // out on the course, far from the gateway
    vi.mocked(deps.toast).mockClear();
    gateways.seeOut();
    const at = spotBeside(haga);
    expect(deps.standAt).toHaveBeenLastCalledWith(at.x, at.z, at.h);
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledOnce();
    expect(deps.toast).toHaveBeenCalledWith(hagaMode.saysOut[0]);
  });

  it("says goodbye once when its own leave lines end the mode, as the arena's do", () => {
    const range = skjutbananSite(),
      { gateways, deps, player, commands } = setUp({ sites: [rc, haga, range] });
    commands.register('practice', {
      help: 'a stand-in that ends the mode from inside, as `arena off` does',
      run: () => {
        gateways.seeOut();
        return 'ok';
      },
    });
    player.x = range.x;
    player.z = range.z;
    gateways.press();
    vi.mocked(deps.toast).mockClear();
    gateways.leave();
    expect(gateways.on).toBeNull();
    expect(deps.toast).toHaveBeenCalledOnce();
  });
});

describe('a lab gateway', () => {
  it('tags its offer as a lab', () => {
    expect(setUp().gateways.offer).toMatchObject({
      label: "Borrow Lillebror's RC toys",
      run: 'gateway',
      notes: [{ kind: 'tag', text: 'Lab' }],
    });
  });

  it('with its lab off, says the page loads again, and loads it with the lab and the gateway', () => {
    const { gateways, deps, menus, ran } = setUp();
    gateways.press();
    expect(menus[0]!.title).toBe('RC toys is an experiment');
    expect(menus[0]!.note).toMatch(/page loads again/);
    menus[0]!.pick(MenuKey.OK);
    expect(deps.reloadWith).toHaveBeenCalledWith('rc', 'rc-stand');
    expect(menus[1]!.items).toEqual([]); // nothing to press while it loads
    gateways.press(); // E again, after Esc closed it: the plate again, not a second reload
    expect(menus[2]!.title).toBe('Loading the page again…');
    expect(deps.reloadWith).toHaveBeenCalledTimes(1);
    expect(ran).toEqual([]);
  });

  it('does nothing on Not now', () => {
    const { gateways, deps, menus, ran } = setUp();
    gateways.press();
    menus[0]!.pick(MenuKey.NO);
    expect(deps.reloadWith).not.toHaveBeenCalled();
    expect(ran).toEqual([]);
  });

  it('with its lab on, says it once in this browser, then goes straight in', () => {
    const { gateways, menus, ran, store } = setUp({}, ['rc']);
    gateways.press();
    expect(menus[0]!.note).not.toMatch(/page loads again/);
    menus[0]!.pick(MenuKey.OK);
    expect(ran).toEqual([]); // the notice is still open as it picks: its setup screen would be refused
    gateways.press(); // E again before the update: no second notice over the way in
    expect(menus).toHaveLength(1);
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']); // behind the plane, with Lillebror's screen open
    expect(store.get(SEEN_KEY)).toBe('["rc"]');
    gateways.press(); // leave: its own lines, then back beside Lillebror
    gateways.press(); // and in again, with no notice
    expect(menus).toHaveLength(1);
    expect(ran).toEqual(['go rc', 'rc setup', 'go rc', 'go rc', 'rc setup']);
  });

  it("tidies its mode's things away when another gateway's mode starts", () => {
    const { gateways, menus, ran, player } = setUp({}, ['rc']);
    gateways.press();
    menus[0]!.pick(MenuKey.OK);
    gateways.update();
    expect(gateways.on).toBe('rc-stand');
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    expect(ran).toEqual(['go rc', 'rc setup', 'go rc', 'macro hagabanan']); // the toys handed back, then the motocross
    expect(gateways.on).toBe('hagabanan');
  });

  it('runs its way in after the reload, once the lab’s code is in', () => {
    let loaded = false;
    const { gateways, deps, ran, store, player } = setUp({ pending: 'rc-stand', labLoaded: () => loaded }, ['rc']);
    player.x = 30; // the way in runs wherever you start
    gateways.update();
    expect(ran).toEqual([]);
    loaded = true;
    gateways.update();
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']);
    expect(gateways.on).toBe('rc-stand');
    expect(deps.forgetPending).toHaveBeenCalledOnce();
    expect(store.get(SEEN_KEY)).toBe('["rc"]'); // its notice was said before the reload
  });

  it('waits for the lab’s code on E, when the lab is on and its notice seen', () => {
    let loaded = false;
    const { gateways, ran, store } = setUp({ labLoaded: () => loaded }, ['rc']);
    store.set(SEEN_KEY, '["rc"]');
    gateways.press();
    expect(ran).toEqual([]); // its setup isn't there to open yet
    loaded = true;
    gateways.update();
    expect(ran).toEqual(['go rc', 'rc setup']);
  });

  it('drops the way in when you walk off before the lab’s code is in', () => {
    let loaded = false;
    const { gateways, deps, ran, store, player } = setUp({ labLoaded: () => loaded }, ['rc']);
    store.set(SEEN_KEY, '["rc"]');
    gateways.press();
    player.x += 10;
    gateways.update();
    loaded = true;
    gateways.update();
    expect(ran).toEqual([]); // not sent back to Lillebror
    expect(gateways.on).toBeNull();
    expect(deps.standAt).not.toHaveBeenCalled();
  });

  it('drops the way in after the reload when you walk off from where you start', () => {
    let loaded = false;
    const { gateways, ran, player } = setUp({ pending: 'rc-stand', labLoaded: () => loaded }, ['rc']);
    gateways.update(); // where you start
    player.z += 10;
    loaded = true;
    gateways.update();
    expect(ran).toEqual([]);
  });

  it('in a room, shows only to a player who has its lab on', () => {
    expect(setUp({ inRoom: true }).gateways.near()).toBeNull();
    expect(setUp({ inRoom: true }, ['rc']).gateways.near()).toBe(rc);
    // and its mark with it: shows is what the marks are drawn by
    expect(setUp({ inRoom: true }).gateways.shows(rc)).toBe(false);
    expect(setUp({ inRoom: true }, ['rc']).gateways.shows(rc)).toBe(true);
    expect(setUp({}).gateways.shows(rc)).toBe(true);
  });

  it('reads a broken saved list as none', () => {
    const { gateways, menus, store } = setUp({}, ['rc']);
    store.set(SEEN_KEY, '{oops');
    gateways.press();
    expect(menus).toHaveLength(1);
  });
});

describe("Gunnar's notice", () => {
  it('is nailed to the side of its tree towards where you start, facing there', () => {
    const trunk = { x: -15, z: 25, rM: 0.4 };
    const s = gilletNoticeSite(trunk);
    expect(s.onTree).toBe(true);
    expect(Math.hypot(s.x - trunk.x, s.z - trunk.z)).toBeCloseTo(0.4);
    const toHome = Math.atan2(HOME.x - trunk.x, -(HOME.z - trunk.z));
    expect(s.h).toBeCloseTo(toHome);
    expect(Math.hypot(HOME.x - s.x, HOME.z - s.z)).toBeLessThan(Math.hypot(HOME.x - trunk.x, HOME.z - trunk.z));
  });

  it('stands on its own post with no tree', () => {
    expect(gilletNoticeSite(null).onTree).toBeUndefined();
  });
});

describe('a gateway with a note pinned up', () => {
  it('offers to read the note, and E opens it with the way in as its button', () => {
    const notice = gilletNoticeSite(null);
    const { gateways, deps, player, commands, ran } = setUp({ sites: [notice] });
    commands.register('arena', {
      help: 'a stand-in',
      run: a => {
        ran.push('arena ' + a.join(' '));
        return 'ok';
      },
    });
    player.x = notice.x;
    player.z = notice.z;
    expect(gateways.offer).toMatchObject({ label: "Read the guild's notice", mark: 'gateway:gillet-notice' });
    expect(gateways.press()).toBe(true);
    expect(gateways.on).toBeNull(); // only read, so far
    const [note, action] = vi.mocked(deps.readNote).mock.calls[0]!;
    expect(note.id).toBe(NoteId.GILLET);
    expect(action.label).toBe("Go to the guild's arena");
    action.run();
    expect(ran).toEqual(['macro arena', 'arena setup']);
    expect(gateways.on).toBe('gillet-notice');
  });
});

describe('a gateway whose host is away (Galne Gunnar at night, #2677)', () => {
  const arena = arenaSite(),
    notice = gilletNoticeSite(null),
    hostIn = (s: GatewaySite) => s.gateway.id !== GatewayId.ARENA;

  it('offers nothing at his spot, and its ring goes, while his notice still leads to the arena', () => {
    const { gateways, player } = setUp({ sites: [arena, notice], hostIn });
    player.x = arena.x;
    player.z = arena.z;
    expect(gateways.near()).toBeNull();
    expect(gateways.offer).toBeNull();
    expect(gateways.press()).toBe(false); // E does what else is there
    expect(gateways.markShown(gatewayMark(arena))).toBe(false);
    player.x = notice.x;
    player.z = notice.z;
    expect(gateways.near()).toBe(notice);
    expect(gateways.markShown(gatewayMark(notice))).toBe(true);
    expect(gateways.markShown('kiosk')).toBe(true); // not a gateway's
  });

  it('offers his way in again once he is back', () => {
    let back = false;
    const { gateways, player } = setUp({ sites: [arena, notice], hostIn: s => back || hostIn(s) });
    player.x = arena.x;
    player.z = arena.z;
    expect(gateways.near()).toBeNull();
    back = true;
    expect(gateways.near()).toBe(arena);
    expect(gateways.markShown(gatewayMark(arena))).toBe(true);
  });

  it('has nobody see you off, or laugh when you are caught, once he has gone home while you were in the arena', () => {
    let back = true;
    const { gateways, deps, player, commands } = setUp({ sites: [arena, notice], hostIn: s => back || hostIn(s) });
    commands.register('arena', { help: 'a stand-in', run: () => 'ok' });
    player.x = arena.x;
    player.z = arena.z;
    gateways.press();
    back = false; // closing time while you play
    gateways.leave();
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toBe("You've left the arena. Gunnar is off duty.");
    back = true;
    gateways.press();
    back = false;
    gateways.end(true);
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toBe("You're out of the arena.");
  });

  it('has him see you off while he is at his post', () => {
    const { gateways, deps, player, commands } = setUp({ sites: [arena, notice], hostIn: () => true });
    commands.register('arena', { help: 'a stand-in', run: () => 'ok' });
    player.x = arena.x;
    player.z = arena.z;
    gateways.press();
    gateways.leave();
    expect(vi.mocked(deps.toast).mock.lastCall![0]).toMatch(/^Gunnar: /);
  });
});

describe('a wardrobe in a safehouse, a panel gateway indoors', () => {
  /** inside the house whose door ring the wardrobe is at */
  function inside(labs: string[] = [], over: Partial<GatewaysDeps> = {}) {
    const t = setUp({ sites: [rc, haga, wardrobe], ...over }, labs);
    t.player.x = wardrobe.x;
    t.player.z = wardrobe.z;
    t.where.inside = true;
    return t;
  }

  it('is no E and no ring: E stays the house’s Go outside, and B opens it', () => {
    const { gateways } = inside(['characters']);
    expect(gateways.offer).toBeNull();
    expect(gateways.second).toEqual({ kind: 'second', label: 'Open the wardrobe', run: 'gateway' });
    expect(gateways.marks.map(m => m.id)).not.toContain(gatewayMark(wardrobe));
  });

  it('is out of reach from the street, at the door it stands behind', () => {
    const { gateways, where } = inside(['characters']);
    where.inside = false;
    expect(gateways.near()).toBeNull();
    expect(gateways.second).toBeNull();
  });

  it('opens the character picker and nothing more: no mode, no plate, nothing said', () => {
    const { gateways, deps, ran, store } = inside(['characters']);
    store.set(SEEN_KEY, '["characters"]');
    expect(gateways.press()).toBe(true);
    expect(ran).toEqual(['look characters']);
    expect(gateways.on).toBeNull();
    expect(deps.plate.hidden).toBe(true);
    expect(deps.toast).not.toHaveBeenCalled();
    expect(gateways.press()).toBe(true); // again: open again, never a Leave
    expect(ran).toEqual(['look characters', 'look characters']);
  });

  it('leaves a mode you are in running behind the picker', () => {
    const { gateways, ran, store, player, where } = inside(['characters']);
    store.set(SEEN_KEY, '["characters"]');
    where.inside = false;
    player.x = haga.x;
    player.z = haga.z;
    gateways.press();
    player.x = wardrobe.x;
    player.z = wardrobe.z;
    where.inside = true;
    gateways.press();
    expect(ran).toEqual(['macro hagabanan', 'look characters']);
    expect(gateways.on).toBe('hagabanan');
  });

  it('with the lab off, says so and loads the page again with it on', () => {
    const { gateways, deps, menus, ran } = inside();
    gateways.press();
    expect(menus[0]!.title).toBe('The character picker is an experiment');
    menus[0]!.pick(MenuKey.OK);
    expect(deps.reloadWith).toHaveBeenCalledWith('characters', 'wardrobe');
    expect(ran).toEqual([]);
  });

  it('after the reload, takes you back inside the house before it opens the picker', () => {
    const t = setUp({ sites: [rc, haga, wardrobe], pending: 'wardrobe' }, ['characters']);
    t.player.x = wardrobe.x; // the reload starts you on the door ring, outside
    t.player.z = wardrobe.z;
    t.gateways.update();
    expect(t.ran).toEqual(['hide', 'look characters']);
    expect(t.where.inside).toBe(true);
  });

  it('after the reload, opens nothing when the house won’t let you in', () => {
    const t = setUp({ sites: [rc, haga, wardrobe], pending: 'wardrobe' }, ['characters']);
    t.where.seen = true;
    t.player.x = wardrobe.x;
    t.player.z = wardrobe.z;
    t.gateways.update();
    expect(t.ran).toEqual(['hide']);
    expect(t.where.inside).toBe(false);
  });

  it('pulls nobody back in who went outside while the lab’s code was on its way, without a reload', () => {
    let loaded = false;
    const { gateways, ran, store, where } = inside(['characters'], { labLoaded: () => loaded });
    store.set(SEEN_KEY, '["characters"]');
    gateways.press();
    where.inside = false; // Go outside, on the same door ring
    loaded = true;
    gateways.update();
    expect(ran).toEqual([]);
    expect(where.inside).toBe(false);
  });
});
