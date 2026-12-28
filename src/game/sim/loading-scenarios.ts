// Loading as it goes on a slow connection or a weak device, on any machine (#542): `?dev&loading=slow,no-physics`
// slows or fails parts of the real load, so the start screen and the HUD sign can be seen and tested in each case.
// Dev mode only. The page does the waiting (src/game/ui/loading.svelte.ts, simulated); this says how long and what fails.
import { LoadPartId } from './loading-lines';

/** The URL parameter, `?dev&loading=<scenario>,<scenario>`. */
export const LOADING_PARAM = 'loading';

/** The scenarios, combined with commas. */
export const LoadingScenario = {
  /** every setup step takes SLOW_STEP_MS longer: each line and a few jokes show */
  SLOW: 'slow',
  /** the graphics take SLOW_GRAPHICS_MS to start, as a first visit on a phone can */
  SLOW_GRAPHICS: 'slow-graphics',
  /** each car model arrives SLOW_MODELS_MS late: the HUD sign shows after Start */
  SLOW_MODELS: 'slow-models',
  /** Rapier fails to load: the game plays on its own collisions, and says so */
  NO_PHYSICS: 'no-physics',
  /** every car model fails, and the churches' models: the cars stay simple shapes, the churches plain, and the sign says so */
  NO_MODELS: 'no-models',
  /** the setup's last step throws: the fail message says what broke, in place of Start (#2196) */
  BROKEN: 'broken',
} as const;
export type LoadingScenario = (typeof LoadingScenario)[keyof typeof LoadingScenario];

const SLOW_STEP_MS = 700;
const SLOW_GRAPHICS_MS = 6000; // under the real start's 8 s time limit (render/webgpu-renderer.ts), which stays real
const SLOW_MODELS_MS = 6000;
/** how long a part that is made to fail takes to fail (ms), so its line shows first */
const FAIL_AFTER_MS = 1500;

/** One part's simulated load: wait this long, then fail or go on. */
export interface SimulatedLoad {
  delayMs: number;
  fails: boolean;
}

/** What the scenarios do to the load. */
export interface LoadingSimulation {
  scenarios: readonly LoadingScenario[];
  /** extra time before a setup step runs (ms), by step */
  stepDelayMs(id: LoadPartId): number;
  /** whether a setup step throws once it has waited */
  stepFails(id: LoadPartId): boolean;
  physics: SimulatedLoad;
  models: SimulatedLoad;
}

const isScenario = (s: string): s is LoadingScenario => (Object.values(LoadingScenario) as string[]).includes(s);

/** Reads `?loading=`: what it simulates, and the words it didn't know. Null or '' simulates nothing. */
export function parseLoadingScenarios(value: string | null): { simulation: LoadingSimulation; unknown: string[] } {
  const words = (value ?? '')
    .split(',')
    .map(w => w.trim())
    .filter(Boolean);
  const scenarios = words.filter(isScenario),
    on = (s: LoadingScenario) => scenarios.includes(s);
  // made to fail by scenario `s`, else only as slow as slowMs
  const failOr = (s: LoadingScenario, slowMs: number): SimulatedLoad =>
    on(s) ? { delayMs: FAIL_AFTER_MS, fails: true } : { delayMs: slowMs, fails: false };
  return {
    simulation: {
      scenarios,
      stepDelayMs: id =>
        (on(LoadingScenario.SLOW) ? SLOW_STEP_MS : 0) +
        (id === LoadPartId.RENDERER && on(LoadingScenario.SLOW_GRAPHICS) ? SLOW_GRAPHICS_MS : 0),
      stepFails: id => id === LoadPartId.FINISHING && on(LoadingScenario.BROKEN),
      physics: failOr(LoadingScenario.NO_PHYSICS, 0),
      models: failOr(LoadingScenario.NO_MODELS, on(LoadingScenario.SLOW_MODELS) ? SLOW_MODELS_MS : 0),
    },
    unknown: words.filter(w => !isScenario(w)),
  };
}
