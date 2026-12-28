import { describe, expect, it } from 'vitest';
import { Loader, LoadNeed, LoadStatus } from '#game/sim/loader';
import { LOADING_JOKES, LoadPartId, SETUP_STEPS, shuffledJokes } from '#game/sim/loading-lines';
import { LoadingScenario, parseLoadingScenarios } from '#game/sim/loading-scenarios';
import { makeRnd } from '#world/random';

const START = { line: 'Laying the roads…', need: LoadNeed.START };
const OPTIONAL = { line: 'Loading car models…', need: LoadNeed.OPTIONAL };

describe('Loader', () => {
  it('is ready to start with nothing registered', () => {
    const loader = new Loader();
    expect(loader.isStartReady).toBe(true);
    expect(loader.startProgress).toBe(1);
    expect(loader.current).toBeNull();
  });

  it('holds Start until every part it waits for has settled, failed ones included', () => {
    const loader = new Loader();
    const roads = loader.add('roads', START),
      graphics = loader.add('graphics', { ...START, line: 'Starting the graphics…' });
    loader.add('models', OPTIONAL).start();
    roads.start();
    graphics.start();
    roads.done();
    expect(loader.isStartReady).toBe(false);
    graphics.fail('Drawing with WebGL');
    expect(loader.isStartReady).toBe(true); // the optional part still loads, and Start doesn't wait for it
    expect(loader.parts[1]).toMatchObject({ status: LoadStatus.FAILED, failure: 'Drawing with WebGL', progress: 1 });
  });

  it('weighs the bar by each part Start waits for, and leaves optional parts out', () => {
    const loader = new Loader();
    const small = loader.add('small', { ...START, weight: 1 }),
      big = loader.add('big', { ...START, weight: 3 });
    loader.add('models', OPTIONAL).start();
    expect(loader.startProgress).toBe(0);
    small.start();
    small.done();
    expect(loader.startProgress).toBeCloseTo(0.25);
    big.start();
    big.progress(0.5);
    expect(loader.startProgress).toBeCloseTo(0.25 + 0.75 * 0.5);
    big.progress(7); // clamped
    expect(loader.startProgress).toBeCloseTo(1);
  });

  it('names a part Start waits for before an optional one, the latest of each', () => {
    const loader = new Loader();
    loader.add('models', OPTIONAL).start();
    const a = loader.add('a', { ...START, line: 'A…' }),
      b = loader.add('b', { ...START, line: 'B…' });
    a.start();
    b.start();
    expect(loader.current?.line).toBe('B…');
    b.done();
    expect(loader.current?.line).toBe('A…');
    a.done();
    expect(loader.current?.line).toBe('Loading car models…');
  });

  it('refuses an id registered twice', () => {
    const loader = new Loader();
    loader.add('roads', START);
    expect(() => loader.add('roads', START)).toThrow(/registered already/);
  });

  it('follows a promise with track, and hands the promise back unchanged', async () => {
    const loader = new Loader();
    const good = Promise.resolve(5),
      bad = Promise.reject(new Error('no wasm'));
    expect(await loader.track('good', OPTIONAL, good, 'never')).toBe(5);
    await expect(loader.track('bad', OPTIONAL, bad, 'Playing with simpler collisions')).rejects.toThrow('no wasm');
    await Promise.resolve(); // the loader's own handlers run after the caller's
    expect(loader.parts.map(p => [p.status, p.failure])).toEqual([
      [LoadStatus.DONE, null],
      [LoadStatus.FAILED, 'Playing with simpler collisions'],
    ]);
  });

  it('runs steps in order, each done when the next begins, and counts them all from the start', () => {
    const loader = new Loader();
    const steps = loader.steps([
      { id: 'one', ...START },
      { id: 'two', ...START },
    ]);
    expect(loader.parts.map(p => p.status)).toEqual([LoadStatus.WAITING, LoadStatus.WAITING]);
    steps.begin('one');
    steps.begin('two');
    expect(loader.parts.map(p => p.status)).toEqual([LoadStatus.DONE, LoadStatus.LOADING]);
    expect(loader.startProgress).toBeCloseTo(0.5);
    steps.finish();
    expect(loader.isStartReady).toBe(true);
    expect(() => steps.begin('three')).toThrow(/no step/);
  });

  it('counts items asked for one by one, and loads again when one more is asked for', () => {
    const loader = new Loader();
    const models = loader.counter('models', OPTIONAL, 'Some cars are drawn as simple shapes');
    expect(loader.parts[0]!.status).toBe(LoadStatus.WAITING); // nothing asked for yet
    models.ask();
    models.ask();
    expect(loader.parts[0]).toMatchObject({ status: LoadStatus.LOADING, progress: 0, count: { settled: 0, asked: 2 } });
    models.settle();
    expect(loader.parts[0]!.progress).toBeCloseTo(0.5);
    models.settle(true);
    expect(loader.parts[0]).toMatchObject({ status: LoadStatus.DONE, failure: 'Some cars are drawn as simple shapes' });
    models.settle(); // more settled than asked is ignored
    expect(loader.parts[0]!.count).toEqual({ settled: 2, asked: 2 });
    models.ask();
    expect(loader.parts[0]!.status).toBe(LoadStatus.LOADING);
  });

  it('times each part from its start to when it settles', () => {
    let t = 100;
    const loader = new Loader(() => t);
    const part = loader.add('roads', START);
    part.start();
    t = 160;
    part.done();
    expect(loader.parts[0]!.ms).toBe(60);
  });

  it('tells its listeners of every change, until they stop', () => {
    const loader = new Loader();
    let calls = 0;
    const stop = loader.subscribe(() => calls++);
    const part = loader.add('roads', START); // 1
    part.start(); // 2
    part.progress(0.5); // 3
    stop();
    part.done();
    expect(calls).toBe(3);
  });
});

describe('loading lines', () => {
  it('registers every setup step for Start, once each', () => {
    expect(new Set(SETUP_STEPS.map(s => s.id)).size).toBe(SETUP_STEPS.length);
    expect(SETUP_STEPS.every(s => s.need === LoadNeed.START)).toBe(true);
  });

  it('keeps every joke short enough for a phone', () => {
    for (const joke of LOADING_JOKES) expect(joke.length, joke).toBeLessThanOrEqual(40);
  });

  it('shuffles the jokes into one round of the pool, none twice', () => {
    const order = shuffledJokes(makeRnd(7));
    expect([...order].sort()).toEqual([...LOADING_JOKES].sort());
    expect(order).not.toEqual(LOADING_JOKES);
  });
});

describe('loading scenarios', () => {
  it('simulates nothing without ?loading=', () => {
    const { simulation, unknown } = parseLoadingScenarios(null);
    expect(simulation.scenarios).toEqual([]);
    expect(simulation.stepDelayMs(LoadPartId.ROADS)).toBe(0);
    expect(simulation.physics).toEqual({ delayMs: 0, fails: false });
    expect(simulation.models).toEqual({ delayMs: 0, fails: false });
    expect(unknown).toEqual([]);
  });

  it('combines scenarios with commas, and names the words it does not know', () => {
    const { simulation, unknown } = parseLoadingScenarios(
      `${LoadingScenario.SLOW}, ${LoadingScenario.SLOW_GRAPHICS},${LoadingScenario.NO_PHYSICS},fast`,
    );
    expect(simulation.stepDelayMs(LoadPartId.ROADS)).toBeGreaterThan(0);
    expect(simulation.stepDelayMs(LoadPartId.RENDERER)).toBeGreaterThan(simulation.stepDelayMs(LoadPartId.ROADS));
    expect(simulation.physics.fails).toBe(true);
    expect(simulation.models.fails).toBe(false);
    expect(unknown).toEqual(['fast']);
  });

  it('slows the car models, or fails them', () => {
    expect(parseLoadingScenarios(LoadingScenario.SLOW_MODELS).simulation.models).toMatchObject({ fails: false });
    expect(parseLoadingScenarios(LoadingScenario.SLOW_MODELS).simulation.models.delayMs).toBeGreaterThan(0);
    expect(parseLoadingScenarios(LoadingScenario.NO_MODELS).simulation.models.fails).toBe(true);
  });

  it('breaks the setup in its last step, and only with broken (#2196)', () => {
    const broken = parseLoadingScenarios(LoadingScenario.BROKEN).simulation;
    expect(broken.stepFails(LoadPartId.FINISHING)).toBe(true);
    expect(broken.stepFails(LoadPartId.ROADS)).toBe(false);
    expect(
      parseLoadingScenarios(`${LoadingScenario.SLOW},${LoadingScenario.NO_PHYSICS}`).simulation.stepFails(
        LoadPartId.FINISHING,
      ),
    ).toBe(false);
    expect(parseLoadingScenarios(null).simulation.stepFails(LoadPartId.FINISHING)).toBe(false);
  });
});
