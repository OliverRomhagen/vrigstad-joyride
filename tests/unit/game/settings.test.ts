import { describe, expect, it, vi } from 'vitest';
import {
  LEGACY_SETTINGS_KEY,
  SETTINGS,
  SETTINGS_KEY,
  Settings,
  type SettingsStorage,
  shownSettings,
} from '#game/settings.svelte';

/** A storage that holds saved entries, as localStorage would: this store's, and the first pause menu's if given. */
function storage(saved?: unknown, legacy?: unknown): SettingsStorage & { saved: Map<string, string> } {
  const map = new Map<string, string>(),
    put = (key: string, v: unknown) => map.set(key, typeof v === 'string' ? v : JSON.stringify(v));
  if (saved !== undefined) put(SETTINGS_KEY, saved);
  if (legacy !== undefined) put(LEGACY_SETTINGS_KEY, legacy);
  return {
    saved: map,
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: k => void map.delete(k),
  };
}

describe('Settings', () => {
  it('shows the RC toys’ settings with no lab experiment on, now that the toys are out for everyone', () => {
    expect(shownSettings(() => false)).toContain(SETTINGS.INVERT_CLIMB);
    expect(shownSettings(() => false)).toContain(SETTINGS.FLY_WITH_MOUSE);
    expect(shownSettings(() => false)).toEqual(Object.values(SETTINGS));
  });

  it('starts from the defaults with no storage, or nothing saved', () => {
    for (const s of [new Settings(null), new Settings(storage())]) {
      expect(s.get(SETTINGS.LOOK_SPEED)).toBe(1);
      expect(s.get(SETTINGS.INVERT_LOOK)).toBe(false);
      expect(s.get(SETTINGS.CEL_SHADED)).toBe(true);
      expect(s.get(SETTINGS.OUTLINES)).toBe(true);
      expect(s.reloadPending).toBe(false);
    }
  });

  it('starts with the film grain off for a player who asks for high contrast, unless they saved or are given it on', () => {
    const highContrast = { highContrast: true },
      grain = (saved?: unknown, search = '') =>
        new Settings(storage(saved), address(search), highContrast).get(SETTINGS.GRAIN);
    expect(new Settings(storage()).get(SETTINGS.GRAIN)).toBe(true);
    expect(grain()).toBe(false);
    expect(grain({ version: 1, values: { grain: true } })).toBe(true);
    expect(grain(undefined, '?grain=on')).toBe(true);
    const settings = new Settings(null, null, highContrast);
    expect(settings.get(SETTINGS.OUTLINES)).toBe(true); // the other settings start as for anyone
    settings.set(SETTINGS.GRAIN, true);
    settings.reset(); // back to this player's default, not to everyone's
    expect(settings.get(SETTINGS.GRAIN)).toBe(false);
  });

  it('reads what was saved, and nothing it does not understand', () => {
    expect(new Settings(storage({ version: 1, values: { outlines: false } })).get(SETTINGS.OUTLINES)).toBe(false);
    for (const broken of [
      '{not json',
      { version: 2, values: { outlines: false } }, // a later shape
      { version: 1, values: { outlines: 'no' } }, // not a boolean
      { version: 1, values: null },
    ])
      expect(new Settings(storage(broken)).get(SETTINGS.OUTLINES)).toBe(true);
    const unknown = new Settings(storage({ version: 1, values: { 'not-a-setting': false, outlines: false } }));
    expect(unknown.get(SETTINGS.OUTLINES)).toBe(false); // the rest still read
  });

  it('reads a look speed only as a number, held inside its range', () => {
    const speed = (v: unknown) =>
      new Settings(storage({ version: 1, values: { 'look-speed': v } })).get(SETTINGS.LOOK_SPEED);
    expect(speed(1.5)).toBe(1.5);
    expect(speed(99)).toBe(3);
    expect(speed(0)).toBe(0.25);
    for (const v of [null, '', false, [], '2', Number.NaN]) expect(speed(v)).toBe(1); // Number() would make most of these 0
  });

  it('reads what the first pause menu saved, while nothing is saved under the new entry', () => {
    const old = new Settings(storage(undefined, { lookSpeed: 2, invertY: true }));
    expect(old.get(SETTINGS.LOOK_SPEED)).toBe(2);
    expect(old.get(SETTINGS.INVERT_LOOK)).toBe(true);
    expect(new Settings(storage(undefined, { lookSpeed: null, invertY: 'yes' })).get(SETTINGS.LOOK_SPEED)).toBe(1);
    const both = new Settings(storage({ version: 1, values: { 'look-speed': 0.5 } }, { lookSpeed: 2 }));
    expect(both.get(SETTINGS.LOOK_SPEED)).toBe(0.5); // the new entry wins
    // an entry saved before look speed moved into the store holds only the graphics: the old entry fills the rest
    const graphicsOnly = new Settings(
      storage({ version: 1, values: { outlines: false } }, { lookSpeed: 2, invertY: true }),
    );
    expect(graphicsOnly.get(SETTINGS.LOOK_SPEED)).toBe(2);
    expect(graphicsOnly.get(SETTINGS.INVERT_LOOK)).toBe(true);
    expect(graphicsOnly.get(SETTINGS.OUTLINES)).toBe(false);
  });

  it('moves what the first pause menu saved to the new entry once, and drops the old entry', () => {
    const saved = storage(undefined, { lookSpeed: 2, invertY: true });
    new Settings(saved);
    expect(saved.saved.has(LEGACY_SETTINGS_KEY)).toBe(false);
    const next = new Settings(saved);
    expect(next.get(SETTINGS.LOOK_SPEED)).toBe(2);
    expect(next.get(SETTINGS.INVERT_LOOK)).toBe(true);
  });

  it('leaves both entries alone when the new one is of a later shape', () => {
    const later = JSON.stringify({ version: 2, values: { 'look-speed': 0.5 } }),
      saved = storage(later, { lookSpeed: 2 });
    new Settings(saved);
    expect(saved.saved.get(SETTINGS_KEY)).toBe(later);
    expect(saved.saved.has(LEGACY_SETTINGS_KEY)).toBe(true);
  });

  it('saves a change, and the next page load reads it back', () => {
    const saved = storage(),
      first = new Settings(saved);
    first.set(SETTINGS.OUTLINES, false);
    first.set(SETTINGS.LOOK_SPEED, 1.75);
    expect(JSON.parse(saved.saved.get(SETTINGS_KEY) ?? '')).toEqual({
      version: 1,
      values: {
        'look-speed': 1.75,
        'invert-look': false,
        'fly-with-mouse': true,
        'invert-climb': false,
        'rc-altimeter': false,
        'cel-shaded': true,
        outlines: false,
        'effect-glow': true,
        grain: true,
        'grain-amount': 0.25,
        'force-webgl2': false,
        'limit-fps': false,
        handwriting: true,
        sound: true,
        volume: 0.7,
        music: 0.6,
        'swedish-time': true,
        hour: 12,
        'clock-runs': true,
        'minimap-zoom': 1,
        'minimap-police': true,
        'minimap-cars': true,
        'minimap-safehouses': true,
        'minimap-kiosk': true,
        'minimap-skroten': true,
        'minimap-route': true,
        'minimap-ostkaka': true,
        'text-size': 1,
      },
    });
    const next = new Settings(saved);
    expect(next.get(SETTINGS.OUTLINES)).toBe(false);
    expect(next.get(SETTINGS.LOOK_SPEED)).toBe(1.75);
  });

  it('holds a slider inside its range, and drops a value it cannot use', () => {
    const settings = new Settings(null);
    settings.set(SETTINGS.LOOK_SPEED, 10);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(3);
    settings.set(SETTINGS.LOOK_SPEED, Number.NaN); // what an empty number input gives
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(3);
  });

  it('tells the game when a setting changes, and only then', () => {
    const settings = new Settings(null),
      outlines = vi.fn();
    settings.watch(SETTINGS.OUTLINES, outlines);
    settings.set(SETTINGS.OUTLINES, true); // already on
    settings.set(SETTINGS.CEL_SHADED, false); // another setting
    expect(outlines).not.toHaveBeenCalled();
    settings.set(SETTINGS.OUTLINES, false);
    expect(outlines).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('asks for a reload only while a setting read at load differs from what the page loaded with', () => {
    const settings = new Settings(null);
    settings.set(SETTINGS.OUTLINES, false); // applies live
    settings.set(SETTINGS.LOOK_SPEED, 2);
    expect(settings.reloadPending).toBe(false);
    settings.set(SETTINGS.CEL_SHADED, false);
    expect(settings.reloadPending).toBe(true);
    expect(settings.waitingForReload).toEqual([SETTINGS.CEL_SHADED]);
    settings.set(SETTINGS.CEL_SHADED, true); // back to what the page has
    expect(settings.reloadPending).toBe(false);
  });

  it('keeps Force WebGL 2 off until asked, saves it and waits for a reload', () => {
    const saved = storage(),
      settings = new Settings(saved);
    expect(settings.get(SETTINGS.FORCE_WEBGL2)).toBe(false);
    settings.set(SETTINGS.FORCE_WEBGL2, true);
    expect(settings.waitingForReload).toEqual([SETTINGS.FORCE_WEBGL2]);
    expect(new Settings(saved).get(SETTINGS.FORCE_WEBGL2)).toBe(true);
  });

  it('makes Outlines unavailable while the page has the cel-shaded style, whose ink it is, off', () => {
    const settings = new Settings(null);
    expect(settings.isAvailable(SETTINGS.OUTLINES)).toBe(true);
    expect(settings.isAvailable(SETTINGS.CEL_SHADED)).toBe(true); // requires nothing
    settings.set(SETTINGS.CEL_SHADED, false); // still drawn cel-shaded, with its ink, until the reload
    expect(settings.isAvailable(SETTINGS.OUTLINES)).toBe(true);
    const plain = new Settings(storage({ version: 1, values: { 'cel-shaded': false } }));
    expect(plain.isAvailable(SETTINGS.OUTLINES)).toBe(false);
    plain.set(SETTINGS.CEL_SHADED, true); // no ink to switch until the reload
    expect(plain.isAvailable(SETTINGS.OUTLINES)).toBe(false);
  });

  it('keeps going when the browser refuses to read or to save', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}),
      refused: SettingsStorage = {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => {},
      },
      settings = new Settings(refused);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(1);
    settings.set(SETTINGS.OUTLINES, false);
    expect(settings.get(SETTINGS.OUTLINES)).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

/** An address that starts as `search` and records each query string the store writes into it. */
function address(search: string) {
  const written: string[] = [];
  return {
    written,
    search: () => written.at(-1) ?? search,
    replace: (next: string) => void written.push(next),
  };
}

describe('the Time settings', () => {
  it('leave the hour and the clock alone while Swedish time is followed', () => {
    const settings = new Settings(storage());
    expect(settings.get(SETTINGS.SWEDISH_TIME)).toBe(true);
    expect(settings.isAvailable(SETTINGS.HOUR)).toBe(false);
    expect(settings.isAvailable(SETTINGS.CLOCK_RUNS)).toBe(false);
    settings.set(SETTINGS.SWEDISH_TIME, false);
    expect(settings.isAvailable(SETTINGS.HOUR)).toBe(true);
    expect(settings.isAvailable(SETTINGS.CLOCK_RUNS)).toBe(true);
  });

  it('show the hour as a time of day', () => {
    expect(SETTINGS.HOUR.format(16.5)).toBe('16:30');
  });

  it('show and save the hour as the clock moves it, without telling the game, which moved it', () => {
    const saved = storage(),
      settings = new Settings(saved),
      heard = vi.fn();
    settings.watch(SETTINGS.HOUR, heard);
    settings.track(SETTINGS.HOUR, 19.25);
    expect(settings.get(SETTINGS.HOUR)).toBe(19.25);
    expect(heard).not.toHaveBeenCalled();
    expect(new Settings(saved).get(SETTINGS.HOUR)).toBe(19.25); // the next visit starts there
  });

  it('save nothing the clock moves while a link holds the time, or the address gives the hour', () => {
    const saved = storage(),
      settings = new Settings(saved);
    settings.track(SETTINGS.HOUR, 19, { save: false });
    expect(settings.get(SETTINGS.HOUR)).toBe(19);
    expect(new Settings(saved).get(SETTINGS.HOUR)).toBe(SETTINGS.HOUR.default);
    const given = new Settings(saved, { search: () => '?hour=8', replace: () => {} });
    given.track(SETTINGS.HOUR, 9);
    expect(given.get(SETTINGS.HOUR)).toBe(9);
    expect(new Settings(saved).get(SETTINGS.HOUR)).toBe(SETTINGS.HOUR.default);
  });
});

describe('a group the game holds', () => {
  it('is unavailable while the game gives a reason, and says it; the other groups are not', () => {
    const settings = new Settings(storage());
    let guest = true;
    settings.set(SETTINGS.SWEDISH_TIME, false);
    settings.hold(SETTINGS.HOUR.group, () => (guest ? 'In a room, the host sets the time of day.' : null));
    expect(settings.heldWhy(SETTINGS.HOUR.group)).toBe('In a room, the host sets the time of day.');
    expect(settings.isAvailable(SETTINGS.SWEDISH_TIME)).toBe(false);
    expect(settings.isAvailable(SETTINGS.HOUR)).toBe(false);
    expect(settings.isAvailable(SETTINGS.OUTLINES)).toBe(true);
    expect(settings.heldWhy(SETTINGS.OUTLINES.group)).toBeNull();
    guest = false;
    expect(settings.heldWhy(SETTINGS.HOUR.group)).toBeNull();
    expect(settings.isAvailable(SETTINGS.HOUR)).toBe(true);
  });

  it('is left as it is by reset, which returns it; the other groups go back to their defaults', () => {
    const settings = new Settings(storage());
    let guest = true;
    settings.set(SETTINGS.SWEDISH_TIME, false);
    settings.set(SETTINGS.HOUR, 19);
    settings.set(SETTINGS.OUTLINES, false);
    settings.hold(SETTINGS.HOUR.group, () => (guest ? 'In a room, the host sets the time of day.' : null));
    expect(settings.reset()).toEqual([
      { group: SETTINGS.HOUR.group, why: 'In a room, the host sets the time of day.' },
    ]);
    expect(settings.get(SETTINGS.SWEDISH_TIME)).toBe(false);
    expect(settings.get(SETTINGS.HOUR)).toBe(19);
    expect(settings.get(SETTINGS.OUTLINES)).toBe(true);
    guest = false;
    expect(settings.reset()).toEqual([]);
    expect(settings.get(SETTINGS.SWEDISH_TIME)).toBe(true);
  });

  it('shows what the clock moves in it, but saves none of it: a guest’s next visit starts at their own hour', () => {
    const saved = storage(),
      settings = new Settings(saved);
    let guest = true;
    settings.hold(SETTINGS.HOUR.group, () => (guest ? 'In a room, the host sets the time of day.' : null));
    settings.track(SETTINGS.HOUR, 19);
    settings.track(SETTINGS.SWEDISH_TIME, false);
    expect(settings.get(SETTINGS.HOUR)).toBe(19);
    expect(new Settings(saved).get(SETTINGS.HOUR)).toBe(SETTINGS.HOUR.default);
    expect(new Settings(saved).get(SETTINGS.SWEDISH_TIME)).toBe(true);
    guest = false;
    settings.track(SETTINGS.HOUR, 20);
    expect(new Settings(saved).get(SETTINGS.HOUR)).toBe(20);
  });
});

describe('Settings from the address', () => {
  it('takes a value the address gives for the visit, over what was saved, without saving it', () => {
    const saved = storage({ version: 1, values: { outlines: true, 'look-speed': 2 } }),
      settings = new Settings(saved, address('?dev&outlines=off&look-speed=1,5'));
    expect(settings.get(SETTINGS.OUTLINES)).toBe(false);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(1.5);
    expect(settings.reloadPending).toBe(false); // the page loaded with them
    settings.set(SETTINGS.INVERT_LOOK, true); // saving another one keeps what was saved for these two
    expect(JSON.parse(saved.saved.get(SETTINGS_KEY) ?? '').values).toMatchObject({
      outlines: true,
      'look-speed': 2,
      'invert-look': true,
    });
  });

  it('takes the music’s volume as ?music=, under Sound, apart from the game’s volume', () => {
    const settings = new Settings(null, address('?music=0.25'));
    expect(settings.get(SETTINGS.MUSIC)).toBe(0.25);
    expect(settings.get(SETTINGS.VOLUME)).toBe(SETTINGS.VOLUME.default);
    expect(new Settings(null).get(SETTINGS.MUSIC)).toBe(0.6);
    expect(SETTINGS.MUSIC.requires).toBe(SETTINGS.SOUND);
  });

  it('reads on and off as the console does, holds a slider in its range, and leaves out what it cannot use', () => {
    const read = (search: string) => new Settings(null, address(search));
    expect(read('?outlines=nej').get(SETTINGS.OUTLINES)).toBe(false);
    expect(read('?invert-look=YES').get(SETTINGS.INVERT_LOOK)).toBe(true);
    expect(read('?look-speed=99').get(SETTINGS.LOOK_SPEED)).toBe(SETTINGS.LOOK_SPEED.max);
    for (const search of ['?outlines=maybe', '?outlines=', '?look-speed=fast', '?look-speed=']) {
      const s = read(search);
      expect(s.get(SETTINGS.OUTLINES)).toBe(true);
      expect(s.get(SETTINGS.LOOK_SPEED)).toBe(1);
    }
  });

  it('writes a change into the address when the address gives that setting, and only then', () => {
    const at = address('?dev&outlines=off'),
      saved = storage(),
      settings = new Settings(saved, at);
    settings.set(SETTINGS.OUTLINES, true);
    expect(at.written).toEqual(['?dev&outlines=on']);
    expect(JSON.parse(saved.saved.get(SETTINGS_KEY) ?? '').values.outlines).toBe(true); // a change is the player's: saved
    settings.set(SETTINGS.LOOK_SPEED, 1.25);
    expect(at.written).toHaveLength(1); // not in the address: saved only
  });

  it('saves a choice that the address already shows, so it outlasts the address', () => {
    const saved = storage({ version: 1, values: { 'look-speed': 2, outlines: true } }),
      settings = new Settings(saved, address('?look-speed=1&outlines=off'));
    settings.reset(); // look speed already shows its default, 1, through the address; the saved 2 must go
    settings.set(SETTINGS.OUTLINES, false); // already off through the address; saved on
    expect(JSON.parse(saved.saved.get(SETTINGS_KEY) ?? '').values).toMatchObject({ 'look-speed': 1, outlines: false });
  });

  it('puts every setting back to its default, in the address too', () => {
    const at = address('?look-speed=2'),
      settings = new Settings(storage({ version: 1, values: { outlines: false } }), at);
    settings.reset();
    expect(settings.get(SETTINGS.OUTLINES)).toBe(true);
    expect(settings.get(SETTINGS.LOOK_SPEED)).toBe(1);
    expect(at.written).toEqual(['?look-speed=1']);
  });
});
