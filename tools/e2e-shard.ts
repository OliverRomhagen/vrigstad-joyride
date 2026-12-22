// Writes one shard's smoke tests as a Playwright test list, dealt out by how long each takes, for CI's runners
// (.github/workflows/e2e.yml).
//
//   node tools/e2e-shard.ts 2/3 shard-tests.txt --grep-invert=multiplayer.spec
//   pnpm exec playwright test --test-list=shard-tests.txt
//
// Playwright's own --shard cuts the tests, in file order, into slices of equal count. The slow tests sit together (the grain and
// fleet files, the world-building tests at the top of smoke.spec.js), so they landed on one runner: 13.6 minutes against its 15,
// while another finished in 6. Dealing them round-robin evened the count but not the time: the long driving tests fell on one
// runner again, which took 14.8 minutes. So the tests are dealt longest first, each to the runner with the least time so far,
// by the median times in tests/e2e/timings.json. A test missing there (a new one, or a renamed one) counts as the median test.
// Refresh the file when the runners drift apart, from a few green runs on main:
//
//   for run in $(gh run list --workflow e2e.yml --branch main --status success --limit 5 --json databaseId -q '.[].databaseId'); do
//     gh run view "$run" --log; done | node tools/e2e-shard.ts timings > tests/e2e/timings.json
//
// Arguments after the file filter the tests, as they would for `playwright test`. Node runs this file as it is, stripping the
// types (Node 22.18 and later; CI has the current LTS). A file that fails to load fails the listing, and so the shard. With
// --test-list Playwright ignores a line that matches no test, and runs nothing without an error, so the list is read back
// through Playwright, and a count that differs fails the step. Unlike --shard, the deal splits a serial group
// (`describe.configure({ mode: 'serial' })`): keep one out with a filter, as CI does multiplayer.spec.js, the only serial file,
// which has a runner of its own.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TIMINGS_FILE = fileURLToPath(new URL('../tests/e2e/timings.json', import.meta.url));

/** Playwright's `--list --reporter=json`, only the parts read here: a suite is a file or a `describe`, a spec is a test. */
export interface ListedSuite {
  title: string;
  specs?: { title: string }[];
  suites?: ListedSuite[];
}

/**
 * Every test in a `--list --reporter=json` report, in Playwright's order, as test list lines: its file, its `describe`s and
 * its title, joined by ' › '. A file's suite is titled with its path from the test directory, which is what the list needs.
 */
export function testListLines(fileSuites: readonly ListedSuite[]): string[] {
  const lines: string[] = [];
  const walk = (suite: ListedSuite, path: string[]) => {
    for (const spec of suite.specs ?? []) lines.push([...path, spec.title].join(' › '));
    for (const inner of suite.suites ?? []) walk(inner, [...path, inner.title]);
  };
  for (const file of fileSuites) walk(file, [file.title]);
  return lines;
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * The tests of shard `shard` (from 1) of `total`, dealt longest first, each to the shard with the least time so far, by
 * `secondsByTest`. A test it lacks counts as its median. Ties go to the earlier test and the lower shard, so every runner
 * deals the same way.
 */
export function dealTests(
  tests: readonly string[],
  shard: number,
  total: number,
  secondsByTest: Readonly<Record<string, number>>,
): string[] {
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(shard) || shard < 1 || shard > total) {
    throw new Error(`No shard ${shard}/${total}: give it as <shard>/<total>, such as 2/3`);
  }
  const fallback = median(Object.values(secondsByTest));
  const seconds = tests.map(test => secondsByTest[test] ?? fallback);
  const order = tests.map((_test, i) => i).sort((a, b) => seconds[b] - seconds[a] || a - b);
  const load = new Array<number>(total).fill(0);
  const shardOf = new Array<number>(tests.length);
  for (const i of order) {
    const least = load.indexOf(Math.min(...load));
    shardOf[i] = least;
    load[least] += seconds[i];
  }
  return tests.filter((_test, i) => shardOf[i] === shard - 1);
}

// A test's line in the `list` reporter's output, as `gh run view --log` prints it: a mark, its number, its file from the
// repo's root with line and column, its describes and title, and its time, such as `(42.0s)`, `(1.2m)` or `(830ms)`.
const LIST_LINE = /✓\s+\d+\s+(?:\[[^\]]*\]\s+›\s+)?tests\/e2e\/([^:]+):\d+:\d+ › (.*) \((\d+(?:\.\d+)?)(ms|s|m)\)\s*$/;
// The colour codes the log keeps, ESC [ … m, built from the character code since a control character can't sit in a regex.
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const SECONDS_PER = { ms: 0.001, s: 1, m: 60 } as const;

/** The median seconds of each passed test in the `list` reporter's output, rounded, by its test list line. */
export function timingsFromLog(log: string): Record<string, number> {
  const runs: Record<string, number[]> = {};
  for (const line of log.split('\n')) {
    const match = LIST_LINE.exec(line.replace(ANSI, ''));
    if (!match) continue;
    const [, file, title, amount, unit] = match;
    const key = `${file} › ${title.replace(/ \(retry #\d+\)$/, '')}`;
    runs[key] = [...(runs[key] ?? []), Number(amount) * SECONDS_PER[unit as keyof typeof SECONDS_PER]];
  }
  return Object.fromEntries(
    Object.keys(runs)
      .sort()
      .map(key => [key, Math.round(median(runs[key]))]),
  );
}

function listTests(args: readonly string[]): string[] {
  const report = execFileSync('pnpm', ['exec', 'playwright', 'test', '--list', '--reporter=json', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return testListLines(JSON.parse(report).suites);
}

function writeShard(shardArg: string, file: string | undefined, filters: readonly string[]) {
  if (!file) throw new Error('Give the file to write the test list to, after the shard');
  const [shard, total] = shardArg.split('/').map(Number);
  const secondsByTest = JSON.parse(readFileSync(TIMINGS_FILE, 'utf8'));
  const lines = dealTests(listTests(filters), shard, total, secondsByTest);
  if (lines.length === 0) throw new Error(`Shard ${shardArg} has no tests`);
  writeFileSync(file, `${lines.join('\n')}\n`);
  const matched = listTests([`--test-list=${file}`]).length;
  if (matched !== lines.length) {
    throw new Error(`Shard ${shardArg} lists ${lines.length} tests, but Playwright finds ${matched} of them`);
  }
  const fallback = median(Object.values(secondsByTest)); // a test without a time counts as dealTests counts it
  const minutes = lines.reduce((sum, line) => sum + (secondsByTest[line] ?? fallback), 0) / 60;
  process.stdout.write(
    `${lines.join('\n')}\n${lines.length} tests, about ${minutes.toFixed(1)} min summed, which the runner's workers share\n`,
  );
}

function main(args: readonly string[]) {
  const [first = '', second, ...rest] = args;
  if (first === 'timings') {
    process.stdout.write(`${JSON.stringify(timingsFromLog(readFileSync(0, 'utf8')), null, 2)}\n`);
  } else {
    writeShard(first, second, rest);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
