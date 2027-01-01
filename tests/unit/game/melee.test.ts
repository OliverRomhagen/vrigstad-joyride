import { describe, expect, it } from 'vitest';
import { Melee, MeleeButton } from '#game/melee';
import type { Npc } from '#game/pedestrians';
import { JoltBy, Ragdolls } from '#game/ragdolls';
import { ARENA_STAGES } from '#game/sim/arena-stages';
import { FIGHTER, isUtslagen, newFighter, Team } from '#game/sim/fighter';
import { SWING_UP_M } from '#game/sim/glass-panes';
import { DOWN_PUSH_SHARE, MELEE_MOVES, MeleeMove, SHOVE_AGAIN_S } from '#game/sim/melee';
import { HIT_MIN_MS } from '#game/sim/ragdoll';
import { SHOVEL } from '#game/sim/shovel';

const STEP_S = 1 / 60;

// you at the origin facing north, one person a metre in front; a push of HIT_MIN_MS or more knocks them over
function rig(held: string | null = null) {
  const n = { x: 0, z: -1, h: 0 } as Npc,
    t = {
      staggers: 0,
      pushes: [] as number[],
      nudges: [] as { dx: number; dz: number; speedMs: number }[],
      stars: 0,
      pauses: 0,
      thuds: 0,
      knockedOut: [] as boolean[],
      glass: [] as { y: number; fx: number; fz: number; reachM: number; broke: boolean }[],
    },
    // where the body lies once down, as Ragdolls.hipsOf has it: a body's length on from where they stood
    hips = { x: 0, z: -1.8 },
    inventory = { held },
    me = { isDown: false },
    player = { x: 0, z: 0, h: 0, y: 0 },
    world = { walled: false },
    melee = new Melee({
      player,
      groundAt: () => 0,
      collide: () => world.walled,
      inventory,
      crowd: { npcs: [n] },
      ragdolls: {
        // as Ragdolls.push: your push that knocks someone over costs a star, a fighter's none
        push: (p, _dx, _dz, speedMs, byYou) => {
          t.pushes.push(speedMs);
          if (speedMs < HIT_MIN_MS) return false;
          p.down = true;
          if (byYou && !p.fighter) t.stars++;
          return true;
        },
        // as Ragdolls.nudge: a jolt of someone down, a knock-down to the witnesses but a fighter's
        nudge: (p, dx, dz, speedMs, by) => {
          if (!p.down) return false;
          t.nudges.push({ dx, dz, speedMs });
          if (by === JoltBy.YOUR_KNOCK && !p.fighter) t.stars++;
          return true;
        },
        hipsOf: (p, out) => {
          if (!p.down) return false;
          out.x = hips.x;
          out.z = hips.z;
          return true;
        },
        knockedOutLying: (_p, byYou) => t.knockedOut.push(byYou),
      },
      stagger: () => t.staggers++,
      get isDown() {
        return me.isDown;
      },
      holdPicture: () => t.pauses++,
      thud: () => t.thuds++,
      // a pane of glass right in front of you, broken unless a wall stands between
      glass: {
        swing: (x, y, z, fx, fz, reachM, blocked) => {
          const broke = !blocked?.(x, z, x + fx * reachM, z + fz * reachM);
          t.glass.push({ y, fx, fz, reachM, broke });
          return broke;
        },
      },
    });
  const run = (s: number) => {
    for (let i = 0; i <= Math.round(s / STEP_S); i++) melee.step(STEP_S); // a step past, so a swing of exactly s is over
  };
  return { n, t, melee, inventory, me, player, world, run, hips };
}

describe('melee', () => {
  it('breaks the glass in front of you when no one is there, not through a wall, and never before a person', () => {
    const { n, t, melee, run, world } = rig();
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(t.glass).toEqual([]); // someone there: the swing is theirs
    expect(t.staggers).toBe(1);
    n.x = 10; // gone
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(t.glass).toEqual([
      { y: SWING_UP_M, fx: 0, fz: -1, reachM: MELEE_MOVES[MeleeMove.SHOVE].reachM, broke: true },
    ]);
    expect(t.pauses).toBe(2);
    world.walled = true;
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(t.glass.at(-1)?.broke).toBe(false);
    expect(t.pauses).toBe(2);
  });

  it("takes a fighter's health with the shovel, and floors one at the blow that empties it, without a star", () => {
    const { n, t, melee, run } = rig(SHOVEL.id),
      hp = MELEE_MOVES[MeleeMove.SHOVEL].hp;
    n.fighter = newFighter(Team.TARGETS, 100);
    const blows = Math.ceil(100 / hp);
    for (let i = 0; i < blows; i++) {
      melee.press(MeleeButton.HIT);
      run(MELEE_MOVES[MeleeMove.SHOVEL].swingS);
      n.down = undefined; // up again between blows, as the ragdolls would have him
    }
    expect(n.fighter.hp).toBe(0);
    expect(n.fighter.outS).toBe(FIGHTER.UTSLAGEN_S);
    expect(t.pushes.at(-1)).toBe(FIGHTER.UTSLAGEN_THROW_MS); // folds where he stood, as a shot's floor does
    expect(t.stars).toBe(0);
  });

  it('a shove makes them flinch, and a second in a row knocks them over at the cost of a star', () => {
    const { n, t, melee, run } = rig();
    expect(melee.press(MeleeButton.HIT)).toBe(true);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(t.staggers).toBe(1);
    expect(n.down).toBeUndefined();
    expect(t.stars).toBe(0);
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(n.down).toBe(true);
    expect(t.stars).toBe(1);
    expect(t.thuds).toBe(1);
  });

  it('two shoves far apart are two flinches', () => {
    const { n, t, melee, run } = rig();
    melee.press(MeleeButton.HIT);
    run(SHOVE_AGAIN_S + 0.5);
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVE].swingS);
    expect(t.staggers).toBe(2);
    expect(n.down).toBeUndefined();
  });

  it('a kick knocks them over, its hit landing partway through the swing', () => {
    const { n, melee, run } = rig(),
      kick = MELEE_MOVES[MeleeMove.KICK];
    melee.press(MeleeButton.KICK);
    run(kick.hitAt * kick.swingS - 2 * STEP_S);
    expect(n.down).toBeUndefined();
    expect(melee.swing?.move).toBe(MeleeMove.KICK);
    run(4 * STEP_S);
    expect(n.down).toBe(true);
    run(kick.swingS);
    expect(melee.swing).toBeNull();
  });

  it("doesn't start a swing while one is going", () => {
    const { melee } = rig();
    expect(melee.press(MeleeButton.KICK)).toBe(true);
    expect(melee.press(MeleeButton.HIT)).toBe(false);
  });

  it('the trigger swings the shovel when it is in your hands, and does nothing with another item there', () => {
    const shovel = rig(SHOVEL.id);
    shovel.melee.press(MeleeButton.HIT);
    expect(shovel.melee.swing?.move).toBe(MeleeMove.SHOVEL);
    shovel.run(MELEE_MOVES[MeleeMove.SHOVEL].swingS);
    expect(shovel.n.down).toBe(true);
    expect(rig('cat-treat').melee.press(MeleeButton.HIT)).toBe(false);
  });

  it('asks for a star each time someone goes over (Ragdolls.costStar keeps a run of them to one)', () => {
    const { n, t, melee, run } = rig();
    melee.press(MeleeButton.KICK);
    run(MELEE_MOVES[MeleeMove.KICK].swingS);
    n.down = false; // up again, or someone else
    melee.press(MeleeButton.KICK);
    run(MELEE_MOVES[MeleeMove.KICK].swingS);
    expect(t.pushes.length).toBe(2);
    expect(t.stars).toBe(2);
  });

  it('starts nothing while you are down, and a swing under way stops as you go over', () => {
    const { n, me, melee, run } = rig();
    me.isDown = true;
    expect(melee.press(MeleeButton.KICK)).toBe(false);
    me.isDown = false;
    melee.press(MeleeButton.KICK);
    run(0.05);
    me.isDown = true;
    run(1);
    expect(melee.swing).toBeNull();
    expect(n.down).toBeUndefined();
  });

  it('a swing that finds no one just swings', () => {
    const { n, t, melee, run } = rig();
    n.z = 5; // behind you
    melee.press(MeleeButton.KICK);
    run(1);
    expect(t.pushes.length + t.staggers + t.stars).toBe(0);
  });

  it("doesn't reach through a wall, nor down from a car's roof (#2250)", () => {
    const walled = rig();
    walled.world.walled = true;
    walled.melee.press(MeleeButton.KICK);
    walled.run(MELEE_MOVES[MeleeMove.KICK].swingS);
    expect(walled.n.down).toBeUndefined();
    const roof = rig();
    roof.player.y = 1.45;
    roof.melee.press(MeleeButton.KICK);
    roof.run(MELEE_MOVES[MeleeMove.KICK].swingS);
    expect(roof.n.down).toBeUndefined();
  });

  it('kicks someone already down where the body lies, away from you, at half the push, as a knock-down', () => {
    const { n, t, melee, run, hips } = rig(),
      kick = MELEE_MOVES[MeleeMove.KICK];
    n.down = true;
    hips.x = 0.6; // lying off to the right, still inside the kick's arc
    hips.z = -1.2;
    melee.press(MeleeButton.KICK);
    run(kick.swingS);
    expect(t.pushes).toEqual([]);
    expect(t.nudges.length).toBe(1);
    expect(t.nudges[0]!.speedMs).toBeCloseTo(kick.pushMs * DOWN_PUSH_SHARE, 9);
    expect(t.nudges[0]!.dx).toBeCloseTo(0.6 / Math.hypot(0.6, 1.2), 9); // from you to the hips, not to where they stood
    expect(t.stars).toBe(1);
  });

  it("can't reach someone down whose body lies out of reach, though they stood in it", () => {
    const { n, t, melee, run, hips } = rig();
    n.down = true;
    hips.z = -(MELEE_MOVES[MeleeMove.KICK].reachM + 0.3);
    melee.press(MeleeButton.KICK);
    run(1);
    expect(t.nudges.length + t.pushes.length).toBe(0);
  });

  it('takes health off a fighter who is down, as standing, jolts him, and costs no star', () => {
    const { n, t, melee, run } = rig(SHOVEL.id);
    n.fighter = newFighter(Team.TARGETS, 100);
    n.down = true;
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVEL].swingS);
    expect(n.fighter.hp).toBe(100 - MELEE_MOVES[MeleeMove.SHOVEL].hp);
    expect(t.nudges.length).toBe(1);
    expect(t.stars).toBe(0);
    expect(t.knockedOut).toEqual([]);
  });

  it('knocks out a fighter who is down with the blow that takes the last of his health, where he lies', () => {
    const { n, t, melee, run } = rig(SHOVEL.id);
    n.fighter = newFighter(Team.TARGETS, 1);
    n.down = true;
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVEL].swingS);
    expect(isUtslagen(n.fighter)).toBe(true);
    expect(t.knockedOut).toEqual([true]); // your blow: what he drops is yours
    expect(t.pushes.length).toBe(0); // not thrown down again: he lies there already
    expect(t.thuds).toBe(1);
  });
});

describe('melee on the knocked-down stage, through the real ragdolls (#2909)', () => {
  it("keeps the laid Halmgubbe's health until a kick takes some, and the swing after it knocks him out where he lies", () => {
    const stageHp = ARENA_STAGES['knocked-down'].bots[0].health,
      n = { x: 0, z: -0.5, h: 0, scale: 1, idle: 0 } as Npc, // his feet half a metre in front of you
      npcs = [n],
      player = { x: 0, z: 0, h: 0, y: 0 }, // facing north, at him
      inventory = { held: SHOVEL.id as string | null },
      ragdolls = new Ragdolls({
        world: { groundAt: () => 0, collide: () => false },
        crowd: { npcs },
        coarse: false,
        pcar: null,
        knockedDown: () => false,
      }),
      melee = new Melee({
        player,
        groundAt: () => 0,
        collide: () => false,
        inventory,
        crowd: { npcs },
        ragdolls,
        stagger: () => {},
        isDown: false,
        holdPicture: () => {},
        thud: () => {},
      });
    // the game's steps: the swing and the bodies move together
    const run = (s: number) => {
      for (let i = 0; i <= Math.round(s / STEP_S); i++) {
        melee.step(STEP_S);
        ragdolls.update(STEP_S);
      }
    };
    n.fighter = newFighter(Team.TARGETS, stageHp);
    expect(ragdolls.layDown(n, 0, -1)).toBe(true); // on his back, away from you, as the stage lays him
    run(10); // left alone: he waits there with all his health
    expect(n.down).toBe(true);
    expect(n.fighter.hp).toBe(stageHp);
    melee.press(MeleeButton.KICK);
    run(MELEE_MOVES[MeleeMove.KICK].swingS);
    expect(n.fighter.hp).toBe(stageHp - MELEE_MOVES[MeleeMove.KICK].hp); // 20 of his 35
    expect(n.down).toBe(true);
    expect(isUtslagen(n.fighter)).toBe(false);
    // the kick slid him off: you step up to a metre short of where he lies, still facing north
    const hips = { x: 0, z: 0 };
    expect(ragdolls.hipsOf(n, hips)).toBe(true);
    player.x = hips.x;
    player.z = hips.z + 1;
    melee.press(MeleeButton.HIT);
    run(MELEE_MOVES[MeleeMove.SHOVEL].swingS);
    expect(n.fighter.hp).toBe(0);
    expect(isUtslagen(n.fighter)).toBe(true); // knocked out where he lies
    expect(n.down).toBe(true);
  });
});
