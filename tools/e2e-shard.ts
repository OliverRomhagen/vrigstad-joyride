// Prints one shard's smoke tests as a Playwright test list, dealt out round-robin, for CI's runners (.github/workflows/e2e.yml).
//
//   node tools/e2e-shard.ts 2/3 --grep-invert=multiplayer.spec > shard.txt
//   pnpm exec playwright test --test-list shard.txt
//
// Playwright's own --shard cuts the tests, in file order, into slices of equal count. The slow tests sit together (the grain and
// fleet files, the world-building tests at the top of smoke.spec.js), so they all landed on one runner: 13.6 minutes against
// its 15, while another finished in 6. Dealing the tests out like cards spreads them, with no list of durations to keep up.
// Arguments after the shard filter the tests, as they would for `playwright test`. Node runs this file as it is, stripping
// the types (Node 22.18 and later; CI has the current LTS). A file that fails to load fails the listing, and so the shard.
// Unlike --shard, the deal splits a serial group (`describe.configure({ mode: 'serial' })`): keep one out with a filter,
// as CI does multiplayer.spec.js, the only serial file, which has a runner of its own.

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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

/** The tests of shard `shard` (from 1) of `total`: every total-th one, starting at the shard's own place. */
export function dealTests<T>(tests: readonly T[], shard: number, total: number): T[] {
  if (!Number.isInteger(total) || total < 1 || !Number.isInteger(shard) || shard < 1 || shard > total) {
    throw new Error(`No shard ${shard}/${total}: give it as <shard>/<total>, such as 2/3`);
  }
  return tests.filter((_test, i) => i % total === shard - 1);
}

function printShard(args: readonly string[]) {
  const [shardArg = '', ...filters] = args;
  const [shard, total] = shardArg.split('/').map(Number);
  const report = execFileSync('pnpm', ['exec', 'playwright', 'test', '--list', '--reporter=json', ...filters], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const lines = dealTests(testListLines(JSON.parse(report).suites), shard, total);
  if (lines.length === 0) throw new Error(`Shard ${shardArg} has no tests`);
  process.stdout.write(`${lines.join('\n')}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) printShard(process.argv.slice(2));
