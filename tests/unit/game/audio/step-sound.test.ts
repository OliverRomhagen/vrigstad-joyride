import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { StepSound } from '#game/audio/step-sound';
import type { InputShares } from '#game/audio/voice';
import { hop, type PlayerState, standAt } from '#game/player';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, STEP_SOUND } from '#game/sim/sounds/library';
import { StepGround } from '#game/sim/sounds/steps';
import { Surface } from '#world/data';

const DT = 1 / 60;

// a stub player: it remembers each sound it was asked for, with its inputs and its place
function stubPlayer() {
  const played: { id: string; shares: InputShares; at?: WorldPoint }[] = [];
  return {
    played,
    play(id: string, shares: InputShares = {}, at?: Readonly<WorldPoint>): PlayingSound | null {
      played.push({ id, shares: { ...shares }, at: at && { ...at } });
      return null;
    },
  };
}

function stepsOf() {
  const player = stubPlayer();
  // deep: water you would swim in, there
  const ground = { surface: Surface.ASPHALT as Surface, wet: false, deep: false };
  // ground that rises to the east, so a height says where it was asked for
  const steps = new StepSound(
    player,
    x => x / 10,
    () => ground.surface,
    () => ground.wet,
    () => ground.deep,
  );
  return { player, ground, steps };
}

const you = (
  more: Partial<{
    x: number;
    z: number;
    y: number;
    floor: number;
    landedMs: number;
    speed: number;
    phase: number;
    swimming: boolean;
  }> = {},
) => ({
  x: 20,
  z: 5,
  y: 0,
  landedMs: 0,
  floor: 0,
  speed: 4.6,
  phase: 0,
  ...more,
});

// a walk across n half turns of the phase, a frame at a time
function walkOn(steps: StepSound, from: number, halfTurns: number, more: Parameters<typeof you>[0] = {}) {
  const FRAMES = 10;
  for (let i = 0; i <= halfTurns * FRAMES; i++)
    steps.update(you({ ...more, phase: from + (i / FRAMES) * Math.PI }), false);
}

describe('StepSound', () => {
  it('steps once each time a foot lands, at your feet, as hard as your pace', () => {
    const { player, steps } = stepsOf();
    walkOn(steps, 0, 4);
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_HARD, SOUND.STEP_HARD, SOUND.STEP_HARD, SOUND.STEP_HARD]);
    expect(player.played[0].at).toEqual({ x: 20, y: 2, z: 5 });
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBeCloseTo(4.6 / 8);
  });

  it('sounds of what you step on: gravel, grass, water, and a car’s roof', () => {
    const { player, ground, steps } = stepsOf();
    ground.surface = Surface.GRAVEL;
    walkOn(steps, 0, 1);
    ground.surface = Surface.GRASS;
    walkOn(steps, Math.PI, 1);
    ground.wet = true;
    walkOn(steps, 2 * Math.PI, 1);
    walkOn(steps, 3 * Math.PI, 1, { floor: 1.4, y: 1.4 });
    expect(player.played.map(p => p.id)).toEqual([
      SOUND.STEP_GRAVEL,
      SOUND.STEP_GRASS,
      SOUND.STEP_WATER,
      SOUND.STEP_METAL,
    ]);
    // on the roof, from the roof
    expect(player.played[3].at?.y).toBeCloseTo(2 + 1.4);
  });

  it('is silent standing still, in a car, in the air and under the pause menu', () => {
    const { player, steps } = stepsOf();
    walkOn(steps, 0, 2, { speed: 0 });
    walkOn(steps, 0, 2, { y: 0.5 });
    for (let i = 0; i <= 20; i++) steps.update(you({ phase: (i / 10) * Math.PI }), true);
    steps.update(null, false);
    expect(player.played).toEqual([]);
  });

  it('thumps as you land from a jump, harder the faster you fall, and not stepping off a kerb', () => {
    const { player, steps } = stepsOf();
    steps.update(you({ y: 0.3 }), false);
    steps.update(you({ y: 0, landedMs: -Math.sqrt(25 + 9.6) }), false);
    steps.update(you({ y: 0.05 }), false);
    steps.update(you({ y: 0, landedMs: -1.3 }), false);
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_LAND]);
    // falling at 5 m/s 0.3 m up, you hit the ground at √(5² + 2 × 16 × 0.3)
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBeCloseTo(Math.sqrt(25 + 9.6) / 6);
  });

  it('weighs a landing by the speed the jump landed you at, so a slow frame rate lands as hard', () => {
    const { player, steps } = stepsOf();
    // seen last 0.3 m up falling at 2.2 m/s, under the 2.5 heard; hop() records the ground hit at 3.8
    steps.update(you({ y: 0.3 }), false);
    steps.update(you({ y: 0, landedMs: -Math.sqrt(2.2 ** 2 + 9.6) }), false);
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_LAND]);
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBeCloseTo(Math.sqrt(2.2 ** 2 + 9.6) / 6);
  });

  it('keeps the feet quiet just after a landing, so no step lands on top of its thump', () => {
    const { player, steps } = stepsOf();
    steps.update(you({ y: 0.3, phase: 1.4 }), false);
    // landing, then a footfall a moment later at a quarter turn
    steps.update(you({ phase: 1.5, landedMs: -5.9 }), false);
    steps.update(you({ phase: 1.65 }), false);
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_LAND]);
    // the next one is heard
    walkOn(steps, 1.65, 1);
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_LAND, SOUND.STEP_HARD]);
  });

  it('steps again when you walk on after landing and stopping, though the walk cycle starts over from 0', () => {
    const { player, steps } = stepsOf();
    walkOn(steps, 0, 30); // a long walk: the cycle is far along
    const before = player.played.length;
    steps.update(you({ y: 0.3, phase: 30 * Math.PI + 0.1 }), false);
    let phase = 30 * Math.PI + 0.2;
    steps.update(you({ phase, landedMs: -5.9 }), false); // landing
    // standing still, the cycle eases back towards 0
    while (phase > 0.01) {
      phase *= 0.8;
      steps.update(you({ speed: 0, phase }), false);
    }
    walkOn(steps, phase, 2);
    expect(player.played.slice(before).map(p => p.id)).toEqual([SOUND.STEP_LAND, SOUND.STEP_HARD, SOUND.STEP_HARD]);
  });

  it('is silent pulling yourself up onto a car, falling as you grab it or walking on, and steps on its roof after', () => {
    const { player, steps } = stepsOf();
    steps.update(you({ y: 0.6, phase: 0 }), false);
    // the grab: the car's top is your floor now, above your feet, and the legs keep going
    for (let i = 1; i <= 20; i++) steps.update(you({ y: 0.6 + i * 0.02, floor: 1, phase: (i / 10) * Math.PI }), false);
    expect(player.played).toEqual([]);
    walkOn(steps, 2 * Math.PI, 1, { y: 1, floor: 1 });
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_METAL]);
  });

  it('wades as hard at full pace as it gets, as running is on land', () => {
    const { player, ground, steps } = stepsOf();
    ground.wet = true;
    walkOn(steps, 0, 1, { speed: 1.6 });
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBe(1);
  });

  it('hears the first step after a hop in place, however long you stood before it', () => {
    const { player, steps } = stepsOf();
    // stood a minute: the cycle has eased down to a number that no longer shrinks
    const still = Number.MIN_VALUE;
    steps.update(you({ speed: 0, phase: still }), false);
    steps.update(you({ speed: 0, phase: still, y: 0.3 }), false);
    steps.update(you({ speed: 0, phase: still, landedMs: -5.9 }), false); // the landing
    for (let i = 0; i < 5; i++) steps.update(you({ speed: 0, phase: still }), false);
    steps.update(you({ phase: 1.5 }), false);
    steps.update(you({ phase: 1.58 }), false); // the first footfall, at a quarter turn (1.571), inside the old quiet
    expect(player.played.map(p => p.id)).toEqual([SOUND.STEP_LAND, SOUND.STEP_HARD]);
  });

  it('weighs the step that crosses the shore by the pace the walk chose, wading or not', () => {
    const player = stubPlayer();
    // water east of x = 25
    const steps = new StepSound(
      player,
      () => 0,
      () => Surface.ASPHALT,
      x => x > 25,
      () => false,
    );
    // wading out at full wading pace: the footfall that lands on the shore is still a full wade
    steps.update(you({ x: 25.5, speed: 1.6, phase: 1.5 }), false);
    steps.update(you({ x: 24.9, speed: 1.6, phase: 1.65 }), false);
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBe(1);
  });

  it('hears no landing when you start over somewhere else while falling', () => {
    const { player, steps } = stepsOf();
    steps.update(you({ y: 2 }), false);
    steps.update(you({ x: -9, z: 30, landedMs: -9 }), false);
    expect(player.played).toEqual([]);
  });

  it('hears no landing when you start over where you are while in the air, after an earlier hop', () => {
    const { player, steps } = stepsOf();
    const p: PlayerState = { x: 20, z: 5, y: 0, vy: 0, floor: 0, landedMs: 0, h: 0, speed: 0, phase: 0 };
    hop(p, DT, true);
    for (steps.update(p, false); p.y > 0; steps.update(p, false)) hop(p, DT, false);
    expect(player.played.map(s => s.id)).toEqual([SOUND.STEP_LAND]);
    hop(p, DT, true); // and up again
    steps.update(p, false);
    standAt(p, p.x, p.z); // R: back to where you are, a few cm off at most
    steps.update(p, false);
    expect(player.played).toHaveLength(1);
  });

  it('swims with a soft slosh once a stroke, and no footsteps (#92)', () => {
    const { player, ground, steps } = stepsOf();
    ground.wet = true;
    walkOn(steps, 0, 8, { speed: 1.5, swimming: true }); // four strokes, of 2π each
    expect(player.played.map(p => p.id)).toEqual(Array(4).fill(STEP_SOUND[StepGround.WATER]));
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBeCloseTo(0.3);
  });

  it('splashes as you fall into water deep enough to swim, softer than a car does', () => {
    const { player, ground, steps } = stepsOf();
    ground.wet = ground.deep = true;
    steps.update(you({ y: 3 }), false);
    // swimming starts the step after you land, as the loop works it out on the bed as each step starts
    steps.update(you({ y: 0, landedMs: -6, swimming: false }), false);
    expect(player.played.map(p => p.id)).toEqual([SOUND.SPLASH]);
    expect(player.played[0].shares[GAME_INPUT.IMPACT]).toBeCloseTo(0.6);
  });

  it('lands in shallow water with a wading slosh, not a splash', () => {
    const { player, ground, steps } = stepsOf();
    ground.wet = true;
    steps.update(you({ y: 3 }), false);
    steps.update(you({ y: 0, landedMs: -6 }), false);
    expect(player.played.map(p => p.id)).toEqual([STEP_SOUND[StepGround.WATER]]);
  });

  it('lands on a car’s roof in deep water with its metal step, not a splash', () => {
    const { player, ground, steps } = stepsOf();
    ground.wet = ground.deep = true;
    steps.update(you({ y: 3, floor: 1.4 }), false);
    steps.update(you({ y: 1.4, floor: 1.4, landedMs: -6 }), false);
    expect(player.played.map(p => p.id)).toEqual([STEP_SOUND[StepGround.METAL]]);
  });
});
