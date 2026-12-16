// The console's way into the frame's sections (#359): `perf top` lists where the last second's frames spent their time.
// Pure: no DOM, no three.js. docs/console.md, step 6.
import { command, group } from '#game/command-args';
import type { Commands } from '#game/commands';
import { PERF_WINDOW_MS, type Perf } from './perf';

/** Adds `perf`, with `top` under it, over the sections `perf` measures. */
export function registerPerfCommands(
  commands: Pick<Commands, 'register'>,
  perf: Pick<Perf, 'on' | 'sections' | 'stepsPerFrame'>,
): void {
  const top = command({
    help: 'list where the frame’s time goes, costliest first',
    details: `Each section’s average and longest time in a frame over the last ${PERF_WINDOW_MS / 1000} s, in ms. The rules (player to physics) run once a fixed step, so their time a frame depends on the steps a frame, listed last: compare two readings at the same frame rate. Render is three’s own work on the CPU, not the GPU’s: a frame much longer than its sections is waiting on the GPU or the browser.`,
    examples: ['perf top'],
    args: [],
    run: () => {
      if (!perf.on) return 'Frames are measured in dev mode only.';
      const lines = perf.sections;
      if (!lines.length) return 'Still measuring: try again in a second.';
      const total = lines.reduce((sum, l) => sum + l.ms, 0),
        width = Math.max(...lines.map(l => l.section.length));
      return [
        `${'section'.padEnd(width)}  average  peak (ms)`,
        ...lines.map(
          l => `${l.section.padEnd(width)}  ${l.ms.toFixed(2).padStart(7)}  ${l.peakMs.toFixed(1).padStart(4)}`,
        ),
        `${'total'.padEnd(width)}  ${total.toFixed(2).padStart(7)}`,
        `${perf.stepsPerFrame.toFixed(2)} fixed steps a frame`,
      ].join('\n');
    },
  });
  commands.register(
    'perf',
    group({ help: 'where the frame’s time goes', examples: ['perf top'], subcommands: { top } }),
  );
}
