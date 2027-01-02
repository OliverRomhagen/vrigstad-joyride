import { describe, expect, it } from 'vitest';
import { skjutbananSite } from '#game/sim/gateways';
import { inFrontOf, PICKUP_REACH_M, pickupInReach } from '#game/sim/pickups';
import { GALLERY_SPOT, offRange } from '#game/sim/shooting-gallery';
import { PAVILION, rangeLocal } from '#game/sim/shooting-range';
import { WEAPONS } from '#game/sim/shots';
import { TABLE_WEAPONS, WEAPON_TABLE } from '#game/sim/weapon-table';

const ownsNone = () => false;

describe('the weapon table', () => {
  it('lays one of each gun on the bench, a weapon there is', () => {
    expect(new Set(TABLE_WEAPONS).size).toBe(TABLE_WEAPONS.length);
    for (const p of WEAPON_TABLE) {
      expect(
        WEAPONS.some(w => w.id === p.item),
        p.item,
      ).toBe(true);
      // within the bench, which stops half a metre short of each wall
      expect(Math.abs(rangeLocal(p.x, p.z).acrossM - PAVILION.acrossM), p.item).toBeLessThan(PAVILION.widthM / 2 - 0.5);
    }
  });

  it('reaches each gun from in front of it, on the range, and no other first', () => {
    for (const p of WEAPON_TABLE) {
      const at = inFrontOf(p);
      expect(offRange(at.x, at.z), p.item).toBe(false);
      expect(pickupInReach(WEAPON_TABLE, ownsNone, at.x, at.z)?.item).toBe(p.item);
      // out of the pavilion's open side, where you stand
      expect(rangeLocal(at.x, at.z).downM).toBeGreaterThan(PAVILION.downM + PAVILION.depthM / 2);
    }
  });

  it('offers no gun where E starts a round, so E there offers the round of the gun in your hands (#2303)', () => {
    expect(pickupInReach(WEAPON_TABLE, ownsNone, GALLERY_SPOT.x, GALLERY_SPOT.z)).toBeNull();
  });

  it('hides a gun you have, and offers the next one in reach', () => {
    const [, second] = WEAPON_TABLE,
      at = inFrontOf(second);
    const near = pickupInReach(WEAPON_TABLE, item => item === second.item, at.x, at.z);
    expect(near?.item).not.toBe(second.item);
  });

  it('leaves the gateway in front of the pavilion out of every gun’s reach', () => {
    const site = skjutbananSite();
    for (const p of WEAPON_TABLE)
      expect(Math.hypot(site.x - p.x, site.z - p.z), p.item).toBeGreaterThan(PICKUP_REACH_M);
  });
});
