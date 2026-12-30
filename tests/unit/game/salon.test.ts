import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { fmtKr, HAIRCUT_KR } from '#game/economy';
import type { LookSession } from '#game/look-builder';
import { BARBER_CHAIR_COMMAND, HAIRCUT_PARTS, HaircutBill, haircutBill, payForHaircut, Salon } from '#game/salon';
import { AppearancePart, Hair } from '#game/sim/appearance';
import type { Room } from '#world/rooms';
import { BARBER_CHAIR, CHAIR_SIDE, SALON_FACING_BACK, SEAT_FLOOR_M, salonPoint } from '#world/salon';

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
  function setUp(builderRefusal: string | null = null) {
    const chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v),
      player = { x: chair.x + 0.8, z: chair.z, h: 0 },
      seen = { sat: [] as boolean[], sessions: [] as LookSession[], closed: 0, toasts: [] as string[] },
      salon = new Salon({
        room,
        game: { inCar: false },
        player,
        wallet: { kr: 0 },
        standAt: (x, z, h) => Object.assign(player, { x, z, h }),
        sit: on => seen.sat.push(on),
        openBuilder: s => {
          seen.sessions.push(s);
          return builderRefusal;
        },
        closeBuilder: () => seen.closed++,
        toast: line => seen.toasts.push(line),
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
    seen.sessions[0]!.closed();
    expect(salon.seated).toBe(false);
    expect(seen.sat).toEqual([true, false]);
    expect(player).toMatchObject({ x: side.x, z: side.z });
    expect(salon.floorAt(player.x, player.z)).toBeNull();
  });

  it('refuses the price on the screen and in a toast when you have no money', () => {
    const { seen, sit } = setUp();
    sit();
    expect(seen.sessions[0]!.pay(SHORT as never, BALD as never)).toMatch(/can't afford/);
    expect(seen.toasts).toHaveLength(1);
  });

  it('gets you up again when the builder cannot open', () => {
    const { salon, seen, sit } = setUp('Put the wand away first.');
    expect(sit()).toMatchObject({ ok: false, text: 'Put the wand away first.' });
    expect(salon.seated).toBe(false);
    expect(seen.sat).toEqual([true, false]);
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
