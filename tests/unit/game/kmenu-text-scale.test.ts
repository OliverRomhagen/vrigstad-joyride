import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The menu plate's title and answers grow with the Text size setting (--text-scale), as the speech bubbles do.
const css = readFileSync(new URL('../../../site/src/routes/(play)/play/game.css', import.meta.url), 'utf8');

const rule = (selector: string) => {
  const m = css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`));
  if (!m) throw new Error(`no rule for ${selector}`);
  return m[1];
};

describe('menu plate text follows the Text size setting', () => {
  it('scales the answers', () => {
    expect(rule('#kmenu button')).toMatch(/font:\s*600 calc\(17px \* var\(--text-scale, 1\)\)/);
  });

  it('scales the title', () => {
    expect(rule('#kmenu p')).toMatch(/font:\s*600 calc\(17px \* var\(--text-scale, 1\)\)/);
  });

  it('scales the lab notice under the title', () => {
    expect(rule('#kmenu p.kmenu-note')).toMatch(/font:\s*400 calc\(14px \* var\(--text-scale, 1\)\) \/ 1\.35/);
  });
});
