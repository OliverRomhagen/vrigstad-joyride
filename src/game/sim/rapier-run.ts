// Runs Rapier's world (src/game/rapier-lab.ts) on the game's loop: what moves in each fixed step, and what once a frame.
import type { CarBody } from './car-body';
import { PerfSection } from './perf';
import { PHYSICS } from './physics-tunables';
import { type PersonBody, type PhysicsWorld, speedAfterPushBack } from './physics-world';
import { MOVING_TARGETS, type MoverPose, moverPose } from './shooting-range';

/** What runRapierWorld reads from the game, each step, and how it joins the game's loop. */
export interface RapierRunDeps {
  /** `v`, each car's speed (m/s), is slowed by what it knocks over */
  cars: readonly (CarBody & { v: number })[];
  /** the pedestrians: the ones near the player join the world, for shots to hit */
  people: readonly PersonBody[];
  player: { x: number; z: number };
  /** whether you ride something (game.ride), with no body of your own on foot */
  riding(): boolean;
  /** the car the player drives, while in one */
  playerCar(): CarBody | null;
  /** the people cars stop at (Plåt-Pelle, #2041, and Galne Gunnar): where each stands, or null while they're out of the
   * way, and how wide their body is, as a circle (m) */
  solidPeople: readonly { at(): { x: number; z: number } | null; r: number }[];
  /** the ground the furniture is drawn on: curbs, road lifts and floors included */
  groundAt(x: number, z: number): number;
  /** runs a function at the end of every fixed step, after the cars and the player have moved, with its length (s); its time is booked to `section` (#359) */
  addStepUpdate(update: (dt: number) => void, section: PerfSection): void;
  /** runs a function once every frame, after the steps, with how far the frame is into the next step (0 to 1); its time is booked to `section` */
  addFrameUpdate(update: (alpha: number) => void, section: PerfSection): void;
}

/**
 * Hooks Rapier's world into the game's loop: in each fixed step, the cars, the people and the moving targets are moved
 * to where that step's rules put them, then the world steps; once a frame, the raised ground is built and the knocked
 * props drawn. The moves must go in the step: given a whole frame's move at once, Rapier puts all of it in one step,
 * and a car at 15 fps throws a mailbox 50 m instead of 15 m (docs/rapier-trial.md). `failed` turns true, and the world
 * stops, at its first error; `frameMs` is the last frame's physics time (ms).
 */
export function runRapierWorld(
  g: RapierRunDeps,
  world: Pick<
    PhysicsWorld,
    'follow' | 'followPeople' | 'followSolidPerson' | 'moveStanding' | 'step' | 'takePushBack' | 'buildRaisedGround'
  >,
  movers: readonly number[],
  /** draws the knocked props, as far as the frame is into the next step (0 to 1) */
  draw: (alpha: number) => void,
  now: () => number,
  /** tells of the error that stopped the world */
  warnFailed: (err: unknown) => void,
): { readonly failed: boolean; readonly frameMs: number } {
  const moverAt: MoverPose = { x: 0, z: 0, rotationY: 0 };
  const run = { failed: false, frameMs: 0 };
  let rangeS = 0, // the game's time since the range was built, which the movers run by (s)
    stepsMs = 0; // the time this frame's steps have taken so far (ms)
  // An experiment that fails only warns (AGENTS.md, Lab experiments), also once it runs: an error thrown here would end
  // every frame before the camera, the HUD and the drawing, so the first one stops the physics, and the game plays on
  const fail = (err: unknown) => {
    run.failed = true;
    run.frameMs = 0; // stopped, it takes no time, as `awake` then reads 0
    warnFailed(err);
  };
  // one Rapier step in each of the game's steps, on the game's clock (src/game/sim/fixed-step.ts)
  g.addStepUpdate(dt => {
    if (run.failed) return;
    const t0 = now();
    try {
      const viewer = g.playerCar() ?? g.player;
      world.follow(g.cars, g.riding() ? null : g.player, viewer, g.playerCar());
      world.followPeople(g.people, viewer);
      for (let k = 0; k < g.solidPeople.length; k++) {
        const who = g.solidPeople[k];
        world.followSolidPerson(k, who.at(), who.r);
      }
      rangeS += dt;
      for (let k = 0; k < movers.length; k++) {
        const at = moverPose(MOVING_TARGETS[k], rangeS, moverAt);
        world.moveStanding(movers[k], at.x, g.groundAt(at.x, at.z), at.z, at.rotationY);
      }
      world.step(now);
      // Rapier moves the cars as the game says and can't push them back, so a car feels what it hit only here, in the
      // same step: a heavy prop takes a good part of its speed, a mailbox next to none
      for (const car of g.cars) car.v = speedAfterPushBack(car.v, world.takePushBack(car), PHYSICS.CAR_MASS_KG);
    } catch (err) {
      fail(err);
    }
    stepsMs += now() - t0;
  }, PerfSection.PHYSICS);
  g.addFrameUpdate(alpha => {
    if (run.failed) return;
    const t0 = now();
    try {
      world.buildRaisedGround();
      run.frameMs = stepsMs + now() - t0;
      stepsMs = 0;
      draw(alpha);
    } catch (err) {
      fail(err);
    }
  }, PerfSection.PHYSICS);
  return run;
}
