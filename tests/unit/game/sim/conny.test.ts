import { describe, expect, it } from 'vitest';
import { HOP, type HopStep, hop, type PlayerState } from '#game/player';
import { registerCharacterTunables } from '#game/sim/character-tunables';
import { CONNY, type ConnyState, canSlam, newConny, type Slam, settleConny, stepConny } from '#game/sim/conny';
import { Tunables } from '#game/sim/tunables';

const DT = 1 / 60;
const onGround = (): PlayerState => ({ x: 0, z: 0, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 });

/** Plays Conny's moves on flat ground, step by step as loop.ts does: what each step presses comes from `press`. */
function play(steps: number, press: (i: number, p: PlayerState, s: ConnyState) => { jump?: boolean; held?: boolean }) {
  const p = onGround(),
    s = newConny(),
    how: HopStep = { ...HOP },
    landed: Slam = { x: 0, z: 0, r: 0 },
    slams: Slam[] = [];
  let top = 0;
  for (let i = 0; i < steps; i++) {
    const { jump = false, held = false } = press(i, p, s),
      standing = p.y === p.floor && p.vy <= 0,
      slam = stepConny(s, p, DT, { jump, jumpHeld: held, standing }, how, landed);
    if (slam) slams.push({ ...slam });
    hop(p, DT, jump, how);
    top = Math.max(top, p.y);
  }
  return { p, s, top, slams };
}

// a press at the top of each rise: when the last step went up and this one doesn't
const atTops = (n: number) => {
  let last = 0,
    made = 0;
  return (i: number, p: PlayerState) => {
    const top = i > 0 && last > 0 && p.vy <= 0 && made < n;
    last = p.vy;
    if (i === 0) return { jump: true };
    if (top) made++;
    return { jump: top };
  };
};

describe("Conny's moves (#1527)", () => {
  it('hops higher than the box person', () => {
    const { top } = play(120, i => ({ jump: i === 0 }));
    expect(top).toBeCloseTo(CONNY.JUMP_MS ** 2 / (2 * CONNY.GRAVITY_MS2), 1); // 1.1 m against the box person's 0.85
  });

  it('boosts in the air over a one-storey eave, for a share of his gas', () => {
    const { top, s } = play(240, atTops(1));
    expect(top).toBeGreaterThan(3); // the lowest roofs' eaves are 2.8 m up
    expect(s.boosts).toBe(1);
  });

  it('reaches two storeys with a whole meter of boosts, and no more', () => {
    const { top, s } = play(400, atTops(5));
    expect(s.boosts).toBe(3); // a fourth finds too little gas left
    expect(top).toBeGreaterThan(7);
    expect(top).toBeLessThan(8);
  });

  it('hovers with Jump held, rising slowly, until the gas runs out', () => {
    const tops: number[] = [];
    let emptyAtM = 0;
    const { s, p } = play(60 * 4, (i, p, s) => {
      if (i === 60 + 30) tops.push(p.y);
      if (i === 60 + 90) tops.push(p.y);
      if (s.gas === 0 && !emptyAtM) emptyAtM = p.y;
      return { jump: i === 0, held: i > 0 };
    });
    expect(tops[1] - tops[0]).toBeCloseTo(CONNY.HOVER_RISE_MS, 1); // a second of hover rises half a metre
    expect(emptyAtM).toBeGreaterThan(2); // ran out up in the air
    expect(p.y).toBe(0); // and fell
    expect(s.gas).toBeGreaterThan(0); // the meter fills again on the ground
  });

  it('spends no gas on a hover held while he still rises faster than it would lift him', () => {
    const { s } = play(10, i => ({ jump: i === 0, held: true }));
    expect(s.gas).toBe(1);
  });

  it('fills the meter only while he stands on something', () => {
    const { s } = play(60, i => ({ jump: i === 0 || i === 20 })); // a boost at once, then up in the air a while
    expect(s.gas).toBeCloseTo(1 - CONNY.BOOST_GAS, 5);
    const { s: later } = play(60 * 3, i => ({ jump: i === 0 || i === 20 }));
    expect(later.gas).toBeGreaterThan(1 - CONNY.BOOST_GAS);
  });

  it('slams only from well up in the air, falls fast, and lands once where he is', () => {
    expect(canSlam(newConny(), onGround())).toBe(false);
    let asked = false;
    const boost = atTops(1),
      { slams, s } = play(240, (i, p, s) => {
        if (i === 20) expect(canSlam(s, p)).toBe(false); // near the top of a plain hop: E still does what E does
        if (!asked && p.y > 2 && p.vy <= 0) {
          expect(canSlam(s, p)).toBe(true);
          s.slamQ = asked = true;
        }
        return boost(i, p);
      });
    expect(slams).toEqual([{ x: 0, z: 0, r: CONNY.SLAM_R_M }]);
    expect(s.slamming).toBe(false);
  });

  it('neither boosts nor hovers on the way down in a slam', () => {
    const s = newConny(),
      p: PlayerState = { ...onGround(), y: 5, vy: -14 },
      how: HopStep = { ...HOP };
    s.slamming = true;
    stepConny(s, p, DT, { jump: true, jumpHeld: true, standing: false }, how, { x: 0, z: 0, r: 0 });
    expect(p.vy).toBe(-14);
    expect(s.hovering).toBe(false);
    expect(s.boosts).toBe(0);
    expect(s.gas).toBe(1);
    expect(how.grabsEdges).toBe(false);
  });

  it('neither boosts nor hovers, nor spends gas, while he pulls himself up onto an edge', () => {
    const s = newConny(),
      p: PlayerState = { ...onGround(), y: 1, floor: 1.5, vy: 0 }, // under the edge he climbs
      how: HopStep = { ...HOP };
    stepConny(s, p, DT, { jump: true, jumpHeld: true, standing: false }, how, { x: 0, z: 0, r: 0 });
    expect(p.vy).toBe(0);
    expect(s.hovering).toBe(false);
    expect(s.boosts).toBe(0);
    expect(s.gas).toBe(1);
  });

  it('calls off a slam, a queued one and a hover when he is put somewhere else', () => {
    const s = newConny();
    s.slamming = s.slamQ = s.hovering = true;
    settleConny(s);
    expect(s).toMatchObject({ slamming: false, slamQ: false, hovering: false });
  });

  it('puts every number in the registry within its range', () => {
    const t = new Tunables();
    registerCharacterTunables(t, { conny: true, lillebror: true, cloak: true }); // throws on a default outside its range
    expect(t.keys()).toContain('item.raketen.boost-speed');
    expect(t.keys()).toContain('item.armbandet.invisible-time');
    expect(t.keys()).toContain('character.box-person.gravity');
  });
});
