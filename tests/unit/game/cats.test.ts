import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { steerWand, WAND_STEER_M_PER_PX, WAND_TILT_RAD_PER_PX, WandMove, wandMove } from '#game/cat-wand';
import {
  CAT_DOG_PALS,
  type Cat,
  type CatCar,
  type CatColony,
  CatState,
  canTend,
  dogFriends,
  registerDogFriendsCommand,
  seatOnGround,
} from '#game/cats';
import { Commands } from '#game/commands';
import { RUN_MS } from '#game/player';
import { type CollideStub, colony, petNow, run } from './cat-colony';

// pets until the cat asks to be adopted; returns how many tries it took
function petUntilReady(c: CatColony, cat: Cat) {
  for (let i = 1; i <= 200; i++) {
    cat.nope = 0;
    if (petNow(c, cat)) return i;
  }
  throw new Error('never ready');
}

// how far your cat is from the feather (m)
const toyFromCat = (t: { c: CatColony; cat: Cat }) => Math.hypot(t.c.wand!.toy.x - t.cat.x, t.c.wand!.toy.z - t.cat.z);

describe('owning a cat', () => {
  it('asks to be adopted on the third good pet, not before', () => {
    const { c, cat } = colony();
    petUntilReady(c, cat);
    expect(cat.pets).toBe(3);
  });

  it('a scratch or a bolt starts the count over', () => {
    const { c, cat } = colony();
    let run = 0;
    for (let i = 0; i < 200; i++) {
      cat.nope = 0;
      const before = cat.pets,
        ready = petNow(c, cat);
      if (cat.pets === before + 1) run++;
      else {
        expect(cat.pets).toBe(0);
        run = 0;
      } // good: one more; bad: back to zero
      expect(ready).toBe(run === 3);
      if (ready) return;
    }
    throw new Error('never ready');
  });

  it('needs three good pets again after a no', () => {
    const { c, cat } = colony();
    petUntilReady(c, cat);
    c.decline(cat);
    expect(cat.pets).toBe(0);
    petUntilReady(c, cat);
    expect(cat.pets).toBe(3);
  });

  it('an adopted cat always purrs and never asks again', () => {
    const { c, cat, toasts } = colony();
    petUntilReady(c, cat);
    c.adopt(cat);
    expect(c.owned).toBe(cat);
    toasts.length = 0;
    for (let i = 0; i < 20; i++) {
      cat.nope = 0;
      expect(petNow(c, cat)).toBe(false);
    }
    expect(toasts.every(t => !t.includes('AJAJAJ'))).toBe(true);
  });

  it('petting your own cat keeps your treats; its menu gives them, one at a time, while you have any', () => {
    const { c, cat, pockets, toasts } = colony();
    petUntilReady(c, cat);
    c.adopt(cat);
    pockets.treats = 1;
    cat.nope = 0;
    petNow(c, cat);
    expect(pockets.treats).toBe(1);
    expect(toasts.at(-1)).not.toContain('godisbit');
    expect(c.treat(cat)).toBe(true);
    expect(pockets.treats).toBe(0);
    expect(c.treat(cat)).toBe(false);
  });

  it('a stray takes no treat from its menu, and still gets one with a pet', () => {
    const { c, cat, pockets } = colony();
    pockets.treats = 2;
    expect(c.treat(cat)).toBe(false);
    expect(pockets.treats).toBe(2);
    petNow(c, cat);
    expect(pockets.treats).toBe(1);
  });

  // your own cat, playing with the wand, and the feather waved (your look sweeping the wand each step) until `until` says stop
  const ARM_LENGTH_M = 1.25; // about where you hold the wand's tip from you
  function playing(...world: Parameters<typeof colony>) {
    const t = colony(...world);
    petUntilReady(t.c, t.cat);
    t.c.adopt(t.cat);
    t.c.play(t.cat);
    let s = 0;
    const step = () => t.c.update(t.player, 1 / 30);
    // your look sweeps the wand `wide` (rad, at arm's length) either way: a sweep, as the string pulls the feather
    // along only past its slack
    const wave = (until: () => boolean, most = 300, wide = 0.8) => {
      for (let i = 0; i < most && !until(); i++) {
        s += 1 / 30;
        const m = ARM_LENGTH_M * wide * 3 * Math.cos(s * 3) * (1 / 30); // metres across this step
        if (t.c.wand) steerWand(t.c.wand, t.player, m / WAND_STEER_M_PER_PX, 0, t.view.camYaw);
        step();
      }
    };
    const hold = (until: () => boolean, most = 300) => {
      for (let i = 0; i < most && !until(); i++) step();
    };
    return { ...t, wave, hold, step };
  }

  it('Leka brings out the wand: the feather lies where you look, and your cat creeps after it, crouches and pounces', () => {
    const t = playing();
    const w = t.c.wand!;
    expect(w.cat).toBe(t.cat);
    expect(w.toy.z).toBeLessThan(-1); // ahead of you, north
    expect(t.cat.state).toBe('play');
    t.wave(() => !!t.cat.pounce);
    expect(t.cat.pounce).not.toBeNull();
    expect(toyFromCat(t)).toBeLessThan(1.45); // close enough to pounce
    t.hold(() => t.cat.state === CatState.HOP);
    expect(t.cat.state).toBe('hop');
  });

  it('catches the feather you hold still while it crouches: a heart and a line', () => {
    const t = playing();
    t.wave(() => !!t.cat.pounce);
    t.hold(() => t.c.wand!.restS > 0);
    expect(t.c.wand!.catches).toBe(1);
    expect(t.hearts).toEqual([t.cat]);
    expect(t.cat.state).toBe('play');
  });

  it('doesn’t pounce at the feather under a bridge, from its deck, as you wade beside it', () => {
    const t = playing();
    t.ground.deck = (_x, z) => (z < -0.5 ? 3 : null); // a deck 3 m up, north of you over the feather and the cat's way
    let pounced = false;
    t.wave(() => {
      pounced ||= !!t.cat.pounce;
      return false;
    });
    expect(pounced).toBe(false);
    expect(t.c.wand!.catches).toBe(0);
    expect(t.hearts).toEqual([]);
  });

  it('catches the feather on a bridge with you on it', () => {
    const t = playing();
    t.ground.deck = () => 3;
    t.wave(() => !!t.cat.pounce);
    t.hold(() => t.c.wand!.restS > 0);
    expect(t.c.wand!.catches).toBe(1);
  });

  it('catches the feather on a slope: only a bridge is another level', () => {
    const t = playing();
    t.ground.at = (_x, z) => -z; // rising 1 m a metre to the north
    t.wave(() => !!t.cat.pounce);
    t.hold(() => t.c.wand!.restS > 0);
    expect(t.c.wand!.catches).toBe(1);
  });

  it('misses the feather you yank away as it jumps', () => {
    const t = playing();
    t.wave(() => !!t.cat.pounce);
    t.hold(() => t.cat.state === CatState.HOP);
    for (let i = 0; i < 5; i++) steerWand(t.c.wand!, t.player, 0.3 / WAND_STEER_M_PER_PX, 0, t.view.camYaw); // well off to the side
    t.hold(() => t.c.wand!.restS > 0);
    expect(t.c.wand!.catches).toBe(0);
    expect(t.hearts).toEqual([]);
  });

  it('doesn’t pounce at the feather until you flick it, and plays on after a pounce it gave up', () => {
    const t = playing();
    t.hold(() => !!t.cat.pounce, 60); // 2 s, with the feather where it was
    expect(t.cat.pounce).toBeNull();
    t.wave(() => !!t.cat.pounce);
    expect(t.cat.pounce).not.toBeNull();
    t.cat.pounce = null; // given up while it crouched
    t.wave(() => !!t.cat.pounce);
    expect(t.cat.pounce).not.toBeNull();
  });

  it('leaps up at the feather you dangle over it, and snatches it out of the air', () => {
    const t = playing();
    const w = t.c.wand!;
    // the wand raised to about level: the feather hangs half a metre up
    steerWand(w, t.player, 0, (0.05 - w.aimArmRad) / WAND_TILT_RAD_PER_PX, t.view.camYaw);
    let up = 0,
      snatched = false;
    t.wave(
      () => {
        up = Math.max(up, t.cat.hop?.up ?? 0);
        snatched ||= w.snatched === true;
        return w.catches > 0; // its first pounce, along the ground, may go under the feather as it rises
      },
      900,
      0.15,
    );
    expect(up).toBeGreaterThan(0.25); // a leap, higher than a pounce along the ground
    expect(snatched).toBe(true); // out of the air
    expect(w.catches).toBe(1);
    expect(t.hearts.length).toBe(1);
  });

  it('keeps its aim on the feather through the wiggle, but not once you swing it round', () => {
    const t = playing();
    t.wave(() => !!t.cat.pounce);
    const w = t.c.wand!;
    t.step();
    expect(t.cat.pounce).toMatchObject({ x: w.toy.x, z: w.toy.z }); // its aim on the feather where it is now
    for (let i = 0; i < 20 && t.cat.pounce; i++) {
      steerWand(w, t.player, -0.15 / WAND_STEER_M_PER_PX, 0, t.view.camYaw); // swept round the cat
      t.step();
    }
    expect(Math.hypot(w.landing!.x - w.toy.x, w.landing!.z - w.toy.z)).toBeGreaterThan(0.3); // left where it last had it
    t.hold(() => w.restS > 0);
    expect(w.catches).toBe(0);
  });

  const WALK_MS = 4.6; // a walk (player.ts)
  // you walk north at `ms` for `s` seconds, the colony stepped as you go
  const walkNorth = (t: ReturnType<typeof playing>, ms: number, s: number, each = () => {}) => {
    t.player.h = 0;
    t.player.speed = ms;
    for (let i = 0; i < s * 30; i++) {
      t.player.z -= ms / 30;
      t.step();
      each();
    }
    t.player.speed = 0;
  };

  // walking or running, the feather drags behind you, and your cat runs after it: close behind once it has caught up
  // from where it sat, and it pounces once you stop
  it.each([
    ['walking', WALK_MS],
    ['running', RUN_MS],
  ])('%s on, drags the feather behind you, and your cat runs after it and pounces once you stop (#1906)', (_, ms) => {
    const t = playing();
    let most = 0,
      n = 0;
    walkNorth(t, ms, 10, () => {
      if (++n > 150 && t.c.wand) most = Math.max(most, toyFromCat(t));
    });
    const w = t.c.wand!;
    expect(w).not.toBeNull();
    expect(w.toy.z).toBeGreaterThan(t.player.z + 1); // behind you
    expect(t.cat.z).toBeLessThan(-ms * 8); // it came along
    expect(most).toBeLessThan(1.5); // close behind the feather
    t.hold(() => w.restS > 0, 150); // stopped: the feather settles, and it pounces
    expect(w.catches).toBe(1);
  });

  it('sets off as your cat crouches: it misses, falls behind, and comes on after you stop to pounce (#1906)', () => {
    const t = playing();
    t.wave(() => !!t.cat.pounce); // crouched to pounce
    expect(t.cat.pounce).not.toBeNull();
    let most = 0;
    walkNorth(t, RUN_MS, 1.5, () => {
      most = Math.max(most, Math.hypot(t.cat.x - t.player.x, t.cat.z - t.player.z));
    });
    const w = t.c.wand!;
    expect(w.catches).toBe(0); // it jumped at where the feather was
    expect(most).toBeGreaterThan(6); // and was left well behind
    t.hold(() => w.restS > 0 && w.catches > 0, 300); // you stopped: it comes on, and pounces when it gets there
    expect(t.c.wand).not.toBeNull(); // not bored while it came
    expect(w.catches).toBe(1);
  });

  // an east–west wall 8 to 10 m north that holds the cats back (the player isn't checked against it)
  const wall = (o: { x: number; z: number }) => {
    if (o.z > -8 || o.z < -10) return false;
    o.z = -7.9;
    return true;
  };

  it('gives up the chase when a wall holds your cat back after you stop, lost behind it rather than run on the spot', () => {
    const t = playing(undefined, wall);
    walkNorth(t, WALK_MS, 3); // 13.8 m: about 4 m past the wall
    expect(t.c.wand!.dragged).toBe(true);
    t.hold(() => !t.c.wand, 30 * 10);
    expect(t.c.wand).toBeNull(); // within 10 s, not at the 60 s a tired cat takes
    expect(t.toasts.at(-1)).toContain('Vart tog du vägen');
  });

  it('ends the game when your cat is held up by a wall as it runs after the feather, and says so', () => {
    const t = playing(undefined, wall);
    walkNorth(t, WALK_MS, 6);
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('Vart tog du vägen');
  });

  // a wall from far west to x = 6, between 4 and 5 m north of where you start: it pushes a cat out to its nearer side
  const wallToEast = (o: { x: number; z: number }) => {
    if (o.x > 6 || o.z > -4 || o.z < -5) return false;
    o.z = o.z > -4.5 ? -3.9 : -5.1;
    return true;
  };
  // you walk through `to` in turn at `ms`, the colony stepped as you go, until the game ends
  const walkThrough = (t: ReturnType<typeof playing>, ms: number, to: { x: number; z: number }[], each = () => {}) => {
    t.player.speed = ms;
    for (const q of to)
      for (;;) {
        const dx = q.x - t.player.x,
          dz = q.z - t.player.z,
          d = Math.hypot(dx, dz);
        if (d < 1e-6 || !t.c.wand) break;
        const s = Math.min(d, ms / 30);
        t.player.h = Math.atan2(dx, -dz);
        t.player.x += (dx / d) * s;
        t.player.z += (dz / d) * s;
        t.step();
        each();
      }
    t.player.speed = 0;
  };

  it('runs round the end of a wall you walked round with the wand, and comes up on your side of it (#2393)', () => {
    const t = playing(undefined, wallToEast);
    let searched = false;
    walkThrough(
      t,
      WALK_MS,
      [
        { x: 9, z: 0 },
        { x: 9, z: -10 },
        { x: 0, z: -10 },
      ],
      () => {
        searched ||= (t.c.wand?.way.length ?? 0) > 0;
      },
    ); // east past the wall's end, north up its far side, and west along it
    expect(t.c.wand).not.toBeNull(); // it didn't lose you
    expect(t.c.wand!.trail.some(c => c.x > 6 && c.z < 0)).toBe(true); // your corner round the wall's end
    expect(searched).toBe(false); // it ran your way, and needed no way of its own
    t.hold(() => !t.c.wand?.dragged, 30 * 5); // you stopped: it comes on to the feather
    expect(t.c.wand).not.toBeNull();
    expect(t.cat.z).toBeLessThan(-5); // on your side of the wall
    expect(toyFromCat(t)).toBeLessThan(2);
  });

  // your cat north of the wall, more than 16 m from you, and the trail of corners you walked round its end, its first
  // in the cat's sight
  const behindTheWall = (trail: { x: number; z: number }[]) => {
    const t = playing(undefined, wallToEast),
      w = t.c.wand!;
    w.dragged = true; // you walked, and stopped
    Object.assign(t.cat, { x: 0, z: -20 });
    w.trail = trail.map(c => ({ ...c }));
    w.trailAt = 0;
    w.seesToy = false; // it looked: the wall hides the feather
    w.heldUp = false;
    return { ...t, w };
  };
  const roundTheEnd = [
    { x: 8, z: -10 },
    { x: 8, z: 0 },
  ];

  it('keeps the game going with your cat far behind you, on its way round the wall to you (#2393)', () => {
    const t = behindTheWall(roundTheEnd);
    expect(Math.hypot(t.cat.x - t.player.x, t.cat.z - t.player.z)).toBeGreaterThan(16);
    t.step();
    expect(t.c.wand).not.toBeNull();
    t.hold(() => !t.c.wand || t.cat.x > 4, 30); // it runs for the wall's end
    expect(t.c.wand).not.toBeNull();
    expect(t.cat.x).toBeGreaterThan(4);
  });

  it('ends the game as lost with your cat far behind you and held up, or too far round (#2393)', () => {
    const held = behindTheWall(roundTheEnd);
    held.w.heldUp = true; // it couldn't see the next corner, nor a way of its own
    held.step();
    expect(held.c.wand).toBeNull();
    expect(held.toasts.at(-1)).toContain('Vart tog du vägen');
    const far = behindTheWall([
      { x: 60, z: -20 },
      { x: 60, z: 0 },
    ]); // round a corner 60 m off: over 80 m to run
    far.step();
    expect(far.c.wand).toBeNull();
    expect(far.toasts.at(-1)).toContain('Vart tog du vägen');
  });

  it('ends the game as lost with your cat far behind you in plain sight of the feather, a corner you turned or not (#2393)', () => {
    const t = behindTheWall(roundTheEnd);
    t.w.trailAt = 1; // a corner you turned since it last looked, still ahead of it
    t.w.seesToy = true; // but it saw the feather: it isn't on its way round
    t.step();
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('Vart tog du vägen');
  });

  it('puts the wand away when the feather lies still until your cat is bored', () => {
    const b = playing();
    b.hold(() => !b.c.wand);
    expect(b.c.wand).toBeNull();
    expect(b.toasts.at(-1)).toContain('tråkit');
  });

  it('tires your cat after three catches: the game ends, and it won’t play again for a while', () => {
    const t = playing();
    let caught = 0;
    for (let n = 0; n < 3; n++) {
      t.wave(() => !!t.cat.pounce);
      t.hold(() => t.c.wand!.restS > 0);
      caught = t.c.wand!.catches;
      t.hold(() => !t.c.wand || t.c.wand.restS <= 0);
    }
    expect(caught).toBe(3);
    expect(t.c.wand).toBeNull();
    expect(t.cat.nope).toBeLessThan(5); // its menu still opens: it can be petted
    t.c.play(t.cat);
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('orkar inte');
  });

  it('ends the game when you’re moved far from your cat, or set it free', () => {
    const t = playing();
    t.player.x += 20; // a jump, not a walk: speed stays 0
    t.step();
    expect(t.c.wand).toBeNull();
    const f = playing();
    f.c.setFree();
    expect(f.c.wand).toBeNull();
    expect(f.cat.state).toBe('sit');
  });

  it('won’t start with a weapon drawn, and drawing one calls the game off', () => {
    const t = colony();
    petUntilReady(t.c, t.cat);
    t.c.adopt(t.cat);
    t.hands.free = false;
    t.hands.armed = true;
    t.c.play(t.cat);
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('vapnet');
    const p = playing();
    p.hands.free = false;
    p.step();
    expect(p.c.wand).toBeNull();
    expect(p.cat.state).toBe('sit');
  });

  it('puts the shovel away when the game starts, and leaves it in your hands when it doesn’t (#2228)', () => {
    const t = colony();
    petUntilReady(t.c, t.cat);
    t.c.adopt(t.cat);
    t.hands.free = false; // the shovel
    t.player.speed = 1;
    t.c.play(t.cat);
    expect(t.toasts.at(-1)).toContain('Stå still');
    expect(t.hands.free).toBe(false);
    t.player.speed = 0;
    t.c.play(t.cat);
    expect(t.c.wand).not.toBeNull();
    expect(t.hands.free).toBe(true);
  });

  it('lets Bulten’s game of tag take your cat from the wand, even between pounces', () => {
    const t = playing();
    t.cat.dogPals = CAT_DOG_PALS;
    t.c.playDog({ x: 3, z: 0 }, true);
    expect(t.cat.state).toBe('romp');
    t.step();
    expect(t.c.wand).toBeNull();
    expect(t.cat.pounce).toBeNull();
    expect(t.cat.state).toBe('romp');
  });

  it('won’t start while you walk, which would end it at once', () => {
    const t = colony();
    petUntilReady(t.c, t.cat);
    t.c.adopt(t.cat);
    t.player.speed = 1.5;
    t.c.play(t.cat);
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('Stå still');
  });

  it('won’t start while your cat cowers, romps with Bulten, rides or hops', () => {
    const t = colony();
    petUntilReady(t.c, t.cat);
    t.c.adopt(t.cat);
    for (const state of [CatState.COWER, CatState.ROMP, CatState.UNDER, CatState.HOP, CatState.EPA]) {
      t.cat.state = state;
      t.c.play(t.cat);
      expect(t.c.wand).toBeNull();
      expect(t.cat.state).toBe(state);
    }
    t.cat.state = CatState.SIT;
    t.cat.ride = { x: 1, z: 0 } as CatCar; // sat on a car
    t.c.play(t.cat);
    expect(t.c.wand).toBeNull();
    expect(t.toasts.at(-1)).toContain('annat för sej');
    t.cat.ride = null;
    t.c.play(t.cat);
    expect(t.c.wand).not.toBeNull();
  });

  it('doesn’t pounce through a wall at a feather behind it', () => {
    const t = playing(
      (_x, _z) => false,
      o => o.z < -0.75,
    ); // a wall north of z = −0.75, where the feather lies at first
    let tempted = 0;
    t.wave(() => {
      const w = t.c.wand;
      if (!w) return true;
      if (t.cat.pounce) expect(t.cat.pounce.z).toBeGreaterThanOrEqual(-0.75); // never at a spot behind it
      if (w.toy.z < -0.75 && wandMove(w) === WandMove.POUNCE) tempted++; // it would, in reach of a moving feather
      return false;
    });
    expect(tempted).toBeGreaterThan(0);
  });

  it('ends the game when you send your cat home, and your cat called back doesn’t pounce', () => {
    const t = playing();
    t.wave(() => !!t.cat.pounce);
    t.c.sendHome();
    t.c.call(t.player);
    t.step();
    expect(t.c.wand).toBeNull();
    expect(t.cat.pounce).toBeNull();
    t.hold(() => t.cat.state === CatState.HOP, 40);
    expect(t.cat.state).not.toBe('hop');
  });

  it('spawnNear makes a new stray on dry land right by the player, ready to adopt', () => {
    const { c, player } = colony(x => x > 0); // water east of x = 0: the cat must land west of it
    player.x = 50;
    player.z = -20;
    const k = c.spawnNear({ x: 0, z: -20 });
    expect(c.cats).toHaveLength(2);
    expect(k).toMatchObject({ owned: false, pets: 0, name: 'Kisse' });
    expect(Math.hypot(k.x, k.z + 20)).toBeCloseTo(1.5); // CAT_NEW_M: every try is this far out, and one of them is dry
    expect(k.x <= 0).toBe(true);
    c.adopt(k);
    expect(c.owned).toBe(k);
  });

  it('a second cat cannot be adopted while you own one', () => {
    const { c, cat } = colony();
    petUntilReady(c, cat);
    c.adopt(cat);
    const other: Cat = { ...cat, owned: false, pets: 0 };
    c.cats.push(other);
    for (let i = 0; i < 50; i++) {
      other.nope = 0;
      expect(petNow(c, other)).toBe(false);
    }
  });

  it('follows the player, stays out of the way, and is never despawned', () => {
    const { c, cat, player } = colony();
    c.adopt(cat);
    player.x = 30;
    for (let i = 0; i < 600; i++) c.update(player, 1 / 30);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(3);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeGreaterThan(1.6); // outside petting reach while it follows
    player.x = 1000; // far past the despawn radius
    c.update(player, 1 / 30);
    expect(c.cats).toContain(cat);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(10); // caught up out of sight
  });
});

describe('your cat rides along', () => {
  // a car of this type 6 m from the player, with the player in it
  function getIn(type: string, collide?: CollideStub, water?: Parameters<typeof colony>[0]) {
    const t = colony(water, collide),
      car: CatCar = { type, x: 6, z: 0, h: 0, v: 0 };
    t.drive.cars.push(car);
    t.c.adopt(t.cat);
    t.drive.riding = true;
    t.drive.pcar = car;
    return { ...t, car };
  }

  for (const [type, y] of [
    ['epa', 0.77],
    ['traktor', 2.75],
    ['volvo', 0.8],
    ['saab', 0.8],
    ['polis', 0.8],
  ] as const) {
    it(`gets into the ${type} and sits ${y} m up`, () => {
      const { c, cat, car, player } = getIn(type);
      run(c, player, 3);
      expect(cat.ride).toBe(car);
      expect(cat.seat?.y).toBeCloseTo(y);
      expect(!!cat.seat?.inside).toBe(!(type === 'epa' || type === 'traktor')); // inside a car it is hidden behind the glass
    });
  }

  it("gets into the flakmoped's load bed, though you sit on its saddle", () => {
    const { c, cat, car, player } = getIn('flakmoped');
    car.T = { saddle: {} };
    run(c, player, 3);
    expect(cat.ride).toBe(car);
    expect(cat.seat?.y).toBeCloseTo(0.47);
    expect(cat.seat?.z).toBeLessThan(0); // ahead of the handlebars
    expect(cat.seat?.inside).toBeFalsy();
  });

  it("doesn't get onto a saddled moped without a flak", () => {
    const { c, cat, car, player } = getIn('scooter');
    car.T = { saddle: {} };
    run(c, player, 3);
    expect(cat.ride).toBeNull();
    expect(car.cat).toBeFalsy();
  });

  it("doesn't board a two-wheeler", () => {
    const { c, cat, car, player } = getIn('crosser');
    car.T = { twoWheel: true };
    run(c, player, 3);
    expect(cat.ride).toBeNull();
    expect(car.cat).toBeFalsy();
  });

  it('gets out when you do, and follows you again', () => {
    const { c, cat, car, player, drive } = getIn('volvo');
    run(c, player, 3);
    drive.riding = false;
    drive.pcar = null;
    run(c, player, 4);
    expect(cat.ride).toBeNull();
    expect(car.cat).toBeNull();
    expect(cat.seat).toBeNull();
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(3);
  });

  // getting out puts you 2 m to the car's left, or to its right when something is in the way there
  it.each([-1, 1])('lands on the side away from you, out of petting reach, so E gets you back in (you at %i)', side => {
    const { c, cat, car, player, drive } = getIn('volvo');
    run(c, player, 3);
    player.x = car.x + 2 * side;
    player.z = car.z;
    drive.riding = false;
    drive.pcar = null;
    run(c, player, 0.6); // the hop down
    expect((cat.x - car.x) * side).toBeLessThan(0);
    expect(cat.state).not.toBe('walk'); // it doesn't wander off
    run(c, player, 4);
    expect(c.nearest()).toBeNull();
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(3);
  });

  // a thin fence along x = at, which keeps what meets it on its own side
  const fence = (at: number) => (o: { x: number }, r: number) => {
    if (Math.abs(o.x - at) >= r) return false;
    o.x = o.x < at ? at - r : at + r;
    return true;
  };

  it.each([-1, 1])(
    'never hops off through a fence beside the car, nor within petting reach (fence at side %i)',
    side => {
      const at = 6 + 1.2 * side,
        { c, cat, car, player, drive } = getIn('volvo', fence(at));
      run(c, player, 3);
      expect(cat.ride).toBe(car);
      player.x = car.x - 2 * side; // you got out on the other side
      player.z = car.z;
      drive.riding = false;
      drive.pcar = null;
      run(c, player, 4);
      expect((cat.x - at) * side).toBeLessThan(0); // on the car's side of it
      expect(c.nearest()).toBeNull();
      expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(4);
    },
  );

  // where your cat lands when you get out of a car turned 1 rad, in the car's frame: metres to its right and behind its middle
  type Place = { right: number; back: number };
  function landing(
    o: { wall?: (p: Place) => boolean; water?: (p: Place) => boolean; collide?: CollideStub; you?: Place } = {},
  ) {
    const H = 1,
      frame = (x: number, z: number): Place => ({
        right: (x - 6) * Math.cos(H) + z * Math.sin(H),
        back: -(x - 6) * Math.sin(H) + z * Math.cos(H),
      });
    let on = false; // nothing in the way until you are both in
    const { c, cat, car, player, drive } = getIn(
      'volvo',
      (q, r) => on && (o.collide ? o.collide(q, r) : !!o.wall?.(frame(q.x, q.z))),
      (x, z) => on && !!o.water?.(frame(x, z)),
    );
    run(c, player, 3);
    expect(cat.ride).toBe(car);
    on = true;
    car.h = H;
    const you = o.you ?? { right: -2, back: 0 };
    player.x = car.x + Math.cos(H) * you.right - Math.sin(H) * you.back;
    player.z = car.z + Math.sin(H) * you.right + Math.cos(H) * you.back;
    drive.riding = false;
    drive.pcar = null;
    c.update(player, 1 / 30);
    return { ...frame(cat.hop!.tx, cat.hop!.tz), turn: Math.atan2(Math.sin(cat.h - H), Math.cos(cat.h - H)) };
  }
  const beside = (p: Place) => p.right > 0.5,
    behind = (p: Place) => p.back > 2 && Math.abs(p.right) < 0.5,
    ahead = (p: Place) => p.back < -2,
    yours = (p: Place) => p.right < -0.5;
  const any =
    (...l: ((p: Place) => boolean)[]) =>
    (p: Place) =>
      l.some(f => f(p));
  const FAR = { right: 1.8, back: 1.4, turn: Math.PI / 2 },
    BEHIND = { right: 0, back: 3.2, turn: Math.PI },
    AHEAD = { right: 0, back: -3.2, turn: 0 },
    YOURS = { right: -1.8, back: 3.2, turn: -Math.PI / 2 };
  it.each([
    ['on the far side', {}, FAR],
    ['behind with a wall on the far side', { wall: beside }, BEHIND],
    ['behind with water on the far side', { water: beside }, BEHIND],
    ['ahead with a wall on the far side and water behind', { wall: beside, water: behind }, AHEAD],
    ['ahead when you stand behind', { wall: beside, you: { right: -1, back: 3.2 } }, AHEAD],
    ['on the far side with water all round', { water: () => true }, FAR],
    ['further back on your side with the rest walled off', { wall: any(beside, behind, ahead) }, YOURS],
  ])('lands %s', (_, o, want) => {
    const at = landing(o);
    expect(at.right).toBeCloseTo(want.right);
    expect(at.back).toBeCloseTo(want.back);
    expect(Math.abs(Math.sin((at.turn - want.turn) / 2))).toBeCloseTo(0);
  });

  it('stays by the car when it is shut in all round', () => {
    const at = landing({
      collide: (q, r) => {
        const dx = q.x - 6,
          d = Math.hypot(dx, q.z);
        if (d < 1.5 - r) return false;
        q.x = 6 + (dx / d) * (1.5 - r);
        q.z *= (1.5 - r) / d;
        return true;
      },
    });
    expect(Math.hypot(at.right, at.back)).toBeCloseTo(1.25);
    expect(at.right).toBeGreaterThan(0); // towards the far side
  });

  it('stops short on dry ground rather than land in water', () => {
    const at = landing({ water: beside, wall: any(behind, ahead, yours) });
    expect(at.right).toBeLessThanOrEqual(0.5);
    expect(Math.hypot(at.right, at.back)).toBeLessThan(3);
  });

  it('stops short out of petting reach rather than land beside you', () => {
    // you stand behind the car, with water on the far side and ahead: the dry spots are all within reach of you
    const you = { right: -0.6, back: 3.2 },
      at = landing({ water: any(beside, ahead), you });
    expect(Math.hypot(at.right - you.right, at.back - you.back)).toBeGreaterThan(1.6);
  });

  it('stops as far from the car as it gets when every way is walled off', () => {
    const at = landing({ wall: any(beside, behind, ahead, yours) });
    expect(Math.hypot(at.right, at.back)).toBeGreaterThan(2);
  });

  it("doesn't hop across a ditch", () => {
    const ditch = (p: Place) => p.back > 2 && p.back < 2.6;
    const at = landing({ wall: beside, water: ditch });
    expect(at.right).toBeCloseTo(0);
    expect(at.back).toBeCloseTo(-3.2); // ahead
  });

  it('lands on dry ground behind a car driven nose first into the water', () => {
    const at = landing({ water: p => p.back < 1 || beside(p) }); // its middle and its far side in the lake
    expect(at.right).toBeCloseTo(0);
    expect(at.back).toBeCloseTo(3.2);
  });

  it('makes a stray on the EPA flak hop off', () => {
    const { c, cat, car, player } = getIn('epa');
    const stray: Cat = { ...cat, owned: false, x: 6, z: 0, state: CatState.SIT, ride: car };
    car.cat = stray;
    c.cats.push(stray);
    run(c, player, 3);
    expect(cat.ride).toBe(car);
    expect(stray.ride).toBeNull();
  });

  it('lands on the ground, not on the car, when the car is taken away mid-hop', () => {
    const { c, cat, car, player } = getIn('volvo');
    for (let i = 0; i < 90 && cat.hop?.onto !== car; i++) c.update(player, 1 / 30);
    expect(cat.hop?.onto).toBe(car); // on its way up
    c.hopOffCar(car); // Skroten takes the car
    car.x = 500; // and it is gone
    run(c, player, 1);
    expect(cat.ride).toBeNull();
    expect(car.cat).toBeNull();
  });

  it('stays put when the car is out of reach', () => {
    const { c, cat, car, player } = getIn('volvo');
    car.x = 500;
    run(c, player, 3);
    expect(cat.ride).toBeNull();
  });
});

describe('sending your cat home, calling it and setting it free', () => {
  it('goes home out of the world, even from a car, and comes back running when called', () => {
    const { c, cat, player, drive } = colony();
    const car: CatCar = { type: 'volvo', x: 2, z: 0, h: 0, v: 0 };
    c.adopt(cat);
    drive.riding = true;
    drive.pcar = car;
    run(c, player, 3);
    expect(cat.ride).toBe(car);
    c.sendHome();
    expect(c.home).toBe(true);
    expect(c.cats).not.toContain(cat);
    expect(car.cat).toBeNull();
    expect(cat.ride).toBeNull();
    drive.riding = false;
    drive.pcar = null;
    c.call(player);
    expect(c.home).toBe(false);
    expect(c.cats).toContain(cat);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeGreaterThan(10); // out of sight at first
    run(c, player, 15);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(3);
  });

  it('set free, it is a stray again: it stops following and can be adopted anew', () => {
    const { c, cat, player } = colony();
    c.adopt(cat);
    c.setFree();
    expect(c.owned).toBeNull();
    expect(cat.owned).toBe(false);
    player.x = 30;
    run(c, player, 10);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeGreaterThan(20);
    player.x = 0;
    cat.x = 1;
    cat.z = 0;
    petUntilReady(c, cat);
  });

  it('set free while at home, it is gone for good', () => {
    const { c, cat } = colony();
    c.adopt(cat);
    c.sendHome();
    c.setFree();
    expect(c.home).toBe(false);
    expect(c.owned).toBeNull();
    expect(c.cats).not.toContain(cat);
  });
});

describe('strays on the EPA flak', () => {
  // a standing EPA (or another car) by a sitting stray, the player out of the way
  function epaScene(type = 'epa') {
    const t = colony(),
      car: CatCar = { type, x: 4, z: 0, h: 0, v: 0 };
    t.drive.cars.push(car);
    t.player.x = -20;
    return { ...t, car };
  }

  it('trots over, hops on, rides while it drives, and hops off once it has stood still a while', () => {
    const { c, cat, car, player } = epaScene();
    for (let i = 0; i < 3000 && !cat.ride; i++) {
      if (cat.state === CatState.WALK || cat.state === CatState.FLEE) {
        cat.state = CatState.SIT;
        cat.t = 99;
      }
      c.update(player, 1 / 30);
    }
    expect(cat.ride).toBe(car);
    expect(car.cat).toBe(cat);
    car.v = 5;
    run(c, player, 5); // driving: it stays on, whatever its timer says
    expect(cat.ride).toBe(car);
    car.v = 0; // standing: it gets off within a couple of minutes (and may come back on later)
    let off = false;
    for (let i = 0; i < 120 * 30 && !off; i++) {
      c.update(player, 1 / 30);
      off = !cat.ride && cat.state !== CatState.HOP && !car.cat;
    }
    expect(off).toBe(true);
  });

  for (const [type, takes] of [
    ['flakmoped', true],
    ['volvo', false],
  ] as const)
    it(`${takes ? 'hops' : "doesn't hop"} onto a standing ${type}`, () => {
      const { c, cat, car, player } = epaScene(type);
      for (let i = 0; i < 3000 && !cat.ride; i++) {
        if (cat.state === CatState.WALK || cat.state === CatState.FLEE) {
          cat.state = CatState.SIT;
          cat.t = 99;
        }
        c.update(player, 1 / 30);
      }
      expect(cat.ride).toBe(takes ? car : null);
      if (takes) expect(cat.seat?.y).toBeCloseTo(0.47);
    });

  it("waits beside the flakmoped's bed, not behind it, and sits in the bed", () => {
    const { c, cat, car, player } = epaScene('flakmoped');
    let from: { x: number; z: number } | null = null;
    for (let i = 0; i < 3000 && !cat.ride; i++) {
      if (cat.state === CatState.WALK || cat.state === CatState.FLEE) {
        cat.state = CatState.SIT;
        cat.t = 99;
      }
      c.update(player, 1 / 30);
      if (cat.state === CatState.HOP && !from) from = { x: cat.hop!.x0, z: cat.hop!.z0 };
    }
    expect(cat.ride).toBe(car);
    expect(Math.hypot(from!.x - (car.x + 1.1), from!.z - -0.62)).toBeLessThan(0.6); // the moped faces north: its right side
    expect(Math.abs(cat.seat!.z - -0.62)).toBeLessThanOrEqual(0.2);
    expect(Math.abs(cat.seat!.x)).toBeLessThanOrEqual(0.2);
  });

  it('adopted mid-hop onto the flak, it lands on the ground and leaves the EPA free', () => {
    const { c, cat, car, player } = epaScene();
    for (let i = 0; i < 3000 && cat.state !== CatState.HOP; i++) {
      if (cat.state === CatState.WALK || cat.state === CatState.FLEE) {
        cat.state = CatState.SIT;
        cat.t = 99;
      }
      c.update(player, 1 / 30);
    }
    expect(cat.hop?.onto).toBe(car);
    c.adopt(cat);
    run(c, player, 2);
    expect(cat.ride).toBeNull();
    expect(car.cat).toBeNull();
  });

  it('trotting to an EPA that Skroten takes, it sits down and never boards the gone car', () => {
    const { c, cat, car, player, drive } = epaScene();
    for (let i = 0; i < 3000 && cat.state !== CatState.EPA; i++) {
      if (cat.state === CatState.WALK || cat.state === CatState.FLEE) {
        cat.state = CatState.SIT;
        cat.t = 99;
      }
      c.update(player, 1 / 30);
    }
    expect(cat.epa).toBe(car); // on its way to the tailgate
    c.hopOffCar(car); // Skroten takes the car
    drive.cars.splice(drive.cars.indexOf(car), 1); // and it is gone
    expect(cat.epa).toBeNull();
    expect(cat.state).toBe('sit');
    run(c, player, 10);
    expect(cat.ride).toBeNull();
    expect(cat.hop).toBeNull();
    expect(car.cat).toBeFalsy();
  });

  it('your cat sent home mid-hop into your car leaves the car free', () => {
    const { c, cat, car, player, drive } = epaScene();
    c.adopt(cat);
    cat.x = 2; // within hopping reach of the EPA
    drive.riding = true;
    drive.pcar = car;
    c.update(player, 1 / 30);
    expect(cat.hop?.onto).toBe(car);
    c.sendHome();
    expect(car.cat).toBeNull();
    expect(cat.hop).toBeNull();
  });
});

describe('your cat and water', () => {
  it('catches up on dry land when it ends up in the lake', () => {
    const wet = (x: number) => x > 50; // a lake east of x = 50
    const { c, cat, player } = colony(wet);
    c.adopt(cat);
    cat.x = 60; // in the lake
    for (let i = 0; i < 30; i++) c.update(player, 1 / 30);
    expect(wet(cat.x)).toBe(false);
    expect(Math.hypot(cat.x - player.x, cat.z - player.z)).toBeLessThan(10);
  });
});

describe('naming your cat', () => {
  it('takes a trimmed name of at most 16 characters, ignores a blank one, and uses it when you talk to it', () => {
    const { c, cat, toasts } = colony();
    expect(cat.name).toBe('Kisse');
    c.rename('  Måns  ');
    expect(cat.name).toBe('Kisse'); // not yours yet
    c.adopt(cat);
    c.rename('  Måns  ');
    expect(cat.name).toBe('Måns');
    c.rename('   ');
    expect(cat.name).toBe('Måns');
    c.rename('Kattis von Vrigstad den Store');
    expect(cat.name).toBe('Kattis von Vrigs');
    c.rename('Måns');
    c.sendHome();
    expect(toasts.at(-1)).toContain('Måns');
  });
});

describe("a cat's menu", () => {
  const player = { x: 0, z: 0 };
  it("stays open while you are on foot within 4 m and the cat isn't running off", () => {
    expect(canTend({ x: 3.9, z: 0, state: CatState.SIT }, player, false)).toBe(true);
    expect(canTend({ x: 0, z: 2, state: CatState.FOLLOW }, player, false)).toBe(true); // your own cat, following you
    expect(canTend({ x: 4, z: 0, state: CatState.SIT }, player, false)).toBe(false);
    expect(canTend({ x: 3, z: 3, state: CatState.FOLLOW }, player, false)).toBe(false); // 4.24 m away
  });
  it('closes when the cat bolts or you get in a car', () => {
    expect(canTend({ x: 1, z: 0, state: CatState.FLEE }, player, false)).toBe(false);
    expect(canTend({ x: 1, z: 0, state: CatState.SIT }, player, true)).toBe(false);
  });
});

describe('seatOnGround', () => {
  it('turns a seat in the car’s frame as the car’s mesh turns it: +z points backwards', () => {
    const at = { x: 0, z: 0 };
    // facing north (h = 0, −z ahead): a seat 1.5 m back is 1.5 m south
    expect(seatOnGround({ x: 10, z: 5, h: 0 }, { x: 0, z: 1.5 }, at)).toEqual({ x: 10, z: 6.5 });
    // facing east (h = π/2): back is west, and the car's right (+x) is south
    seatOnGround({ x: 0, z: 0, h: Math.PI / 2 }, { x: 0.35, z: 1.5 }, at);
    expect(at.x).toBeCloseTo(-1.5);
    expect(at.z).toBeCloseTo(0.35);
  });
});

describe('your cat and Bulten', () => {
  const DOG = { x: 6, z: 0 }; // he barks from 6 m east of you
  // you at the origin with your own cat beside you, settled
  const yours = () => {
    const t = colony();
    t.c.adopt(t.cat);
    run(t.c, t.player, 1);
    return t;
  };

  it('bolts from him, crouches behind you, or hides under a parked car, and each happens', () => {
    const seen = new Set<string>();
    const t = yours(),
      car: CatCar = { type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED };
    t.drive.cars.push(car);
    for (let i = 0; i < 40 && seen.size < 3; i++) {
      t.c.scare(DOG);
      seen.add(t.cat.state);
      run(t.c, t.player, 10); // quiet again: it comes back
      expect(t.cat.ride).toBe(null);
      expect(t.cat.state).not.toBe('cower');
      expect(t.cat.state).not.toBe('under');
    }
    expect([...seen].sort()).toEqual(['cower', 'flee', 'under']);
  });

  it('crouches on your far side from him while he barks, and gets up once he has been quiet a while', () => {
    const t = yours();
    for (let i = 0; i < 40 && t.cat.state !== CatState.COWER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    expect(t.cat.state).toBe('cower');
    for (let s = 0; s < 3; s++) {
      run(t.c, t.player, 1);
      t.c.scare(DOG); // he keeps on
    }
    expect(t.cat.x).toBeLessThan(-0.4); // behind you, away from him
    expect(t.cat.speed).toBe(0);
    run(t.c, t.player, 5);
    expect(t.cat.state).not.toBe('cower');
  });

  it('hides under the car, crouched, while scared, then comes out and follows you again', () => {
    const t = yours(),
      car: CatCar = { type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED };
    t.drive.cars.push(car);
    for (let i = 0; i < 40 && t.cat.state !== CatState.UNDER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    run(t.c, t.player, 1.5);
    expect(t.cat.state).toBe('under');
    expect(Math.hypot(t.cat.x - (car.x + 0.85), t.cat.z - car.z)).toBeLessThan(0.35); // under its side facing him (east)
    expect(t.cat.speed).toBe(0);
    expect(t.cat.ride).toBe(null); // under it, not in it
    expect(t.c.nearest()).toBe(null); // E gets you into the car, not to the cat
    run(t.c, t.player, 4);
    expect(t.cat.state).not.toBe('under');
    run(t.c, t.player, 5);
    expect(Math.hypot(t.cat.x, t.cat.z)).toBeLessThan(3); // back by you
  });

  it('stays under the car while he is about, however quiet, and comes out once he has gone', () => {
    const t = yours(),
      car: CatCar = { type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED };
    t.drive.cars.push(car);
    for (let i = 0; i < 40 && t.cat.state !== CatState.UNDER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    t.bulten.at = { x: 3, z: 2 }; // he hangs about, quiet, 6 m off
    run(t.c, t.player, 20);
    expect(t.cat.state).toBe('under');
    expect(t.cat.dog.x).toBe(3); // and it watches him
    t.bulten.at = { x: 30, z: 0 }; // he's off
    run(t.c, t.player, 1);
    expect(t.cat.state).not.toBe('under');
  });

  it('slips out from under the car after you if you go on out of sight, even with him still about', () => {
    const t = yours(),
      car: CatCar = { type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED };
    t.drive.cars.push(car);
    for (let i = 0; i < 40 && t.cat.state !== CatState.UNDER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    t.bulten.at = { x: 3, z: 2 };
    run(t.c, t.player, 2);
    expect(t.cat.state).toBe('under');
    Object.assign(t.player, { x: 0, z: 80 }); // you walk on
    run(t.c, t.player, 3);
    expect(t.cat.state).not.toBe('under');
    expect(Math.hypot(t.cat.x - t.player.x, t.cat.z - t.player.z)).toBeLessThan(10); // and it caught up
  });

  it('bolts out from under the car when someone gets in', () => {
    const t = yours(),
      car: CatCar = { type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED };
    t.drive.cars.push(car);
    for (let i = 0; i < 40 && t.cat.state !== CatState.UNDER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    run(t.c, t.player, 1.5);
    expect(t.cat.state).toBe('under');
    car.mode = CarMode.PLAYER;
    run(t.c, t.player, 0.1);
    expect(t.cat.state).toBe('flee');
    run(t.c, t.player, 0.5);
    expect(Math.hypot(t.cat.x - car.x, t.cat.z - car.z)).toBeGreaterThan(1.5);
  });

  it("doesn't run towards him to hide: a car the same way as the dog is no hiding place", () => {
    const t = yours();
    t.drive.cars.push({ type: 'volvo', x: 4, z: 0.5, h: 0, v: 0, mode: CarMode.PARKED }); // between the cat and him, a little off
    for (let i = 0; i < 30; i++) {
      t.c.scare(DOG);
      expect(t.cat.state).not.toBe('under');
      run(t.c, t.player, 10);
    }
    t.drive.cars[0]!.x = -4; // the other way: it hides there
    let hid = false;
    for (let i = 0; i < 30 && !hid; i++) {
      t.c.scare(DOG);
      hid = t.cat.state === CatState.UNDER;
      run(t.c, t.player, 10);
    }
    expect(hid).toBe(true);
  });

  it("doesn't hide under a two-wheeler: a bike has no underside", () => {
    const t = yours();
    t.drive.cars.push({ type: 'crosser', x: -3, z: 0, h: 0, v: 0, mode: CarMode.PARKED, T: { twoWheel: true } });
    for (let i = 0; i < 30; i++) {
      t.c.scare(DOG);
      expect(t.cat.state).not.toBe('under');
      run(t.c, t.player, 10);
    }
  });

  it("doesn't hide under a car someone drives", () => {
    const t = yours();
    t.drive.cars.push({ type: 'volvo', x: -3, z: 0, h: 0, v: 0, mode: CarMode.AI });
    for (let i = 0; i < 30; i++) {
      t.c.scare(DOG);
      expect(t.cat.state).not.toBe('under');
      run(t.c, t.player, 10);
    }
  });

  it('a stray, and a cat at home, are left alone', () => {
    const t = colony();
    t.c.scare(DOG);
    expect(t.cat.state).toBe('sit');
    t.c.adopt(t.cat);
    t.c.sendHome();
    t.c.scare(DOG);
    expect(t.cat.dog.s).toBe(0);
  });

  it('counts good meetings in a row towards being friends, a bad one starts over, and friends stay friends', () => {
    const t = yours();
    t.c.metDog(true);
    t.c.metDog(true);
    t.c.metDog(false);
    expect(t.cat.dogPals).toBe(0);
    for (let i = 0; i < CAT_DOG_PALS; i++) t.c.metDog(true);
    expect(dogFriends(t.cat)).toBe(true);
    t.c.metDog(false);
    expect(dogFriends(t.cat)).toBe(true);
  });

  it('plays tag: runs from him on his turn, and goes for him and pounces on its own', () => {
    const t = yours(),
      at = { ...DOG, x: 2 };
    t.c.playDog(at, true);
    run(t.c, t.player, 0.1);
    expect(t.cat.state).toBe('romp');
    const from = Math.hypot(t.cat.x - at.x, t.cat.z - at.z);
    for (let i = 0; i < 30; i++) {
      t.c.playDog(at, true);
      run(t.c, t.player, 1 / 30);
    }
    expect(Math.hypot(t.cat.x - at.x, t.cat.z - at.z)).toBeGreaterThan(from + 2);
    let pounced = false;
    for (let i = 0; i < 90; i++) {
      t.c.playDog(at, false);
      run(t.c, t.player, 1 / 30);
      if (t.cat.state === CatState.HOP) pounced = true;
    }
    expect(pounced).toBe(true);
    expect(Math.hypot(t.cat.x - at.x, t.cat.z - at.z)).toBeLessThan(2);
    run(t.c, t.player, 1); // he stopped playing
    expect(t.cat.state).not.toBe('romp');
  });
});

describe('your cat and Bulten, as the review found', () => {
  const DOG = { x: 6, z: 0 };
  const yours = () => {
    const t = colony();
    t.c.adopt(t.cat);
    run(t.c, t.player, 1);
    return t;
  };

  it('keeps to one reaction for as long as he keeps barking, and picks again once he has been quiet', () => {
    for (let seed = 0; seed < 6; seed++) {
      const t = yours();
      for (let i = 0; i < seed; i++) {
        t.c.scare(DOG);
        run(t.c, t.player, 10);
      }
      t.c.scare(DOG);
      const first = t.cat.dog.fright;
      for (let i = 0; i < 6; i++) {
        run(t.c, t.player, 2.5);
        t.c.scare(DOG);
        expect(t.cat.dog.fright).toBe(first);
      }
    }
  });

  it("doesn't hide under a car behind a wall, nor one out of reach", () => {
    for (const [car, wall] of [
      [{ type: 'volvo', x: -2.5, z: 0, h: 0, v: 0, mode: CarMode.PARKED }, true],
      [{ type: 'volvo', x: -14, z: 0, h: 0, v: 0, mode: CarMode.PARKED }, false],
    ] as [CatCar, boolean][]) {
      const t = wall ? colony(undefined, o => o.x < -1.3 && o.x > -1.8) : colony(); // a wall between you and the car
      t.c.adopt(t.cat);
      run(t.c, t.player, 1);
      t.drive.cars.push(car);
      for (let i = 0; i < 20; i++) {
        t.c.scare({ x: 0, z: 6 }); // from the south: the car is off to the side, and it bolts and cowers north, clear of the wall
        expect(t.cat.state, `${car.type} at ${car.x}, cat at ${t.cat.x.toFixed(1)}`).not.toBe('under');
        run(t.c, t.player, 10);
      }
    }
  });

  it('gets out of your car with you, even just after a scare', () => {
    const t = yours(),
      mine: CatCar = { type: 'volvo', x: 1, z: 1, h: 0, v: 0 };
    t.drive.cars.push(mine);
    t.c.scare(DOG);
    t.drive.riding = true;
    t.drive.pcar = mine;
    run(t.c, t.player, 1.5);
    expect(t.cat.ride).toBe(mine);
    t.drive.riding = false;
    t.drive.pcar = null;
    run(t.c, t.player, 1);
    expect(t.cat.ride).toBe(null);
  });

  it('picks its reaction at the first bark even when that finds it busy, so it never just reuses an old one', () => {
    const seen = new Set<number>();
    for (let n = 0; n < 12; n++) {
      const t = yours();
      for (let i = 0; i < n; i++) {
        t.cat.nope = 0;
        petNow(t.c, t.cat); // each pet rolls on the cats' stream: a different place in it each time
      }
      t.cat.state = CatState.FLEE; // busy at his first bark: bolting from a car, or mid-hop out of yours
      t.cat.t = 1;
      t.c.scare(DOG);
      run(t.c, t.player, 2);
      t.c.scare(DOG);
      seen.add(t.cat.dog.fright);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('set free while cowering, it stops: a stray takes no notice of him', () => {
    const t = yours();
    for (let i = 0; i < 40 && t.cat.state !== CatState.COWER; i++) {
      run(t.c, t.player, 10);
      t.c.scare(DOG);
    }
    expect(t.cat.state).toBe('cower');
    t.c.setFree();
    expect(t.cat.state).toBe('sit');
    expect(t.cat.dog.s).toBe(0);
  });
});

describe('the dev console’s dog-friends', () => {
  it('makes your cat and Bulten friends, flips back, and asks for a cat when you have none', () => {
    const t = colony(),
      c = new Commands(),
      owner = { owned: null as Cat | null };
    registerDogFriendsCommand(c, owner);
    expect(c.run('dog-friends')).toMatch(/adopt cat/);
    t.c.adopt(t.cat);
    owner.owned = t.cat;
    expect(c.run('dog-friends')).toBe('Kisse and Bulten are friends.');
    expect(dogFriends(t.cat)).toBe(true);
    expect(c.run('dog-friends on')).toBe('Kisse and Bulten are friends.'); // on stays on
    expect(c.run('dog-friends')).toBe('Kisse and Bulten are strangers again.');
    expect(t.cat.dogPals).toBe(0);
  });
});

describe('a startled cat', () => {
  // a stray 1 m east of the player, and a car driving `m` metres east of the cat
  function carScene(m: number) {
    const t = colony(),
      car: CatCar = { type: 'volvo', x: 1 + m, z: 0, h: 0, v: 8 };
    t.drive.cars.push(car);
    return { ...t, car };
  }

  it('freezes a moment, staring at the car, then bolts away from it', () => {
    const { c, cat, player } = carScene(10);
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FREEZE);
    expect(cat.speed).toBe(0);
    expect(Math.sin(cat.want)).toBeCloseTo(1); // facing east, towards the car
    let frozen = 1 / 30;
    for (let i = 0; i < 60 && cat.state === CatState.FREEZE; i++) {
      c.update(player, 1 / 30);
      frozen += 1 / 30;
    }
    expect(cat.state).toBe(CatState.FLEE);
    expect(frozen).toBeGreaterThanOrEqual(0.3);
    expect(frozen).toBeLessThanOrEqual(0.6 + 2 / 30);
    expect(Math.sin(cat.want)).toBeLessThan(0); // off to the west, away from it
  });

  it('freezes for between 0.3 and 0.6 s, and not always as long', () => {
    const times = new Set<number>();
    for (let n = 0; n < 12; n++) {
      const { c, cat, car, player } = carScene(10);
      car.v = 0; // standing still: no scare while the stream moves on by n rolls
      for (let i = 0; i < n; i++) petNow(c, cat);
      cat.state = CatState.SIT;
      cat.t = 5;
      cat.x = 1;
      cat.z = 0;
      car.v = 8;
      c.update(player, 1 / 30);
      expect(cat.state).toBe(CatState.FREEZE);
      expect(cat.t).toBeGreaterThanOrEqual(0.3 - 1 / 30);
      expect(cat.t).toBeLessThanOrEqual(0.6);
      times.add(Math.round(cat.t * 1000));
    }
    expect(times.size).toBeGreaterThan(3);
  });

  it('bolts at once from a car already close', () => {
    const { c, cat, player } = carScene(4);
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FLEE);
  });

  it('bolts at once when the car comes close while it is frozen', () => {
    const { c, cat, car, player } = carScene(10);
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FREEZE);
    car.x = cat.x + 3;
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FLEE);
  });

  it('bolts at once from a player sprinting right by it, and freezes first when they are a few steps off', () => {
    const near = colony();
    near.keys.run = true;
    near.player.speed = 7;
    near.c.update(near.player, 1 / 30); // 1 m away
    expect(near.cat.state).toBe(CatState.FLEE);
    const off = colony();
    off.keys.run = true;
    off.player.speed = 7;
    off.cat.x = 4; // inside the 5 m that scares it, outside the 2.5 m that skips the freeze
    off.c.update(off.player, 1 / 30);
    expect(off.cat.state).toBe(CatState.FREEZE);
  });

  it("can't be petted, nor its menu kept open, while frozen", () => {
    const { c, cat, car, player } = carScene(10);
    car.v = 0;
    expect(c.nearest()).toBe(cat); // in reach while the car stands
    car.v = 8;
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FREEZE);
    expect(c.nearest()).toBeNull();
    expect(canTend(cat, player, false)).toBe(false);
  });

  it("a frozen owned cat doesn't board your car, even within reach", () => {
    const t = colony(),
      yourCar: CatCar = { type: 'volvo', x: 1.5, z: 0, h: 0, v: 0 },
      other: CatCar = { type: 'volvo', x: 11, z: 0, h: 0, v: 8 };
    t.drive.cars.push(yourCar, other);
    t.c.adopt(t.cat);
    t.drive.riding = true;
    t.drive.pcar = yourCar;
    t.c.update(t.player, 1 / 30);
    expect(t.cat.state).toBe(CatState.FREEZE);
    expect(t.cat.hop).toBeNull();
    expect(yourCar.cat ?? null).toBeNull();
  });

  it("a bark from Bulten doesn't break a freeze", () => {
    const { c, cat, player } = carScene(10);
    c.adopt(cat);
    c.update(player, 1 / 30);
    expect(cat.state).toBe(CatState.FREEZE);
    c.scare({ x: -6, z: 0 });
    expect(cat.state).toBe(CatState.FREEZE);
  });
});
