import { describe, expect, it } from 'vitest';
import { checkPatch } from '#game/sim/sounds/check';
import { KIND, KNOB } from '#game/sim/sounds/kinds';
import { kioskShutterDown, kioskShutterUp } from '#game/sim/sounds/kiosk-shutter';
import type { Patch } from '#game/sim/sounds/patch';

/** When a one-shot's last envelope has ended (s). */
const lengthS = (patch: Patch) =>
  Math.max(
    ...Object.values(patch.modules).map(m =>
      m.kind === KIND.ENVELOPE ? (m.delayS ?? 0) + m.attackS + (m.holdS ?? 0) + m.releaseS : 0,
    ),
  );

describe('the kiosk shutter', () => {
  it('plays, down and up', () => {
    expect(checkPatch(kioskShutterDown)).toEqual([]);
    expect(checkPatch(kioskShutterUp)).toEqual([]);
  });

  it('takes as long as the shutter does to roll: 1.2 s down, 5 s up', () => {
    expect(lengthS(kioskShutterDown)).toBeGreaterThan(1.2);
    expect(lengthS(kioskShutterDown)).toBeLessThan(1.5);
    expect(lengthS(kioskShutterUp)).toBeGreaterThan(5);
    expect(lengthS(kioskShutterUp)).toBeLessThan(5.3);
  });

  it('rattles at most 12 times a second, slower than a knocked fence', () => {
    const { modules, wires } = kioskShutterDown;
    for (const [name, m] of Object.entries(modules)) {
      if (m.kind !== KIND.LFO) continue;
      const added = wires
        .filter(w => w.to === name && w.knob === KNOB.RATE_HZ)
        .reduce((sum, w) => {
          const from = modules[w.from as keyof typeof modules];
          return sum + (from.kind === KIND.ENVELOPE ? from.depth : 0);
        }, 0);
      expect(m.rateHz + added).toBeLessThanOrEqual(12);
    }
  });
});
