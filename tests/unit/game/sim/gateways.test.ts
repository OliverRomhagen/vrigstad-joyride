import { describe, expect, it } from 'vitest';
import { HOME } from '#game/player';
import {
  GATEWAY_BACK_M,
  GATEWAY_REACH_M,
  GATEWAYS,
  GatewayId,
  gatewayById,
  hagabananSite,
  RC_HOST_AT,
  RC_STAND_SPOT,
  rcStandSite,
  siteInReach,
  skjutbananSite,
  spotBeside,
} from '#game/sim/gateways';
import { GALLERY_REACH_M, GALLERY_SPOT, offRange } from '#game/sim/shooting-gallery';
import { LAB_EXPERIMENTS } from '#lab/flags';

/** how near an RC toy E takes it (m): REACH_M in src/game/rc-lab.ts */
const RC_TOY_REACH_M = 2.2;

describe('the gateways', () => {
  it('each has a kebab-case id of its own, listed in GatewayId', () => {
    const ids = GATEWAYS.map(g => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect([...ids].sort()).toEqual(Object.values(GatewayId).sort());
  });

  it('names only lab experiments that exist', () => {
    const labs = LAB_EXPERIMENTS.map(e => e.id as string);
    for (const g of GATEWAYS) if (g.lab) expect(labs).toContain(g.lab);
  });

  it('each has something to say on the way in, out and when its mode ends', () => {
    for (const g of GATEWAYS) {
      expect(g.saysIn.length).toBeGreaterThan(0);
      expect(g.saysOut.length).toBeGreaterThan(0);
      expect(g.saysEnded).not.toBe('');
    }
  });

  it('finds a gateway by id, and nothing for another word', () => {
    expect(gatewayById(GatewayId.HAGABANAN)?.id).toBe('hagabanan');
    expect(gatewayById('nowhere')).toBeNull();
  });
});

describe('where the gateways stand', () => {
  it('puts Lillebror by the car park, out of the way of Start and of the RC toys’ reach, so E at him is his', () => {
    const toys = RC_STAND_SPOT,
      s = rcStandSite();
    expect(s).toMatchObject(RC_HOST_AT);
    expect(Math.hypot(s.x - toys.x, s.z - toys.z)).toBeGreaterThan(RC_TOY_REACH_M);
    expect(Math.hypot(s.x - HOME.x, s.z - HOME.z)).toBeGreaterThan(15); // not beside where every player starts
  });

  it('puts Hagabanan’s gateway to the right of the straight and a little behind its start', () => {
    const s = hagabananSite({ x: 100, z: 50, h: Math.PI / 2 }); // the straight runs east: right of it is south (+z)
    expect(s.x).toBeCloseTo(98);
    expect(s.z).toBeCloseTo(54);
    expect(s.h).toBeCloseTo(0); // facing north, across the straight
  });

  it('puts the skjutbanan gateway on the range, and clear of where E starts a round', () => {
    const s = skjutbananSite(),
      back = spotBeside(s);
    expect(offRange(s.x, s.z)).toBe(false);
    expect(offRange(back.x, back.z)).toBe(false); // leaving puts you here: still on the range, so practice holds
    expect(Math.hypot(s.x - GALLERY_SPOT.x, s.z - GALLERY_SPOT.z)).toBeGreaterThan(GATEWAY_REACH_M + GALLERY_REACH_M);
  });

  it('puts you back in front of the gateway, facing it', () => {
    const s = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
      at = spotBeside(s);
    expect(Math.hypot(at.x - s.x, at.z - s.z)).toBeCloseTo(GATEWAY_BACK_M);
    expect(at.x).toBeLessThan(s.x); // Lillebror faces west, so in front of him is west
    expect(Math.sin(at.h)).toBeCloseTo(1); // looking east, at him
  });
});

describe('siteInReach', () => {
  const a = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
    b = hagabananSite({ x: 10, z: 0, h: 0 });

  it('takes the nearest site within reach', () => {
    expect(siteInReach([a, b], a.x + 0.5, a.z)).toBe(a);
    expect(siteInReach([a, b], b.x, b.z + 0.2)).toBe(b);
  });

  it('takes none past the reach', () => {
    expect(siteInReach([a], a.x + GATEWAY_REACH_M + 0.01, a.z)).toBeNull();
  });

  it('leaves out a site the filter hides', () => {
    expect(siteInReach([a], a.x, a.z, s => s !== a)).toBeNull();
  });
});
