import { describe, expect, it } from 'vitest';
import { Commands } from '#game/commands';
import { PERF_WINDOW_MS, Perf, PerfSection, topLine } from '#game/sim/perf';
import { registerPerfCommands } from '#game/sim/perf-commands';

/** A Perf on a clock the test moves by hand (ms). */
function makePerf(on = true) {
  const clock = { t: 0 };
  return { perf: new Perf(() => clock.t, on), clock };
}

/** One frame of `steps` fixed steps: each [section, ms] in turn, booked by a lap after it. */
function frame(perf: Perf, clock: { t: number }, laps: readonly [PerfSection, number][], steps = 1) {
  let at = perf.startFrame();
  for (const [section, ms] of laps) {
    clock.t += ms;
    at = perf.lap(section, at);
  }
  perf.endFrame(steps);
}

describe('Perf', () => {
  it('publishes each section’s average and peak once a window has passed, costliest first', () => {
    const { perf, clock } = makePerf();
    frame(perf, clock, [
      [PerfSection.TRAFFIC, 2],
      [PerfSection.RENDER, 6],
    ]);
    expect(perf.sections).toEqual([]); // the window has only begun
    frame(perf, clock, [
      [PerfSection.TRAFFIC, 4],
      [PerfSection.RENDER, 6],
    ]);
    clock.t += PERF_WINDOW_MS; // the next frame ends the window
    frame(perf, clock, [
      [PerfSection.TRAFFIC, 0],
      [PerfSection.RENDER, 3],
    ]);
    const [first, second] = perf.sections;
    expect(first).toEqual({ section: PerfSection.RENDER, ms: 5, peakMs: 6 });
    expect(second).toEqual({ section: PerfSection.TRAFFIC, ms: 2, peakMs: 4 });
    expect(perf.sections).toHaveLength(Object.keys(PerfSection).length);
  });

  it('adds up a section lapped several times in a frame, as each fixed step laps', () => {
    const { perf, clock } = makePerf();
    frame(perf, clock, [
      [PerfSection.PEOPLE, 1],
      [PerfSection.PEOPLE, 1.5],
    ]);
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, []);
    expect(perf.sections[0]).toEqual({ section: PerfSection.PEOPLE, ms: 1.25, peakMs: 2.5 });
  });

  it('drops a frame that never ended, such as one drawn while paused', () => {
    const { perf, clock } = makePerf();
    let at = perf.startFrame();
    clock.t += 50;
    at = perf.lap(PerfSection.RENDER, at); // paused: no endFrame
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [[PerfSection.RENDER, 2]]);
    frame(perf, clock, [[PerfSection.RENDER, 2]]);
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [[PerfSection.RENDER, 2]]);
    expect(perf.sections[0]).toEqual({ section: PerfSection.RENDER, ms: 2, peakMs: 2 });
  });

  it('starts a new window after a frame that never ended, so a pause doesn’t mix the frames before it with those after', () => {
    const { perf, clock } = makePerf();
    frame(perf, clock, [[PerfSection.RENDER, 20]]); // before the pause
    perf.startFrame(); // drawn while paused
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [[PerfSection.RENDER, 2]]); // the window starts again here
    expect(perf.sections).toEqual([]);
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [[PerfSection.RENDER, 2]]);
    expect(perf.sections[0]).toEqual({ section: PerfSection.RENDER, ms: 2, peakMs: 2 });
  });

  it('publishes the fixed steps a frame ran, which the rules’ sections are per frame at', () => {
    const { perf, clock } = makePerf();
    frame(perf, clock, [], 0);
    frame(perf, clock, [], 1);
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [], 2);
    expect(perf.stepsPerFrame).toBe(1);
  });

  it('measures nothing and reads no clock when off', () => {
    let reads = 0;
    const perf = new Perf(() => ++reads, false);
    frame(perf, { t: 0 }, [[PerfSection.RENDER, 5]]);
    expect(reads).toBe(0);
    expect(perf.sections).toEqual([]);
  });

  it('shows the costliest sections as one line', () => {
    expect(
      topLine(
        [
          { section: PerfSection.RENDER, ms: 4.06, peakMs: 9 },
          { section: PerfSection.PEOPLE, ms: 1.2, peakMs: 2 },
          { section: PerfSection.CATS, ms: 0.1, peakMs: 0.2 },
        ],
        2,
      ),
    ).toBe('render 4.1 · people 1.2');
    expect(topLine([], 4)).toBe('');
  });
});

describe('perf top', () => {
  it('lists every section with its average and peak, and their total', () => {
    const { perf, clock } = makePerf();
    const c = new Commands();
    registerPerfCommands(c, perf);
    expect(c.run('perf top')).toBe('Still measuring: try again in a second.');
    frame(perf, clock, [
      [PerfSection.HUD, 1],
      [PerfSection.RENDER, 3],
    ]);
    clock.t += PERF_WINDOW_MS;
    frame(perf, clock, [
      [PerfSection.HUD, 1],
      [PerfSection.RENDER, 3],
    ]);
    const lines = c.run('perf top').split('\n');
    expect(lines[0]).toMatch(/^section\s+average\s+peak \(ms\)$/);
    expect(lines[1]).toMatch(/^render\s+3\.00\s+3\.0$/);
    expect(lines[2]).toMatch(/^hud\s+1\.00\s+1\.0$/);
    expect(lines.at(-2)).toMatch(/^total\s+4\.00$/);
    expect(lines.at(-1)).toBe('1.00 fixed steps a frame');
  });

  it('says frames are measured in dev mode only when off', () => {
    const c = new Commands();
    registerPerfCommands(c, makePerf(false).perf);
    expect(c.run('perf top')).toBe('Frames are measured in dev mode only.');
  });
});
