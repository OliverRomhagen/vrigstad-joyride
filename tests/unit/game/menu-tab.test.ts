import { describe, expect, it } from 'vitest';
import { isMenuTab } from '#game/menu-tab';

describe('isMenuTab', () => {
  it('takes the tabs by their ids, as ?menu= gives them, and nothing else', () => {
    expect(isMenuTab('settings')).toBe(true);
    expect(isMenuTab('help')).toBe(true);
    expect(isMenuTab('lab')).toBe(true);
    expect(isMenuTab('Settings')).toBe(false);
    expect(isMenuTab('bag')).toBe(false); // not a tab yet
    expect(isMenuTab(null)).toBe(false);
  });
});
