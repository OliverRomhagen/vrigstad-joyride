// Opens a draft PR with the builder's saved edits (#779), as the local git and gh accounts, so the commit and the PR are
// the developer's own. The dev server calls it (vite.config.ts); nothing else does. It builds a commit on top of the base
// with only the edit files that have new lines, using a temporary index, so the working tree and its branch are left alone.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BUILDER_MARKER } from '../src/world/edits';
import { FURNITURE_MARKER } from '../src/world/furniture/overrides';

/** The files the builder saves into, and the marker each one's new lines go above. */
const TARGETS = [
  { file: 'src/world/edits.ts', marker: BUILDER_MARKER },
  { file: 'src/world/furniture/overrides.ts', marker: FURNITURE_MARKER },
];

/** The lines the saved file has that the base doesn't: the edits this publish adds. */
export function addedEditLines(baseSource: string, source: string): string[] {
  const before = new Set(baseSource.split('\n'));
  return source.split('\n').filter(line => line.startsWith('  {') && !before.has(line));
}

export interface PublishResult {
  branch: string;
  commit: string;
  title: string;
  added: string[];
  url?: string;
}

/**
 * Commits the saved edits on a new branch from `base` and opens a draft PR for it. `dryRun` builds the commit and returns
 * it without pushing or opening anything. Throws with the reason when there's nothing to publish or the base lacks a file.
 */
export function publishBuilderEdits({
  repo,
  base = 'origin/main',
  dryRun = false,
  login,
}: {
  repo: string;
  base?: string;
  dryRun?: boolean;
  /** the GitHub login; `gh` asks for it when it's left out */
  login?: string;
}): PublishResult {
  const git = (args: string[], options: { stdio?: 'pipe' } = {}) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8', ...options }).trim();
  if (!dryRun) git(['fetch', '-q', 'origin', 'main']);

  // What each file gains: its base text with only the new lines inserted above its marker. The working copy can hold
  // code changes too, and those stay out.
  const changes: { file: string; committed: string; added: string[] }[] = [];
  for (const { file, marker } of TARGETS) {
    let baseSource: string;
    try {
      baseSource = git(['show', `${base}:${file}`]);
    } catch {
      throw new Error(`${base} has no ${file} yet: merge the builder PR first`);
    }
    const source = readFileSync(join(repo, file), 'utf8');
    const added = addedEditLines(baseSource, source);
    if (added.length === 0) continue;
    const at = `  ${marker}`;
    if (!baseSource.includes(at)) throw new Error(`${base} has no builder marker in ${file}`);
    changes.push({ file, committed: baseSource.replace(at, added.map(line => `${line}\n`).join('') + at), added });
  }
  const added = changes.flatMap(c => c.added);
  if (added.length === 0) throw new Error('no saved changes to publish');

  const who = login ?? execFileSync('gh', ['api', 'user', '-q', '.login'], { cwd: repo, encoding: 'utf8' }).trim();
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const branch = `builder/${who}-${stamp}`;
  const n = added.length;
  const title = `feat(world): add ${n} saved edit${n === 1 ? '' : 's'} from the builder`;
  const body = [
    `Saved from build mode (#779) by @${who}. These lines are added:`,
    '',
    ...changes.flatMap(c => [`\`${c.file}\``, '', '```ts', ...c.added, '```', '']),
    '🤖 Generated with [Claude Code](https://claude.com/claude-code)',
  ].join('\n');

  const dir = mkdtempSync(join(tmpdir(), 'builder-publish-'));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };
    const inIndex = (args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', env }).trim();
    inIndex(['read-tree', base]);
    for (const c of changes) {
      const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], {
        cwd: repo,
        encoding: 'utf8',
        input: c.committed,
      }).trim();
      inIndex(['update-index', '--add', '--cacheinfo', `100644,${blob},${c.file}`]);
    }
    const tree = inIndex(['write-tree']);
    const commit = inIndex(['commit-tree', tree, '-p', base, '-m', `${title}\n\n${body}`]);
    if (dryRun) return { branch, commit, title, added };
    git(['push', 'origin', `${commit}:refs/heads/${branch}`], { stdio: 'pipe' });
    const url = execFileSync(
      'gh',
      ['pr', 'create', '--draft', '--base', 'main', '--head', branch, '--title', title, '--body', body],
      { cwd: repo, encoding: 'utf8' },
    ).trim();
    return { branch, commit, title, added, url };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
