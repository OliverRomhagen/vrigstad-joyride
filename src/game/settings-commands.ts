// The console's way to the player's settings (#402): `settings` lists them, `settings <setting> <value>` changes one as
// the pause menu does, saved and kept in the address when the address gives it, and `settings reset` puts every one
// back to its default. No DOM here: it works through the store (settings.svelte.ts). docs/console.md.

import { choice, command, group, num, optional, toggle, word } from './command-args';
import type { Commands } from './commands';
import { SETTINGS, type Setting, SettingKind, type Settings, type SettingValue, wordOf } from './settings.svelte';

/**
 * Adds `settings`, which lists the player's settings and changes one, with `reset` under it. `catchUp` brings the
 * values the game moves by itself (the hour as the clock runs) up to date before each run, so a change is compared
 * with what the game has now, not with what it last wrote.
 */
export function registerSettingsCommands(
  commands: Pick<Commands, 'register'>,
  settings: Pick<Settings, 'get' | 'set' | 'reset' | 'waitingForReload' | 'isAvailable' | 'heldWhy'>,
  catchUp: () => void = () => {},
): void {
  const all: readonly Setting[] = Object.values(SETTINGS);
  const byId = new Map(all.map(s => [s.id, s]));
  const takes = (s: Setting) => (s.kind === SettingKind.TOGGLE ? 'on|off' : `${s.min} to ${s.max}`);
  const line = (s: Setting) => `${s.id} ${wordOf(settings.get(s))} (${takes(s)}): ${s.label}`;
  const reloadNote = () =>
    settings.waitingForReload.length
      ? `\nTakes effect when the page loads again: ${settings.waitingForReload.map(s => s.id).join(', ')}.`
      : '';

  // the switch that makes a setting do nothing: one it requires that is off, or one it does nothing under that is on
  const idleWhile = (s: Setting) =>
    'requires' in s ? `${s.requires.id} is off` : 'unless' in s ? `${s.unless.id} is on` : 'another setting is off';

  commands.register(
    'settings',
    group({
      help: 'list the settings, or change one as the pause menu does',
      details:
        'A change is saved, as in the pause menu. A setting the address gives (?outlines=off) holds only for the ' +
        'visit and isn’t saved; changing it here writes the new value into the address too, so a reload keeps it.',
      examples: ['settings', 'settings outlines off', 'settings look-speed 1.5', 'settings reset'],
      access: 'player',
      subcommands: {
        reset: command({
          help: 'put every setting back to its default',
          args: [],
          run: () => {
            catchUp();
            const held = settings.reset(); // the menu and `settings <id> <value>` refuse these too
            const kept = held.map(({ group, why }) => ` The ${group.label} settings stay: ${why}`).join('');
            return `Every ${held.length ? 'other ' : ''}setting is back to its default.${kept}` + reloadNote();
          },
        }),
      },
      args: [optional(choice('setting', () => all.map(s => s.id))), optional(word('value'))],
      run: ({ setting: id, value }) => {
        catchUp();
        const setting = id === undefined ? undefined : byId.get(id);
        if (!setting) return all.map(line).join('\n') + reloadNote();
        if (value === undefined) return line(setting);
        const held = settings.heldWhy(setting.group);
        if (held) return `${setting.id} stays ${wordOf(settings.get(setting))}: ${held}`;
        const parsed =
          setting.kind === SettingKind.TOGGLE
            ? toggle('value').parse(value)
            : num('value', { min: setting.min, max: setting.max }).parse(value);
        settings.set(setting, parsed as SettingValue<typeof setting>);
        // the menu greys such a one out; here it is said instead
        const idle = settings.isAvailable(setting) ? '' : ` It does nothing while ${idleWhile(setting)}.`;
        return `${setting.id} is ${wordOf(settings.get(setting))}.${idle}` + reloadNote();
      },
    }),
  );
}
