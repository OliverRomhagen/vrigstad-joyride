import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { type GalleryMusic, ShootingGallery } from '#game/shooting-gallery';
import { STEP_S } from '#game/sim/fixed-step';
import type { PropPose } from '#game/sim/physics-world';
import {
  BOARD_COUNT,
  COUNT_WORDS,
  GALLERY_SPOT,
  GalleryProgramId,
  gallerySequence,
  HURRY_S,
  PROGRAMS,
  VOID_LINE,
} from '#game/sim/shooting-gallery';
import { MOOSE_RINGS, ringsOf, TARGET_DISTANCES_M } from '#game/sim/shooting-range';
import { WEAPONS, WeaponId } from '#game/sim/shots';
import { newGameState } from '#game/state';
import { makeRnd } from '#world/random';
import { ridden } from './ridden';

const COUNT_S = COUNT_WORDS.length - 1; // a word a second, from Tre to Eld!
const PISTOLSERIEN = PROGRAMS[GalleryProgramId.PISTOLSERIEN],
  ROUND_S = PISTOLSERIEN.roundS;
const rowOf = (id: WeaponId) => WEAPONS.findIndex(w => w.id === id); // a gun's stock row (gunAt)
const PICKADOLL_ROW = rowOf(WeaponId.PICKADOLL), // a shot from the pickadoll as it comes, in a round begun with it
  MINIGUN_ROW = rowOf(WeaponId.MINIGUN); // from another gun

/** every element the stub document made, in order: a lit board's "×2" marks among them */
let made: FakeElement[] = [];
const make = () => {
  const el = new FakeElement();
  made.push(el);
  return el;
};

// Node has no DOM: the plate and the stage get a stub that carries only what the gallery touches.
class FakeElement {
  hidden = true;
  className = '';
  textContent = '';
  readonly style: Record<string, string> = {};
  readonly classList = { toggle() {} };
  readonly ownerDocument = { createElement: make, createElementNS: make };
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
function gallery(o: { isRecord?: boolean; best?: (id: string) => number | null } = {}) {
  made = [];
  const loose = new Set<number>(),
    shown: boolean[] = new Array(BOARD_COUNT).fill(false); // each board's gold face, as the range was last told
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
    toasts: string[] = [], // what the toast said, in order
    hands = { held: null as string | null }; // what is in your hands: what the table lent you, or the round's pickadoll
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
      lightBoard(k: number, on: boolean) {
        shown[k] = on;
      },
      wipeBoards() {},
      raiseFlag: (up: boolean) => void flags.push(up),
    }),
    weapons: {
      lend: () => {
        lent.push('lend');
        hands.held = WeaponId.PICKADOLL;
      },
      giveBack: () => {
        lent.push('give back');
        hands.held = null;
      },
      borrow: (weapon: string) => {
        lent.push('borrow ' + weapon);
        if (weapon === 'banana') return false;
        hands.held = weapon;
        return true;
      },
      putBack: () => {
        lent.push('put back');
        hands.held = null;
      },
      held: () => hands.held,
    },
    practiceEnded: () => void lent.push('practice ended'),
    records: {
      best: o.best ?? (() => null),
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
  // the "×2" over each board, in board order: the HUD's marks
  const marks = made.filter(el => el.className === 'gallery-mark');
  return { g, commands, heard, game, player, runTo, loose, shown, marks, lent, wanted, flags, toasts, hands };
}

const SEQ = gallerySequence(PISTOLSERIEN);

/** the boards drawn gold now, the boards whose "×2" shows, and the count the test hook gives, after a frame's draw */
function lights(t: ReturnType<typeof gallery>) {
  t.g.draw();
  const on = (xs: boolean[]) => xs.flatMap((x, k) => (x ? [k] : []));
  return { gold: on(t.shown), marks: on(t.marks.map(m => !m.hidden)), lit: t.g.state.lit };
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
    const first = gallerySequence(PISTOLSERIEN).reduce((a, b) => (b.fromS < a.fromS ? b : a));
    runTo(COUNT_S + first.fromS + 0.1);
    expect(g.hit(first.board, 0, 0, 10, PICKADOLL_ROW)).toBe(true); // behind the camera, so no "+N" is drawn
    runTo(COUNT_S + ROUND_S + 0.1);
    expect(heard.slice(-2)).toEqual(['stop', 'sting record']);
  });

  it('sets no record when another gun than the pickadoll scored in the round', () => {
    const { g, commands, heard, runTo } = gallery({ isRecord: true });
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    expect(g.hit(0, 0, 0, 10, MINIGUN_ROW)).toBe(true); // it still scores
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
    expect(g.hit(board, BOARD_AT.x, BOARD_AT.y + rings.yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(true);
    expect(g.state.score).toBe(20);
    // the white, 0.2 m to the side: 3 × 2
    expect(g.hit(board, BOARD_AT.x + 0.2, BOARD_AT.y + rings.yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(true);
    expect(g.state.score).toBe(26);
  });

  it('counts the moose’s rings on its shoulder as it has turned', () => {
    const { g, commands, runTo } = gallery();
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    // turned about, its head and its rings are to the west of its middle
    expect(g.hit(MOOSE_PROP, BOARD_AT.x - MOOSE_RINGS.xM, BOARD_AT.y + MOOSE_RINGS.yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(
      true,
    );
    expect(g.state.score).toBe(20); // the red, 30 m off
    expect(g.hit(MOOSE_PROP, BOARD_AT.x + MOOSE_RINGS.xM, BOARD_AT.y + MOOSE_RINGS.yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(
      true,
    );
    expect(g.state.score).toBe(22); // its rump: off the rings, 1 × 2
  });

  it('scores nothing on a board that is down, until it stands again', () => {
    const { g, commands, runTo, loose } = gallery();
    commands.run('gallery');
    runTo(COUNT_S + 0.1);
    loose.add(0);
    expect(g.hit(0, BOARD_AT.x, BOARD_AT.y + ringsOf(0).yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(false);
    expect(g.state.score).toBe(0);
    loose.delete(0);
    expect(g.hit(0, BOARD_AT.x, BOARD_AT.y + ringsOf(0).yM, BOARD_AT.z, PICKADOLL_ROW)).toBe(true);
  });

  describe('a board that lies down in its turn to be lit (#2223)', () => {
    const first = SEQ.reduce((a, b) => (b.fromS < a.fromS ? b : a)),
      last = SEQ.reduce((a, b) => (b.toS > a.toS ? b : a)),
      long = SEQ.find(l => l.toS - l.fromS >= 2)!, // room to hit it, let it fall and stand again inside its turn
      red = (board: number) => [BOARD_AT.x, BOARD_AT.y + ringsOf(board).yM, BOARD_AT.z] as const;

    it('stays dark while it lies down, and lights for the rest of its turn once it stands', () => {
      const t = gallery();
      t.commands.run('gallery');
      t.loose.add(first.board);
      t.runTo(COUNT_S + first.fromS + 0.1);
      expect(lights(t)).toEqual({ gold: [], marks: [], lit: 0 });
      t.loose.delete(first.board); // back on its stand, just after its turn began
      expect(lights(t)).toEqual({ gold: [first.board], marks: [first.board], lit: 1 });
      expect(t.g.hit(first.board, ...red(first.board), PICKADOLL_ROW)).toBe(true);
      expect(t.g.state.score).toBe(40); // the red, ×2 for 30 m, ×2 lit: the double is still there to earn
    });

    it('lights on time when it stands just before its turn', () => {
      const t = gallery();
      t.commands.run('gallery');
      t.loose.add(first.board);
      t.runTo(COUNT_S + first.fromS - STEP_S);
      t.loose.delete(first.board);
      t.runTo(COUNT_S + first.fromS + STEP_S);
      expect(lights(t).gold).toEqual([first.board]);
    });

    it('lights nothing while every board lies down, all round, and the order stays as it was', () => {
      const t = gallery();
      t.commands.run('gallery');
      for (let k = 0; k < BOARD_COUNT; k++) t.loose.add(k);
      for (const l of SEQ) {
        t.runTo(COUNT_S + (l.fromS + l.toS) / 2);
        expect(lights(t)).toEqual({ gold: [], marks: [], lit: 0 });
      }
      t.runTo(COUNT_S + ROUND_S + 0.1);
      expect(t.g.state.running).toBe(false);
      expect(gallerySequence(PISTOLSERIEN)).toEqual(SEQ); // skipped turns move no other board's
    });

    it('stays out once hit while lit, though it stands again inside its turn', () => {
      const t = gallery();
      t.commands.run('gallery');
      t.runTo(COUNT_S + long.fromS + 0.1);
      expect(lights(t).gold).toContain(long.board);
      expect(t.g.hit(long.board, ...red(long.board), PICKADOLL_ROW)).toBe(true);
      expect(t.g.state.score).toBe(40);
      t.loose.add(long.board); // it falls
      t.runTo(COUNT_S + long.fromS + 0.6);
      expect(lights(t).gold).not.toContain(long.board);
      t.loose.delete(long.board); // and stands again before its turn is over
      expect(lights(t).gold).not.toContain(long.board);
    });

    it('never lights the last board of the program if it lies down through its turn, and the round ends as ever', () => {
      const t = gallery();
      t.commands.run('gallery');
      t.loose.add(last.board);
      t.runTo(COUNT_S + last.fromS + 0.1);
      expect(lights(t).gold).not.toContain(last.board);
      t.runTo(COUNT_S + last.toS - STEP_S);
      expect(lights(t).gold).not.toContain(last.board);
      t.runTo(COUNT_S + ROUND_S + 0.1);
      expect(t.g.state.running).toBe(false);
      expect(lights(t)).toEqual({ gold: [], marks: [], lit: 0 });
    });

    it('keeps a board dark in the next round while it still lies down from the last', () => {
      const t = gallery();
      t.commands.run('gallery');
      t.runTo(COUNT_S + 1);
      for (let k = 0; k < BOARD_COUNT; k++) t.loose.add(k); // shot down, and the round void as you walk off
      t.player.x += 100;
      t.runTo(COUNT_S + 1.1);
      t.player.x -= 100;
      expect(t.g.state.running).toBe(false);
      t.commands.run('gallery');
      t.runTo(COUNT_S + 1.1 + COUNT_S + first.fromS + 0.1);
      expect(lights(t)).toEqual({ gold: [], marks: [], lit: 0 });
      t.loose.clear();
      expect(lights(t)).toEqual({ gold: [first.board], marks: [first.board], lit: 1 });
    });

    it('lights the same boards at 30 fps as at 60, and none while it is down', () => {
      // each board lies down from half a second before each of its turns to half a second into it
      const isDown = (k: number, shotS: number) =>
          SEQ.some(l => l.board === k && shotS >= l.fromS - 0.5 && shotS < l.fromS + 0.5),
        isDue = (k: number, shotS: number) => SEQ.some(l => l.board === k && shotS >= l.fromS && shotS < l.toS);
      const play = (stepsPerFrame: number) => {
        const t = gallery(),
          seen = new Map<number, ReturnType<typeof lights>>(); // by step
        t.commands.run('gallery');
        for (let n = 0; n * STEP_S < COUNT_S + ROUND_S + 0.5; ) {
          for (let s = 0; s < stepsPerFrame; s++, n++) {
            // down or up as of the clock this step brings the round to, as the physics step before it left the board
            for (let k = 0; k < BOARD_COUNT; k++)
              if (isDown(k, (n + 1) * STEP_S - COUNT_S)) t.loose.add(k);
              else t.loose.delete(k);
            t.g.update(STEP_S);
          }
          const now = lights(t),
            shotS = n * STEP_S - COUNT_S;
          expect(now.marks).toEqual(now.gold);
          expect(now.lit).toBe(now.gold.length);
          for (let k = 0; k < BOARD_COUNT; k++)
            expect(now.gold.includes(k), `board ${k} at ${shotS.toFixed(3)} s`).toBe(
              t.g.state.running && !isDown(k, shotS) && isDue(k, shotS),
            );
          seen.set(n, now);
        }
        return seen;
      };
      const at60 = play(1),
        at30 = play(2);
      expect([...at60.values()].some(f => f.gold.length > 0)).toBe(true);
      for (const [n, frame] of at30) expect(at60.get(n)).toEqual(frame);
    });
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
      game.ride = ridden();
      runTo(STEP_S);
      expect(lent).toEqual(['borrow minigun', 'put back', 'practice ended']);
    });

    it('ends with a round as you get into a car in one, and the round’s pickadoll isn’t lent you in the car', () => {
      const { commands, lent, game, runTo, toasts } = gallery();
      commands.run('practice minigun');
      commands.run('gallery');
      game.ride = ridden();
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

describe('each gun’s round at the range (#2303)', () => {
  const LANGHALLET = PROGRAMS[GalleryProgramId.LANGHALLET],
    KORTHALLET = PROGRAMS[GalleryProgramId.KORTHALLET];

  it('offers Pistolserien with the pickadoll lent when no gun from the table is in your hands, as before', () => {
    const { g, commands, lent } = gallery();
    expect(g.offers()).toBe(PISTOLSERIEN);
    expect(g.state.program).toBe(GalleryProgramId.PISTOLSERIEN);
    commands.run('gallery');
    expect(lent).toEqual(['lend']);
    expect(g.state.program).toBe(GalleryProgramId.PISTOLSERIEN);
    expect(g.offers()).toBeNull(); // one round at a time
  });

  it('starts the round of your own gun from the table, lending nothing', () => {
    const { g, commands, lent, hands } = gallery();
    hands.held = WeaponId.ALGSTUDSARE; // yours, in your hands: nothing borrowed
    commands.run('gallery');
    expect(lent).toEqual([]);
    expect(g.state.program).toBe(GalleryProgramId.LANGHALLET);
  });

  it('offers and starts the round of the gun from the table in your hands, lending nothing', () => {
    const { g, commands, lent } = gallery();
    commands.run('practice algstudsare');
    expect(g.offers()).toBe(LANGHALLET);
    expect(g.offerLabel()).toBe('Shoot Långhållet');
    commands.run('gallery');
    expect(lent).toEqual(['borrow algstudsare']);
    expect(g.state.program).toBe(GalleryProgramId.LANGHALLET);
    expect(g.state.timeLeftS).toBe(LANGHALLET.roundS);
  });

  it('borrows the gun named with gallery, and refuses one that isn’t on the table', () => {
    const { g, commands, lent, toasts } = gallery();
    expect(commands.execute('gallery tysta-tora').ok).toBe(false);
    expect(g.state.running).toBe(false);
    expect(commands.execute('gallery minigun').ok).toBe(true);
    expect(lent).toEqual(['borrow minigun']);
    expect(g.state.program).toBe(GalleryProgramId.KORTHALLET);
    expect(g.state.timeLeftS).toBe(KORTHALLET.roundS);
    expect(toasts).toEqual([]); // no practice line before the count: the count's first word comes with the next step
  });

  it('knocks down a board the round doesn’t count, but scores nothing on it', () => {
    const { g, commands, runTo } = gallery();
    commands.run('gallery algstudsare');
    runTo(COUNT_S + 0.1);
    expect(g.hit(0, BOARD_AT.x, BOARD_AT.y + ringsOf(0).yM, BOARD_AT.z, rowOf(WeaponId.ALGSTUDSARE))).toBe(true);
    expect(g.state.score).toBe(0);
    expect(g.hit(5, BOARD_AT.x, BOARD_AT.y + ringsOf(5).yM, BOARD_AT.z, rowOf(WeaponId.ALGSTUDSARE))).toBe(true);
    expect(g.state.score).toBeGreaterThan(0);
  });

  it('marks a lit board with the round’s own multiplier', () => {
    gallery().commands.run('gallery minigun');
    // each mark's label, written as the round starts: Korthållet's lit boards count three times
    expect(made.filter(el => el.textContent === '×3')).toHaveLength(BOARD_COUNT);
  });

  it('says which boards count just after Eld!, once, in a round where only some do', () => {
    const far = gallery();
    far.commands.run('gallery algstudsare');
    far.runTo(COUNT_S + 0.5);
    expect(far.toasts).not.toContain(LANGHALLET.rulesLine);
    far.runTo(COUNT_S + 5);
    expect(far.toasts.filter(t => t === LANGHALLET.rulesLine)).toHaveLength(1);
    const all = gallery();
    all.commands.run('gallery');
    all.runTo(COUNT_S + 5);
    expect(all.toasts.at(-1)).toBe(COUNT_WORDS.at(-1)); // Pistolserien's boards all count: nothing to say
  });

  it('shows the best of the gun in your hands', () => {
    const bests: Record<string, number> = { 'range.program-1-v3': 250, 'range.algstudsare-v1': 90 },
      { g, commands } = gallery({ best: id => bests[id] ?? null });
    expect(g.state.best).toBe(250);
    commands.run('practice algstudsare');
    expect(g.state.best).toBe(90);
    commands.run('practice minigun');
    expect(g.state.best).toBeNull();
  });
});
