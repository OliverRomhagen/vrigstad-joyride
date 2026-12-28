// The command line of tools/measure-sounds.mjs: the sounds to measure, and `--seconds N`, how long to render every loop
// in the run.

/** a loop is measured from this far in (s), once its inputs have settled, so a length must run past it */
// fallow-ignore-next-line unused-export -- measure-sounds.mjs reads it through runnerImport
export const LOOP_SETTLE_S = 0.2;

export const parseArgs = (argv: string[]): { seconds: number | undefined; sounds: string[] } => {
  const sounds = [...argv];
  const at = sounds.indexOf('--seconds');
  if (at < 0) return { seconds: undefined, sounds };
  const [, value] = sounds.splice(at, 2);
  const seconds = Number(value);
  if (value === undefined || !Number.isFinite(seconds) || seconds <= LOOP_SETTLE_S)
    throw new Error(`--seconds wants a number of seconds over ${LOOP_SETTLE_S}, not ${value ?? 'nothing'}`);
  return { seconds, sounds };
};
