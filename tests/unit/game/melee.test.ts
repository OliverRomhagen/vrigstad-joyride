import { describe, expect, it } from 'vitest';
import { Melee, MeleeButton } from '#game/melee';
import type { Npc } from '#game/pedestrians';
import { FIGHTER, newFighter, Team } from '#game/sim/fighter';
import { MELEE_MOVES, MeleeMove, SHOVE_AGAIN_S } from '#game/sim/melee';
import { HIT_MIN_MS } from '#game/sim/ragdoll';
import { SHOVEL } from '#game/sim/shovel';

const STEP_S = 1 / 60;

// you at the origin facing north, one person a metre in front; a push of HIT_MIN_MS or more knocks them over
function rig(held: string | null = null) {
  const n = { x: 0, z: -1, h: 0 } as Npc,
    t = { staggers: 0, pushes: [] as number[], stars: 0, pauses: 0, thuds: 0 },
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
      },
      stagger: () => t.staggers++,
      get isDown() {
        return me.isDown;
      },
      holdPicture: () => t.pauses++,
      thud: () => t.thuds++,
    });
  const run = (s: number) => {
    for (let i = 0; i <= Math.round(s / STEP_S); i++) melee.step(STEP_S); // a step past, so a swing of exactly s is over
  };
  return { n, t, melee, inventory, me, player, world, run };
}

describe('melee', () => {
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
});
