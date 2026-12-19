import { describe, expect, it } from 'vitest';
import { KioskSide } from '#game/cast/kiosk-keeper';
import { BACK_KNOCK_AT, KioskBackHatch } from '#game/kiosk-back-hatch';

const STEP_S = 1 / 60;

// the hatch with you standing at the knock spot on her night side, on foot; each can be changed as the test goes
function hatch() {
  const g = { side: KioskSide.NIGHT as KioskSide, player: { ...BACK_KNOCK_AT }, onFoot: true };
  const h = new KioskBackHatch(g);
  const run = (s: number) => {
    for (let t = 0; t < s; t += STEP_S) h.update(STEP_S);
  };
  return { g, h, run };
}

describe("the kiosk's secret back hatch", () => {
  it('counts the knocks that land, for their sound, and not the ones refused', () => {
    const { h } = hatch();
    expect(h.knocks).toBe(0);
    h.knock();
    h.knock(); // once is enough: refused
    expect(h.knocks).toBe(1);
  });

  it('opens a moment after you knock on her night side, slowly, and then you can talk through it', () => {
    const { h, run } = hatch();
    expect(h.canKnock).toBe(true);
    expect(h.knock()).toBe(true);
    expect(h.canKnock).toBe(false); // once is enough
    run(1);
    expect(h.openShare).toBe(0); // she is on her way
    expect(h.answering).toBe(true);
    run(1.5);
    expect(h.openShare).toBeGreaterThan(0);
    expect(h.openShare).toBeLessThan(1);
    expect(h.canTalk).toBe(false);
    run(2);
    expect(h.openShare).toBe(1);
    expect(h.canTalk).toBe(true);
    expect(h.answering).toBe(false);
  });

  it('has nothing to knock on by day or while the kiosk is shut, from a car, or away from the back wall', () => {
    for (const side of [KioskSide.DAY, KioskSide.SHUT]) {
      const { g, h } = hatch();
      g.side = side;
      expect(h.knock()).toBe(false);
    }
    const car = hatch();
    car.g.onFoot = false;
    expect(car.h.canKnock).toBe(false);
    const far = hatch();
    far.g.player.z -= 3;
    expect(far.h.canKnock).toBe(false);
  });

  it('slides shut, quickly, when you walk off, and at dawn, and can be knocked on again', () => {
    const { g, h, run } = hatch();
    h.knock();
    run(4);
    expect(h.openShare).toBe(1);
    g.player.z -= 8; // walked off
    run(0.6);
    expect(h.openShare).toBe(0);
    g.player.z += 8;
    expect(h.canKnock).toBe(true);
    h.knock();
    run(4);
    g.side = KioskSide.DAY; // dawn
    run(0.6);
    expect(h.openShare).toBe(0);
  });
});
