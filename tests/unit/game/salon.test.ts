import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { fmtKr, HAIRCUT_KR } from '#game/economy';
import type { LookSession } from '#game/look-builder';
import { GO_REFUSAL, type GoTarget } from '#game/places';
import {
  BARBER_CHAIR_COMMAND,
  HAIRCUT_PARTS,
  HaircutBill,
  haircutBill,
  NOT_YOURSELF_LINE,
  payForHaircut,
  Salon,
  salonGoTarget,
} from '#game/salon';
import { AppearancePart, Hair } from '#game/sim/appearance';
import type { Room } from '#world/rooms';
import { BARBER_CHAIR, CHAIR_BEHIND, CHAIR_SIDE, SALON_FACING_BACK, SEAT_FLOOR_M, salonPoint } from '#world/salon';

const SHORT = { hair: Hair.SHORT },
  BALD = { hair: Hair.BALD };

describe('the haircut', () => {
  it('costs nothing when the hair stays the same, however little you have', () => {
    expect(haircutBill(SHORT, SHORT, 0)).toBe(HaircutBill.SAME);
  });

  it('is paid for a new style you can afford, and refused one you cannot', () => {
    expect(haircutBill(SHORT, BALD, HAIRCUT_KR)).toBe(HaircutBill.PAID);
    expect(haircutBill(SHORT, BALD, HAIRCUT_KR - 1)).toBe(HaircutBill.CANT_AFFORD);
  });

  it('takes the price from the wallet only for a new style', () => {
    const wallet = { kr: 250 };
    expect(payForHaircut(wallet, SHORT, SHORT)).toBeNull();
    expect(wallet.kr).toBe(250);
    expect(payForHaircut(wallet, SHORT, BALD)).toBeNull();
    expect(wallet.kr).toBe(250 - HAIRCUT_KR);
  });

  it('says what it costs when you cannot pay, and takes nothing', () => {
    const wallet = { kr: HAIRCUT_KR - 1 };
    expect(payForHaircut(wallet, SHORT, BALD)).toBe(`You can't afford a haircut: it costs ${fmtKr(HAIRCUT_KR)}.`);
    expect(wallet.kr).toBe(HAIRCUT_KR - 1);
  });

  it('changes only your hair', () => {
    expect(HAIRCUT_PARTS).toEqual([AppearancePart.HAIR]);
  });
});

describe('the barber chair', () => {
  const room = { floorY: 7 } as Room;
  function setUp(
    builderRefusal: string | null = null,
    { asYourself = true, builderOpen = false, kr = 0, knockedDown = false, isOpen = true } = {},
  ) {
    const chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v),
      player = { x: chair.x + 0.8, z: chair.z, h: 0 },
      seen = { sat: [] as boolean[], sessions: [] as LookSession[], closed: 0 },
      salon = new Salon({
        room,
        game: { ride: null, started: true },
        isOpen,
        knockedDown,
        player,
        wallet: { kr },
        asYourself,
        builder: { isOpen: builderOpen },
        standAt: (x, z, h) => Object.assign(player, { x, z, h }),
        sit: on => seen.sat.push(on),
        openBuilder: s => {
          seen.sessions.push(s);
          return builderRefusal;
        },
        closeBuilder: () => seen.closed++,
      });
    const commands = new Commands();
    salon.registerCommands(commands);
    const sit = () => commands.execute(BARBER_CHAIR_COMMAND, 'input');
    return { salon, player, seen, sit, chair };
  }

  it('offers E beside the chair and seats you on it, facing the mirror, with the haircut open', () => {
    const { salon, player, seen, sit, chair } = setUp();
    expect(salon.interaction.offer()?.run).toBe(BARBER_CHAIR_COMMAND);
    sit();
    expect(salon.seated).toBe(true);
    expect(player).toMatchObject({ x: chair.x, z: chair.z, h: SALON_FACING_BACK });
    expect(seen.sat).toEqual([true]);
    expect(seen.sessions[0]?.parts).toEqual(HAIRCUT_PARTS);
    expect(salon.floorAt(chair.x, chair.z)).toBe(room.floorY + SEAT_FLOOR_M);
    expect(salon.interaction.offer()).toBeNull(); // seated, E is the builder's
  });

  it('stands you up beside the chair when the builder closes', () => {
    const { salon, player, seen, sit } = setUp(),
      side = salonPoint(CHAIR_SIDE.u, CHAIR_SIDE.v);
    sit();
    seen.sessions[0]!.closed(false);
    expect(salon.seated).toBe(false);
    expect(seen.sat).toEqual([true, false]);
    expect(player).toMatchObject({ x: side.x, z: side.z });
    expect(salon.floorAt(player.x, player.z)).toBeNull();
  });

  it('gives the builder a short button, with the price on its own bill', () => {
    const { seen, sit } = setUp();
    sit();
    const s = seen.sessions[0]!;
    expect(s.label(SHORT as never, BALD as never)).toBe('Cut');
    expect(s.bill?.(SHORT as never, BALD as never)).toEqual({ what: 'Haircut', kr: HAIRCUT_KR, over: true });
    expect(s.tabs).toBeUndefined(); // Your look alone
  });

  it('bills nothing while the style you came in with is picked, however little you have', () => {
    const { seen, sit } = setUp();
    sit();
    expect(seen.sessions[0]!.bill?.(SHORT as never, SHORT as never)).toBeNull();
  });

  it('bills a new style in plain figures when you can pay for it', () => {
    const { seen, sit } = setUp(null, { kr: HAIRCUT_KR });
    sit();
    expect(seen.sessions[0]!.bill?.(SHORT as never, BALD as never)).toEqual({
      what: 'Haircut',
      kr: HAIRCUT_KR,
      over: false,
    });
  });

  it('says why it cannot cut when you have no money', () => {
    const { seen, sit } = setUp();
    sit();
    expect(seen.sessions[0]!.pay(SHORT as never, BALD as never)).toMatch(/can't afford/);
  });

  it('leaves you where you stand when the builder cannot open', () => {
    const { salon, seen, sit, player } = setUp('Put the wand away first.'),
      was = { ...player };
    expect(sit()).toMatchObject({ ok: false, text: 'Put the wand away first.' });
    expect(salon.seated).toBe(false);
    expect(seen.sat).toEqual([]);
    expect(player).toEqual(was);
  });

  it('seats nobody while the builder is open for something else', () => {
    const { salon, seen, sit } = setUp(null, { builderOpen: true });
    expect(sit()).toMatchObject({ ok: false });
    expect(salon.seated).toBe(false);
    expect(seen.sessions).toEqual([]);
  });

  it('seats nobody knocked flat, even when the command is typed', () => {
    const { seen, sit } = setUp(null, { knockedDown: true });
    expect(sit()).toMatchObject({ ok: false, text: 'Get up first.' });
    expect(seen.sessions).toEqual([]);
    expect(seen.sat).toEqual([]);
  });

  it("seats nobody outside the salon's hours, and says when it is open", () => {
    const { seen, sit } = setUp(null, { isOpen: false });
    expect(sit()).toMatchObject({ ok: false, text: "The salon is shut. It's open 09:00 to 18:00." });
    expect(seen.sessions).toEqual([]);
    expect(seen.sat).toEqual([]);
  });

  it("cuts only your own hair, not another character's", () => {
    const { salon, seen, sit, player } = setUp(null, { asYourself: false }),
      was = { ...player };
    expect(sit()).toMatchObject({ ok: false, text: NOT_YOURSELF_LINE });
    expect(salon.seated).toBe(false);
    expect(seen.sessions).toEqual([]);
    expect(player).toEqual(was);
  });

  it('stands only you on the seat, and nobody before you sit', () => {
    const { salon, sit, chair } = setUp();
    expect(salon.floorAt(chair.x, chair.z)).toBeNull();
    sit();
    expect(salon.floorAt(chair.x + 2, chair.z)).toBeNull(); // past the seat, the room's own floor
  });

  it('closes the builder when something moves you off the seat', () => {
    const { salon, seen, sit } = setUp();
    sit();
    salon.step(0, 0);
    expect(salon.seated).toBe(false);
    expect(seen.closed).toBe(1);
  });

  it('offers nothing far from the chair', () => {
    const { salon, player } = setUp();
    player.x += 5;
    expect(salon.interaction.offer()).toBeNull();
  });
});

describe('go frisor', () => {
  const OFF_FIRST = 'Get off the horse first.'; // what Actions.offFirst says on a horse
  const spot = (t: GoTarget) => (typeof t === 'function' ? t() : t);
  it('takes you on foot behind the barber chair, facing the mirror', () => {
    const target = salonGoTarget({ ride: null }, () => OFF_FIRST);
    expect(spot(target)).toMatchObject({
      ...salonPoint(CHAIR_BEHIND.u, CHAIR_BEHIND.v),
      h: SALON_FACING_BACK,
    });
  });

  it('refuses on a ride, which could not get back out of the room', () => {
    const game: { ride: object | null } = { ride: {} },
      target = salonGoTarget(game, () => OFF_FIRST);
    expect(spot(target)).toMatchObject({ ok: false, code: GO_REFUSAL.IN_CAR, text: OFF_FIRST });
    game.ride = null; // read as it runs, not when the commands were made
    expect(spot(target)).toMatchObject({ name: 'the barber chair in the salon on Torget' });
  });
});
