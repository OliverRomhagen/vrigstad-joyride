// Supply the original pinned exports, named like the public GLBs. Never recompress a derivative.
// Each export's static parts are merged per material first (tools/vehicle-parts.ts), then gltfpack compresses it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const source = process.argv[2];
if (!source) throw new Error('Usage: pnpm run compress:vehicles /path/to/original-exports');
const output = resolve('src/public/media/vehicles');
if (resolve(source) === output) throw new Error('Source must contain the original, uncompressed exports');
const require = createRequire(import.meta.url);
const cli = require.resolve('gltfpack/cli.js');
const { mergeStaticParts } = (await runnerImport(fileURLToPath(new URL('./vehicle-parts.ts', import.meta.url)))).module;
const scratch = mkdtempSync(join(tmpdir(), 'vehicles-'));
try {
  for (const file of readdirSync(output)
    // the cargo moped is converted from its own export instead, which this would undo: tools/vehicles/mcb_1189.py, and so is the bus: jlt_coach.py
    .filter(name => name.endsWith('.glb') && name !== 'mcb-1189.glb' && name !== 'jlt-coach.glb')
    .sort()) {
    const input = join(source, file);
    const { glb, report } = mergeStaticParts(readFileSync(input));
    const merged = join(scratch, file);
    writeFileSync(merged, glb);
    const destination = join(output, basename(file));
    // The redraws have dense curved glass and repeated wheels; bound the delivery cost without moving border vertices.
    // The bike is light already: quantized, not simplified.
    const quantize = ['-vp', '16', '-vn', '10', '-vpf'];
    const quality =
      file === 'xc70-civilian.glb' || file === 'xc70-police.glb'
        ? ['-si', '0.5', '-se', '0.0005', '-slb', ...quantize]
        : file === 'husqvarna-250cr.glb'
          ? quantize
          : ['-noq'];
    execFileSync(process.execPath, [cli, '-i', merged, '-o', destination, '-c', '-kn', '-km', ...quality], {
      stdio: 'inherit',
    });
    console.log(
      `${file}: ${report.before} -> ${report.after} parts on the body; ${statSync(input).size} -> ${statSync(destination).size} bytes`,
    );
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
