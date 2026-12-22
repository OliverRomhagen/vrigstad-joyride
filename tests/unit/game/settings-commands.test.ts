import { describe, expect, it } from 'vitest';
import { Commands } from '../../../src/game/commands';
import { SETTINGS, Settings } from '../../../src/game/settings.svelte';
import { registerSettingsCommands } from '../../../src/game/settings-commands';

/** The console over a fresh store, nothing saved, with the address `search`; `written` holds what it wrote there. */
function console_(search = '', catchUp?: (settings: Settings) => void) {
  const written: string[] = [],
    settings = new Settings(null, { search: () => written.at(-1) ?? search, replace: s => void written.push(s) }),
    c = new Commands();
  registerSettingsCommands(c, settings, catchUp && (() => catchUp(settings)));
  return { c, settings, written };
}

describe('settings command', () => {
  it('lists every setting with its value, what it takes and its label', () => {
    const lines = console_().c.run('settings').split('\n');
    expect(lines).toHaveLength(Object.keys(SETTINGS).length);
    expect(lines).toContain('outlines on (on|off): Outlines');
    expect(lines).toContain('look-speed 1 (0.25 to 3): Look speed');
  });

  it('changes a switch or a slider as the pause menu does', () => {
    const { c, settings } = console_();
    expect(c.run('settings outlines off')).toBe('outlines is off.');
    expect(settings.get(SETTINGS.OUTLINES)).toBe(false);
    expect(c.run('settings look-speed 1,5')).toBe('look-speed is 1.5.');
    expect(c.run('settings outlines')).toBe('outlines off (on|off): Outlines');
  });

  it('refuses a value the setting cannot take, and changes nothing', () => {
    const { c, settings } = console_();
    expect(c.run('settings look-speed 9')).toMatch(/value is from 0.25 to 3/);
    expect(c.run('settings outlines maybe')).toMatch(/value is on or off/);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(1);
    expect(settings.get(SETTINGS.OUTLINES)).toBe(true);
  });

  it('says when a change waits for the page to load again', () => {
    expect(console_().c.run('settings cel-shaded off')).toBe(
      'cel-shaded is off.\nTakes effect when the page loads again: cel-shaded.',
    );
  });

  it('says when a setting does nothing while the one it needs is off', () => {
    expect(console_('?cel-shaded=off').c.run('settings outlines off')).toBe(
      'outlines is off. It does nothing while cel-shaded is off.',
    );
  });

  it('says when a setting does nothing while the one it does nothing under is on', () => {
    expect(console_().c.run('settings hour 19')).toBe('hour is 19. It does nothing while swedish-time is on.');
  });

  it('changes nothing in a group the game holds, and says why', () => {
    const { c, settings } = console_();
    settings.hold(SETTINGS.HOUR.group, () => 'In a room, the host sets the time of day.');
    expect(c.run('settings hour 19')).toBe('hour stays 12: In a room, the host sets the time of day.');
    expect(settings.get(SETTINGS.HOUR)).toBe(12);
  });

  it('writes a change into the address when the address gives that setting', () => {
    const { c, written } = console_('?outlines=off');
    c.run('settings outlines on');
    expect(written).toEqual(['?outlines=on']);
  });

  it('puts every setting back with reset', () => {
    const { c, settings } = console_('?look-speed=2');
    c.run('settings invert-look on');
    expect(c.run('settings reset')).toBe('Every setting is back to its default.');
    expect(settings.get(SETTINGS.INVERT_LOOK)).toBe(false);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(1);
  });

  it('catches the hour up with the clock first, so a change back to the hour it last wrote still moves the clock', () => {
    let clockHour = 9; // the clock ran on from 7 while playing, and the game wrote no hour since
    const { c, settings } = console_('', s => s.track(SETTINGS.HOUR, clockHour));
    settings.set(SETTINGS.SWEDISH_TIME, false);
    settings.track(SETTINGS.HOUR, 7);
    const moved: number[] = [];
    settings.watch(SETTINGS.HOUR, h => {
      moved.push(h);
      clockHour = h;
    });
    expect(c.run('settings hour')).toMatch(/^hour 9 /);
    expect(c.run('settings hour 7')).toBe('hour is 7.');
    expect(moved).toEqual([7]);
  });

  it('leaves a group the game holds as it is on reset, and says why', () => {
    const { c, settings } = console_();
    settings.set(SETTINGS.SWEDISH_TIME, false);
    settings.set(SETTINGS.INVERT_LOOK, true);
    settings.hold(SETTINGS.HOUR.group, () => 'In a room, the host sets the time of day.');
    expect(c.run('settings reset')).toBe(
      'Every other setting is back to its default. The Time settings stay: In a room, the host sets the time of day.',
    );
    expect(settings.get(SETTINGS.SWEDISH_TIME)).toBe(false);
    expect(settings.get(SETTINGS.INVERT_LOOK)).toBe(false);
  });
});
