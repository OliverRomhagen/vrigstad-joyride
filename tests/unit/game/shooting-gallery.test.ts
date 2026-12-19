import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { type GalleryMusic, ShootingGallery } from '#game/shooting-gallery';
import { STEP_S } from '#game/sim/fixed-step';
import {
  COUNT_WORDS,
  GALLERY_SPOT,
  gallerySequence,
  HURRY_S,
  PROGRAM_1_SEED,
  ROUND_S,
} from '#game/sim/shooting-gallery';
import { newGameState } from '#game/state';
import { makeRnd } from '#world/random';

const COUNT_S = COUNT_WORDS.length - 1; // a word a second, from Tre to Eld!

// Node has no DOM: the plate and the stage get a stub that carries only what the gallery touches.
class FakeElement {
  hidden = true;
  className = '';
  textContent = '';
  readonly style: Record<string, string> = {};
  readonly classList = { toggle() {} };
  readonly ownerDocument = { createElement: () => new FakeElement() };
  readonly clientWidth = 640;
  readonly clientHeight = 360;
  setAttribute() {}
  append() {}
  replaceChildren() {}
  remove() {}
}

// A gallery at the firing line, its range built, with a music dep that writes down what it's asked, in order.
function gallery(o: { isRecord?: boolean } = {}) {
  const heard: string[] = [];
  const music: GalleryMusic = {
    play: () => void heard.push('play'),
    stop: () => void heard.push('stop'),
    hurry: () => void heard.push('hurry'),
    sting: name => void heard.push('sting ' + name),
  };
  const game = newGameState(),
    player = { x: GALLERY_SPOT.x, z: GALLERY_SPOT.z };
  const g = new ShootingGallery({
    $: () => new FakeElement() as unknown as HTMLElement,
    game,
    player,
    stars: 0,
    toast() {},
    range: () => ({ boardOf: prop => prop, lightBoard() {}, wipeBoards() {} }),
    weapons: { lend() {}, giveBack() {} },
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
  return { g, commands, heard, game, player, runTo };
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

  it('stings a record when the round set one', () => {
    const { g, commands, heard, runTo } = gallery({ isRecord: true });
    commands.run('gallery');
    const first = gallerySequence(PROGRAM_1_SEED).reduce((a, b) => (b.fromS < a.fromS ? b : a));
    runTo(COUNT_S + first.fromS + 0.1);
    expect(g.hit(first.board, 0, 0, 10)).toBe(true); // behind the camera, so no "+N" is drawn
    runTo(COUNT_S + ROUND_S + 0.1);
    expect(heard.slice(-2)).toEqual(['stop', 'sting record']);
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
});
