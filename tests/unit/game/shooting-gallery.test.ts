import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { type GalleryMusic, ShootingGallery } from '#game/shooting-gallery';
import { STEP_S } from '#game/sim/fixed-step';
import type { PropPose } from '#game/sim/physics-world';
import {
  COUNT_WORDS,
  GALLERY_SPOT,
  gallerySequence,
  HURRY_S,
  PROGRAM_1_SEED,
  ROUND_S,
  VOID_LINE,
} from '#game/sim/shooting-gallery';
import { MOOSE_RINGS, ringsOf, TARGET_DISTANCES_M } from '#game/sim/shooting-range';
import { newGameState } from '#game/state';
import { makeRnd } from '#world/random';

const COUNT_S = COUNT_WORDS.length - 1; // a word a second, from Tre to Eld!
const IS_FOR_BEST = true, // a shot from the pickadoll as it comes (countsForBest)
  OTHER_GUN = false; // from any other, a bench build of the pickadoll too

// Node has no DOM: the plate and the stage get a stub that carries only what the gallery touches.
class FakeElement {
  hidden = true;
  className = '';
  textContent = '';
  readonly style: Record<string, string> = {};
  readonly classList = { toggle() {} };
  readonly ownerDocument = { createElement: () => new FakeElement(), createElementNS: () => new FakeElement() };
  readonly clientWidth = 640;
  readonly clientHeight = 360;
  setAttribute() {}
  append() {}
  querySelector() {
    return null; // no prompt on the stub's stage: the marks go at its end
  }
  replaceChildren() {}
  remove() {}
}

/** where every board's body stands in the stub world: 30 m south of the gallery's spot, its middle 1 m up (m) */
const BOARD_AT = { x: GALLERY_SPOT.x, y: 1, z: GALLERY_SPOT.z + 30 };
/** the moose's prop in the stub world: the first mover */
const MOOSE_PROP = TARGET_DISTANCES_M.length;

// A gallery at the firing line, its range built, with a music dep that writes down what it's asked, in order. Every
// board's body stands at BOARD_AT, facing the firing line, but the moose's, turned about to run west; the props in
// `loose` are down.
function gallery(o: { isRecord?: boolean } = {}) {
  const loose = new Set<number>();
  const world = {
    isLoose: (prop: number) => loose.has(prop),
    propPose(prop: number, out: PropPose) {
      Object.assign(out, BOARD_AT, { qx: 0, qy: prop === MOOSE_PROP ? 1 : 0, qz: 0, qw: prop === MOOSE_PROP ? 0 : 1 });
      return out;
    },
  };
  const heard: string[] = [];
  const music: GalleryMusic = {
    play: () => void heard.push('play'),
    stop: () => void heard.push('stop'),
    hurry: () => void heard.push('hurry'),
    sting: name => void heard.push('sting ' + name),
  };
  const game = newGameState(),
    player = { x: GALLERY_SPOT.x, z: GALLERY_SPOT.z },
    lent: string[] = [], // what the weapons were asked, in order
    wanted = { stars: 0 },
    flags: boolean[] = [], // what the range's flag was told, in order
    toasts: string[] = []; // what the toast said, in order
  const g = new ShootingGallery({
    $: () => new FakeElement() as unknown as HTMLElement,
    game,
    player,
    get stars() {
      return wanted.stars;
    },
    toast: (msg: string) => void toasts.push(msg),
    range: () => ({
      boardOf: prop => prop,
      propOf: board => board,
      world,
      lightBoard() {},
      wipeBoards() {},
      raiseFlag: (up: boolean) => void flags.push(up),
    }),
    weapons: {
      lend: () => void lent.push('lend'),
      giveBack: () => void lent.push('give back'),
      borrow: (weapon: string) => {
        lent.push('borrow ' + weapon);
        return weapon !== 'banana';
      },
      putBack: () => void lent.push('put back'),
    },
    practiceEnded: () => void lent.push('practice ended'),
    records: {
      best: () => null,
      offer: (_id, value) => ({ isRecord: !!o.isRecord, best: value, kept: true }),
    },
    rnd: makeRnd(1),
    camera: new THREE.PerspectiveCamera(),
    chime() {},
    music,
  });
  const commands = new Commands();
  g.registerCommands(commands);
  let clockS = 0;
  const runTo = (s: number) => {
    for (; clockS < s - 1e-9; clockS += STEP_S) g.update(STEP_S);
  };
  return { g, commands, heard, game, player, runTo, loose, lent, wanted, flags, toasts };
}

describe('the shooting gallery', () => {
  it('registers its command with a help line the console takes', () => {
    const { commands } = gallery();
    expect(commands.execute('gallery').ok).toBe(true);
  });

  it('plays the start sting at the count, the loop from Eld!, hurries it for the last seconds, and stings the end', () => {
    const { commands, heard, runTo } = gallery();
    commands.run('gallery');
    expect(heard).toEqual(['sting start']);
    runTo(COUNT_S - 0.1);
    expect(heard).toEqual(['sting start']); // silent through the count
    runTo(COUNT_S + 0.1);
    expect(heard).toEqual(['sting start', 'play']);
    runTo(COUNT_S + ROUND_S - HURRY_S - 0.1);
    expect(heard).toEqual(['sting start', 'play']);
    runTo(COUNT_S + ROUND_S - HURRY_S + 0.1);
    expect(heard).toEqual(['sting start', 'play', 'hurry']);
    runTo(COUNT_S + ROUND_S + 0.1);
    expect(heard).toEqual(['sting start', 'play', 'hurry', 'stop', 'sting end']);
  });

  it('raises the range’s red flag while a round runs, and lowers it once the round is over', () => {
    const { g, commands, runTo, flags } = gallery();
    g.draw();
    expect(flags).toEqual([]); // no round: the flag stays down, and isn't told again
    commands.run('gallery');
    g.draw();
    g.draw();
    expect(flags).toEqual([true]);
    runTo(COUNT_S + ROUND_S + 60);
    g.draw();
    expect(g.state.running).toBe(false);
    expect(flags).toEqual([true, false]);
  });

  it('stings a record when the round set one', () => {
    const { g, commands, heard, runTo } = gallery({ isRecord: true });
    commands.run('gallery');
    const first = gallerySequence(PROGRAM_1_SEED).reduce((a, b) => (b.fromS < a.fromS ? b : a));
    runTo(COUNT_S + first.fromS + 0.1);
    expect(g.hit(first.board, 0, 0, 10, IS_FOR_BEST)).toBe(true); // behind the camera, so no "+N" is drawn
    runTo(COUNT_S + ROUND_S + 0.1);
    expect(heard.slice(-2)).toEqual(['stop', 'sting record']);
  });

  it('sets no record when another gun than the pickadoll scored in the round', () => {
    const { g, commands, heard, runTo } = gallery({ isRecord: true });
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    expect(g.hit(0, 0, 0, 10, OTHER_GUN)).toBe(true); // it still scores
    runTo(COUNT_S + ROUND_S + 0.1);
    expect(heard.slice(-2)).toEqual(['stop', 'sting end']);
  });

  it('scores where a shot met a board, in the board’s frame, times the range from where you stand', () => {
    const { g, commands, runTo } = gallery();
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    const board = 0, // a standing board, dark: none is lit in the round's first second
      rings = ringsOf(board);
    expect(rings.sizeM).toBe(1);
    // the red, 30 m off: 10 × 2
    expect(g.hit(board, BOARD_AT.x, BOARD_AT.y + rings.yM, BOARD_AT.z, IS_FOR_BEST)).toBe(true);
    expect(g.state.score).toBe(20);
    // the white, 0.2 m to the side: 3 × 2
    expect(g.hit(board, BOARD_AT.x + 0.2, BOARD_AT.y + rings.yM, BOARD_AT.z, IS_FOR_BEST)).toBe(true);
    expect(g.state.score).toBe(26);
  });

  it('counts the moose’s rings on its shoulder as it has turned', () => {
    const { g, commands, runTo } = gallery();
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    // turned about, its head and its rings are to the west of its middle
    expect(g.hit(MOOSE_PROP, BOARD_AT.x - MOOSE_RINGS.xM, BOARD_AT.y + MOOSE_RINGS.yM, BOARD_AT.z, IS_FOR_BEST)).toBe(
      true,
    );
    expect(g.state.score).toBe(20); // the red, 30 m off
    expect(g.hit(MOOSE_PROP, BOARD_AT.x + MOOSE_RINGS.xM, BOARD_AT.y + MOOSE_RINGS.yM, BOARD_AT.z, IS_FOR_BEST)).toBe(
      true,
    );
    expect(g.state.score).toBe(22); // its rump: off the rings, 1 × 2
  });

  it('scores nothing on a board that is down, until it stands again', () => {
    const { g, commands, runTo, loose } = gallery();
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    loose.add(0);
    expect(g.hit(0, BOARD_AT.x, BOARD_AT.y + ringsOf(0).yM, BOARD_AT.z, IS_FOR_BEST)).toBe(false);
    expect(g.state.score).toBe(0);
    loose.delete(0);
    expect(g.hit(0, BOARD_AT.x, BOARD_AT.y + ringsOf(0).yM, BOARD_AT.z, IS_FOR_BEST)).toBe(true);
  });

  it('only stops the music when the round is void or the title card ends it', () => {
    const walked = gallery();
    walked.commands.run('gallery');
    walked.runTo(COUNT_S + 1);
    walked.player.x += 100;
    walked.runTo(COUNT_S + 2);
    expect(walked.heard).toEqual(['sting start', 'play', 'stop']);

    const caught = gallery();
    caught.commands.run('gallery');
    caught.runTo(1);
    caught.game.titleCardT = 2;
    caught.runTo(2);
    expect(caught.heard).toEqual(['sting start', 'stop']);
  });

  describe('practice', () => {
    it('lends the pickadoll on the range, and takes it back as you walk off it', () => {
      const { commands, lent, player, runTo } = gallery();
      expect(commands.execute('practice').ok).toBe(true);
      expect(lent).toEqual(['borrow pickadoll']);
      runTo(1);
      expect(lent).toEqual(['borrow pickadoll']); // still on the range
      player.z += 100;
      runTo(1.1);
      expect(lent).toEqual(['borrow pickadoll', 'put back', 'practice ended']);
    });

    it('hands it back with practice off, and says so when there is nothing to hand back', () => {
      const { commands, lent } = gallery();
      expect(commands.execute('practice off').ok).toBe(false);
      commands.run('practice');
      expect(commands.execute('practice off').ok).toBe(true);
      expect(lent).toEqual(['borrow pickadoll', 'put back', 'practice ended']);
    });

    it('hands the borrowed gun back during a round too, and the round lends its pickadoll in its place', () => {
      const { commands, lent } = gallery();
      commands.run('practice minigun');
      commands.run('gallery');
      expect(commands.execute('practice off').ok).toBe(true);
      expect(lent).toEqual(['borrow minigun', 'put back', 'lend', 'practice ended']);
    });

    it('changes guns during a round: the gun from the table takes over from the round’s pickadoll', () => {
      const { commands, lent } = gallery();
      commands.run('gallery');
      expect(commands.execute('practice minigun').ok).toBe(true);
      expect(commands.execute('practice hagelbossa').ok).toBe(true);
      expect(lent).toEqual(['lend', 'give back', 'borrow minigun', 'borrow hagelbossa']);
    });

    it('keeps the round’s pickadoll when the table has no such gun', () => {
      const { commands, lent } = gallery();
      commands.run('gallery');
      expect(commands.execute('practice banana').ok).toBe(false);
      expect(lent).toEqual(['lend', 'give back', 'borrow banana', 'lend']);
    });

    it('borrows the weapon asked for, one after another, and refuses one there is not', () => {
      const { commands, lent } = gallery();
      commands.run('practice minigun');
      commands.run('practice Hagelbossa');
      expect(commands.execute('practice banana').ok).toBe(false);
      expect(lent).toEqual(['borrow minigun', 'borrow hagelbossa', 'borrow banana']);
      commands.run('practice off');
      expect(lent.at(-2)).toBe('put back');
    });

    it('refuses off the range, and a round started while practising is shot with the gun you borrowed', () => {
      const off = gallery();
      off.player.z += 100;
      expect(off.commands.execute('practice').ok).toBe(false);
      const first = gallery();
      first.commands.run('practice minigun');
      expect(first.commands.execute('gallery').ok).toBe(true);
      expect(first.lent).toEqual(['borrow minigun']);
    });

    it('ends with Gripen!, without the line for walking off', () => {
      const { commands, lent, game, runTo } = gallery();
      commands.run('practice');
      game.titleCardT = 2;
      runTo(STEP_S);
      expect(lent).toEqual(['borrow pickadoll', 'put back', 'practice ended']);
    });

    it('ends as the police come for you on the range', () => {
      const { commands, lent, wanted, runTo } = gallery();
      commands.run('practice');
      wanted.stars = 1;
      runTo(STEP_S);
      expect(lent).toEqual(['borrow pickadoll', 'put back', 'practice ended']);
    });

    it('ends as you get into a car on the grounds: practice is on foot', () => {
      const { commands, lent, game, runTo } = gallery();
      commands.run('practice minigun');
      game.inCar = true;
      runTo(STEP_S);
      expect(lent).toEqual(['borrow minigun', 'put back', 'practice ended']);
    });

    it('ends with a round as you get into a car in one, and the round’s pickadoll isn’t lent you in the car', () => {
      const { commands, lent, game, runTo, toasts } = gallery();
      commands.run('practice minigun');
      commands.run('gallery');
      game.inCar = true;
      runTo(STEP_S);
      expect(lent).toEqual(['borrow minigun', 'put back', 'practice ended']);
      expect(toasts.at(-1)).toBe(VOID_LINE); // the round's line, not covered by practice's
    });

    it('lends the round’s pickadoll again as the police end practice in a round, which goes on', () => {
      const { commands, lent, wanted, runTo } = gallery();
      commands.run('practice minigun');
      commands.run('gallery');
      wanted.stars = 1;
      runTo(STEP_S);
      expect(lent).toEqual(['borrow minigun', 'put back', 'lend', 'practice ended']);
    });
  });
});
