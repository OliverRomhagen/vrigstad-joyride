// Measures the game's sounds before anyone listens (docs/plans/audio.md, "Making a sound"): renders each in a headless
// browser's OfflineAudioContext, as the game builds it, and prints how loud it plays in the game and how its energy
// splits across five bands, so a new sound can be set against what plays at the same moment.
//
//   pnpm run sound:measure turbo-kick-orange engine-volvo:revs=0.75,throttle=1,speed=0.6 tyres:skid=1,hard=1
//
// Each argument is a sound's id (src/game/sim/sounds/library.ts), with its game inputs after a colon. A one-shot plays
// to its end; a loop for 1.2 s, measured from 0.2 s, once its inputs have settled. An ambience bed plays for 60 s, a
// full turn of its slowest swell (the wind's 48 s wander, the second bird's 45 s mood), so its gaps are measured with
// its events. `--seconds 60` renders every loop in the run for that long instead. Levels are dBFS after the patch's
// own mix (its gainDb), before its bus, the distance and the master: what to compare between sounds of one moment.
// Needs Playwright's Chromium (pnpm exec playwright install chromium).
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer, runnerImport } from 'vite';

// through Vite, as Node before 22.18 can't import a .ts file
const {
  module: { LOOP_SETTLE_S, parseArgs },
} = await runnerImport(fileURLToPath(new URL('./measure-sounds-args.ts', import.meta.url)));

const BANDS_HZ = [0, 150, 500, 2000, 6000];
const LOOP_S = 1.2;
const BED_S = 60;

const parse = arg => {
  const [id, inputs = ''] = arg.split(':');
  const shares = Object.fromEntries(
    inputs
      .split(',')
      .filter(Boolean)
      .map(pair => {
        const [key, value] = pair.split('=');
        return [key, Number(value)];
      }),
  );
  return { id, shares, label: arg };
};

const USAGE =
  'Usage: pnpm run sound:measure [--seconds N] <id>[:input=share,…] …  (ids in src/game/sim/sounds/library.ts)';
let args;
try {
  args = parseArgs(process.argv.slice(2));
} catch (error) {
  console.log(`${error.message}\n${USAGE}`);
  process.exit(1);
}
const { seconds } = args;
const asked = args.sounds.map(parse);
if (asked.length === 0) {
  console.log(USAGE);
  process.exit(1);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const rows = await page.evaluate(
    async ({ asked, seconds, BANDS_HZ, LOOP_S, BED_S, LOOP_SETTLE_S }) => {
      const { Voice } = await import('/src/game/audio/voice.ts');
      const { NoiseBank } = await import('/src/game/audio/noise.ts');
      const { SOUNDS } = await import('/src/game/sim/sounds/library.ts');
      const { rollTake, oneShotLengthS } = await import('/src/game/sim/sounds/play.ts');
      const { BUS } = await import('/src/game/sim/sounds/patch.ts');
      const RATE = 48000;
      const dB = power => Math.round(100 * Math.log10(power)) / 10;
      // an in-place radix-2 FFT: the whole render at once, so the bands are the sound's, not a frame's
      const fft = (re, im) => {
        const n = re.length;
        for (let i = 1, j = 0; i < n; i++) {
          let bit = n >> 1;
          for (; j & bit; bit >>= 1) j ^= bit;
          j ^= bit;
          if (i < j) {
            [re[i], re[j]] = [re[j], re[i]];
            [im[i], im[j]] = [im[j], im[i]];
          }
        }
        for (let len = 2; len <= n; len <<= 1) {
          const angle = (-2 * Math.PI) / len;
          for (let i = 0; i < n; i += len) {
            for (let k = 0; k < len / 2; k++) {
              const cr = Math.cos(angle * k);
              const ci = Math.sin(angle * k);
              const a = i + k;
              const b = a + len / 2;
              const vr = re[b] * cr - im[b] * ci;
              const vi = re[b] * ci + im[b] * cr;
              re[b] = re[a] - vr;
              im[b] = im[a] - vi;
              re[a] += vr;
              im[a] += vi;
            }
          }
        }
      };
      const rows = [];
      for (const { id, shares, label } of asked) {
        const patch = SOUNDS[id];
        if (!patch) {
          rows.push({ label, error: 'no such sound' });
          continue;
        }
        // the variation held at its middle, so two runs measure the same take
        const take = rollTake(patch, () => 0.5);
        const loopS = seconds ?? (patch.mix.bus === BUS.AMBIENCE ? BED_S : LOOP_S);
        const lengthS = patch.isLoop ? loopS : oneShotLengthS(take) + 0.1;
        const skipS = patch.isLoop ? LOOP_SETTLE_S : 0;
        const ctx = new OfflineAudioContext(1, Math.ceil(lengthS * RATE), RATE);
        let seed = 0.37;
        const rnd = () => (seed = ((seed * 9301 + 49297) % 233280) / 233280);
        new Voice(patch, take, ctx.destination, { ctx, noise: new NoiseBank(ctx), rnd }).start(0, shares);
        const samples = (await ctx.startRendering()).getChannelData(0).subarray(Math.floor(skipS * RATE));
        // the voice already plays at the patch's own mix level (its gainDb), as on its bus
        let peak = 0;
        for (const x of samples) peak = Math.max(peak, Math.abs(x));
        // the loudness while it sounds: 10 ms windows within 40 dB of its peak, so a short hit isn't averaged with silence
        const W = RATE / 100;
        let sum = 0;
        let count = 0;
        for (let i = 0; i + W <= samples.length; i += W) {
          let s = 0;
          for (let j = 0; j < W; j++) s += samples[i + j] ** 2;
          if (Math.sqrt(s / W) > peak * 0.01) {
            sum += s;
            count += W;
          }
        }
        const rms = sum / count;
        let n = 1;
        while (n < samples.length) n <<= 1;
        const re = new Float64Array(n);
        const im = new Float64Array(n);
        for (let i = 0; i < samples.length; i++) re[i] = samples[i];
        fft(re, im);
        const bands = BANDS_HZ.map(() => 0);
        let total = 0;
        let centre = 0;
        for (let k = 1; k < n / 2; k++) {
          const hz = (k * RATE) / n;
          const power = re[k] ** 2 + im[k] ** 2;
          total += power;
          centre += hz * power;
          let b = BANDS_HZ.length - 1;
          while (hz < BANDS_HZ[b]) b--;
          bands[b] += power;
        }
        rows.push({
          label,
          mixDb: patch.mix.gainDb,
          lengthS: Math.round(lengthS * 100) / 100,
          peak: dB(peak * peak),
          rms: dB(rms),
          // each band as it plays in the game: the loudness less the band's share of it
          bands: bands.map(b => dB((rms * b) / total)),
          centroidHz: Math.round(centre / total),
        });
      }
      return rows;
    },
    { asked, seconds, BANDS_HZ, LOOP_S, BED_S, LOOP_SETTLE_S },
  );
  const heads = BANDS_HZ.map((hz, i) => (i + 1 < BANDS_HZ.length ? `${hz}–${BANDS_HZ[i + 1]} Hz` : `>${hz} Hz`));
  console.log(['sound', 'mix dB', 's', 'peak', 'loudness', ...heads, 'centroid Hz'].join(' | '));
  for (const r of rows)
    console.log(
      r.error
        ? `${r.label} | ${r.error}`
        : [r.label, r.mixDb, r.lengthS, r.peak, r.rms, ...r.bands, r.centroidHz].join(' | '),
    );
} finally {
  await browser.close();
  await server.close();
}
