import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BUILDER_MARKER } from '../../../src/world/edits';
import { FURNITURE_MARKER } from '../../../src/world/furniture/overrides';
import { addedEditLines, publishBuilderEdits } from '../../../tools/builder-publish';

describe('addedEditLines', () => {
  const base = "const x = [\n  { op: 'recolour', at: [1, 1], colour: '#000000', note: 'a' },\n];";

  it('returns only the edit lines the saved file adds', () => {
    const saved = base.replace('];', "  { op: 'translate', at: [2, 2], dx: 1, dz: 0, note: 'b' },\n];");
    expect(addedEditLines(base, saved)).toEqual(["  { op: 'translate', at: [2, 2], dx: 1, dz: 0, note: 'b' },"]);
  });

  it('is empty when nothing was added', () => {
    expect(addedEditLines(base, base)).toEqual([]);
  });
});

// A throwaway repo: the base commit has the edit file, and the working copy has one new edit and one code change.
// The publish must commit the edit alone, on top of the base, and leave the code change out.
describe('publishBuilderEdits (dry run, in a scratch repo)', () => {
  let repo: string;
  const path = 'src/world/edits.ts';
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
  const furniturePath = 'src/world/furniture/overrides.ts';
  const baseFile = `export const BUILDING_EDITS = [\n  { op: 'recolour', at: [1, 1], colour: '#000000', note: 'old' },\n  ${BUILDER_MARKER}\n];\n`;
  const furnitureBase = `export const FURNITURE_OVERRIDES = [\n  ${FURNITURE_MARKER}\n];\n`;

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'publish-test-'));
    git('init', '-q');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'Test');
    mkdirSync(join(repo, 'src/world/furniture'), { recursive: true });
    writeFileSync(join(repo, path), baseFile);
    writeFileSync(join(repo, furniturePath), furnitureBase);
    git('add', '.');
    git('commit', '-q', '-m', 'base');
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('commits only the new edit line on top of the base', () => {
    const newEdit = "  { op: 'translate', at: [5, 5], dx: 2, dz: 0, note: 'new' },";
    const working = baseFile
      .replace(`  ${BUILDER_MARKER}`, `${newEdit}\n  ${BUILDER_MARKER}`)
      .replace('export const', '// a code change\nexport const');
    writeFileSync(join(repo, path), working);
    const out = publishBuilderEdits({ repo, base: 'HEAD', dryRun: true, login: 'tester' });
    expect(out.added).toEqual([newEdit]);
    expect(out.title).toBe('feat(world): add 1 saved edit from the builder');
    expect(git('rev-parse', `${out.commit}^`)).toBe(git('rev-parse', 'HEAD'));
    const committed = git('show', `${out.commit}:${path}`);
    // git's output is trimmed by the helper above, so compare without the file's final newline
    expect(committed).toBe(baseFile.replace(`  ${BUILDER_MARKER}`, `${newEdit}\n  ${BUILDER_MARKER}`).trim());
    expect(committed).not.toContain('a code change');
  });

  it('commits a furniture edit to its own file, next to a house edit', () => {
    const houseEdit = "  { op: 'translate', at: [5, 5], dx: 2, dz: 0, note: 'house' },";
    const furnitureEdit = "  { op: 'remove', id: 'gen:bin:x:1', note: 'bin' },";
    writeFileSync(join(repo, path), baseFile.replace(`  ${BUILDER_MARKER}`, `${houseEdit}\n  ${BUILDER_MARKER}`));
    writeFileSync(
      join(repo, furniturePath),
      furnitureBase.replace(`  ${FURNITURE_MARKER}`, `${furnitureEdit}\n  ${FURNITURE_MARKER}`),
    );
    const out = publishBuilderEdits({ repo, base: 'HEAD', dryRun: true, login: 'tester' });
    expect(out.added).toEqual([houseEdit, furnitureEdit]);
    expect(out.title).toBe('feat(world): add 2 saved edits from the builder');
    expect(git('show', `${out.commit}:${furniturePath}`)).toContain(furnitureEdit.trim());
  });

  it('refuses when the saved file matches the base', () => {
    expect(() => publishBuilderEdits({ repo, base: 'HEAD', dryRun: true, login: 'tester' })).toThrow(
      'no saved changes',
    );
  });
});
