import { describe, expect, it } from 'vitest';
import { PHYSICS } from '#game/sim/physics-tunables';
import { runRapierWorld } from '#game/sim/rapier-run';

// What keeps a knocked mailbox flying as far at 15 fps as at 60 (docs/rapier-trial.md): the cars move into Rapier's
// world in every fixed step, just before it steps, never once a frame. The loop's own test pins one step update per step.

/** Wires a world that writes down what it is asked to do, and hands back the loop's two hooks. */
function wire(cars: { x: number; z: number; h: number; T: { lengthM: number; widthM: number }; v: number }[] = []) {
  const calls: string[] = [];
  let stepUpdate = (_dt: number) => {},
    frameUpdate = (_alpha: number) => {};
  const world = {
    follow: () => calls.push('follow'),
    followPeople: () => calls.push('followPeople'),
    followSolidPerson: () => calls.push('followSolidPerson'),
    moveStanding: () => calls.push('moveStanding'),
    step: () => calls.push('step'),
    takePushBack: () => {
      calls.push('takePushBack');
      return 3000; // N·s, what each car's props pushed back with in the step
    },
    buildRaisedGround: () => calls.push('buildRaisedGround'),
  };
  let clockMs = 0;
  const run = runRapierWorld(
    {
      cars,
      people: [],
      player: { x: 0, z: 0 },
      riding: () => false,
      playerCar: () => null,
      solidPeople: [
        { at: () => null, r: 0.35 },
        { at: () => null, r: 0.35 },
      ],
      groundAt: () => 0,
      addStepUpdate: update => {
        stepUpdate = update;
      },
      addFrameUpdate: update => {
        frameUpdate = update;
      },
    },
    world,
    [7], // one moving target
    () => calls.push('draw'),
    () => (clockMs += 1), // every reading of the clock is a millisecond later
    () => calls.push('failed'),
  );
  return { calls, run, stepUpdate, frameUpdate };
}

describe('runRapierWorld', () => {
  it('moves the cars, the people, Plåt-Pelle, Galne Gunnar and the targets into the world in each step, before it steps', () => {
    const { calls, stepUpdate } = wire();
    stepUpdate(1 / 60);
    expect(calls).toEqual(['follow', 'followPeople', 'followSolidPerson', 'followSolidPerson', 'moveStanding', 'step']);
  });

  it('slows each car by what it hit, after the step that hit it (#691)', () => {
    const car = { x: 0, z: 0, h: 0, T: { lengthM: 4.8, widthM: 1.8 }, v: 25 },
      { calls, stepUpdate } = wire([car]);
    stepUpdate(1 / 60);
    expect(calls.indexOf('takePushBack')).toBeGreaterThan(calls.indexOf('step'));
    expect(car.v).toBeCloseTo(25 - 3000 / PHYSICS.CAR_MASS_KG);
  });

  it('only builds the ground and draws once a frame', () => {
    const { calls, frameUpdate } = wire();
    frameUpdate(0.5);
    expect(calls).toEqual(['buildRaisedGround', 'draw']);
  });

  it("measures all of a frame's steps, not only the last", () => {
    const { run, stepUpdate, frameUpdate } = wire();
    for (let i = 0; i < 4; i++) stepUpdate(1 / 60); // a slow frame: 4 steps
    frameUpdate(0);
    const fourSteps = run.frameMs;
    stepUpdate(1 / 60);
    frameUpdate(0);
    expect(fourSteps).toBeGreaterThan(run.frameMs * 2);
  });
});
