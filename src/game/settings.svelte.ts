// The player's settings (#78): what each one is, and a store that keeps their values, saves them in the browser and
// tells the game when one changes. The pause menu reads and sets the store (src/game/ui/); the game reads it when it
// builds what a setting decides, and listens for the ones it can change while it runs. Page code: it uses localStorage.
// A setting can also be given in the address under its id (`?outlines=off`, #402): that holds for the visit and isn't
// saved, and a change made while it is there is written back into the address, so a reload keeps what you see.

import { type LabId, withParam } from '#lab/flags';
import { num, toggle } from './command-args';
import { clockText, DAY_H, LAST_HOUR } from './day-cycle';
import { MinimapLayer } from './minimap-layers';

/** How a setting is changed: a switch, or a slider between two numbers. */
export const SettingKind = { TOGGLE: 'toggle', RANGE: 'range' } as const;

/** The headings the menu shows the settings under, in order. */
export const SETTING_GROUPS = {
  CONTROLS: { id: 'controls', label: 'Controls' },
  GRAPHICS: { id: 'graphics', label: 'Graphics' },
  SOUND: { id: 'sound', label: 'Sound' },
  TIME: { id: 'time', label: 'Time' },
  MINIMAP: { id: 'minimap', label: 'Minimap' },
  ACCESSIBILITY: { id: 'accessibility', label: 'Accessibility' },
} as const;

type SettingGroup = (typeof SETTING_GROUPS)[keyof typeof SETTING_GROUPS];
/** A group's id: the menu gives each its own sub-tab and icon. */
export type SettingGroupId = SettingGroup['id'];

interface SettingBase {
  /** As people type and read it, and as it's saved: kebab-case. */
  readonly id: string;
  readonly label: string;
  /** One line on what it changes, shown under the label. */
  readonly help: string;
  readonly group: SettingGroup;
  /** The game reads it only as the page loads, so a change takes a reload (what it decides is built once, at load). */
  readonly needsReload: boolean;
  /** A switch this setting only does anything under: the menu disables it while that one is off. */
  readonly requires?: ToggleDef;
  /** A switch this setting does nothing under: the menu disables it while that one is on. */
  readonly unless?: ToggleDef;
  /** The lab experiment this setting belongs to: the menu and the console’s `settings` leave it out while that one is off. */
  readonly lab?: LabId;
}

interface ToggleDef extends SettingBase {
  readonly kind: typeof SettingKind.TOGGLE;
  readonly default: boolean;
}

interface RangeDef extends SettingBase {
  readonly kind: typeof SettingKind.RANGE;
  readonly default: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The value as the menu shows it beside the slider, for a number that means more written out (an hour as 16:30). */
  readonly format?: (value: number) => string;
}

/** A setting the player can change. */
export type SettingDef = ToggleDef | RangeDef;

const CEL_SHADED = {
  id: 'cel-shaded',
  kind: SettingKind.TOGGLE,
  label: 'Cel-shaded style',
  help: 'Flat bands of light, house details and 3D window frames. Off: the plain look, which is a little lighter to draw.',
  group: SETTING_GROUPS.GRAPHICS,
  default: true,
  needsReload: true, // the houses are built for one look or the other
} as const satisfies SettingDef;

const SOUND = {
  id: 'sound',
  kind: SettingKind.TOGGLE,
  label: 'Sound',
  help: 'Engines, clicks and everything else you hear. Off: the game is silent.',
  group: SETTING_GROUPS.SOUND,
  default: true,
  needsReload: false,
} as const satisfies SettingDef;

const GRAIN = {
  id: 'grain',
  kind: SettingKind.TOGGLE,
  label: 'Film grain',
  help: 'A fine, moving film grain over the whole picture, which ties the game and its menus together. Off: a clean picture, a little lighter to draw.',
  group: SETTING_GROUPS.GRAPHICS,
  default: true,
  needsReload: false,
} as const satisfies SettingDef;

const SWEDISH_TIME = {
  id: 'swedish-time',
  kind: SettingKind.TOGGLE,
  label: 'Follow Swedish time',
  help: 'The sun and the dark are as in Vrigstad right now. Off: you choose the hour.',
  group: SETTING_GROUPS.TIME,
  default: true,
  needsReload: false,
} as const satisfies SettingDef;

// a switch for each of the minimap's layers (minimap-layers.ts), `minimap-<layer>`, so a new layer is one entry there
type LayerSetting<L> = L extends MinimapLayer
  ? {
      readonly id: `minimap-${L['id']}`;
      readonly kind: typeof SettingKind.TOGGLE;
      readonly label: L['label'];
      readonly help: L['help'];
      readonly group: typeof SETTING_GROUPS.MINIMAP;
      readonly default: L['shownByDefault'];
      readonly needsReload: false;
    }
  : never;
/** The switch that shows or hides one of the minimap's layers. */
export type MinimapLayerSetting = LayerSetting<MinimapLayer>;
type LayerKey = keyof typeof MinimapLayer;
const layerSetting = <L extends MinimapLayer>(layer: L) =>
  ({
    id: `minimap-${layer.id}`,
    kind: SettingKind.TOGGLE,
    label: layer.label,
    help: layer.help,
    group: SETTING_GROUPS.MINIMAP,
    default: layer.shownByDefault,
    needsReload: false, // the HUD reads them every frame
  }) as LayerSetting<L>;
const MINIMAP_SETTINGS = Object.fromEntries(
  Object.entries(MinimapLayer).map(([key, layer]) => [`MINIMAP_${key}`, layerSetting(layer)]),
) as { readonly [K in LayerKey as `MINIMAP_${K}`]: LayerSetting<(typeof MinimapLayer)[K]> };

/** Every setting there is, in the order the menu shows them. */
export const SETTINGS = {
  LOOK_SPEED: {
    id: 'look-speed',
    kind: SettingKind.RANGE,
    label: 'Look speed',
    help: 'How fast the mouse, or a drag, turns the camera.',
    group: SETTING_GROUPS.CONTROLS,
    default: 1, // × the speed the camera was tuned for
    min: 0.25,
    max: 3,
    step: 0.05,
    needsReload: false,
  },
  INVERT_LOOK: {
    id: 'invert-look',
    kind: SettingKind.TOGGLE,
    label: 'Invert look up/down',
    help: 'Moving the mouse or a finger up looks down, as in a flight game.',
    group: SETTING_GROUPS.CONTROLS,
    default: false,
    needsReload: false,
  },
  FLY_WITH_MOUSE: {
    id: 'fly-with-mouse',
    kind: SettingKind.TOGGLE,
    label: 'Fly with the mouse',
    help: 'Flying the RC plane with a mouse, it points where to go and the plane turns after it. Off: the mouse looks around the plane, and the keys fly it.',
    group: SETTING_GROUPS.CONTROLS,
    default: true,
    needsReload: false,
  },
  INVERT_CLIMB: {
    id: 'invert-climb',
    kind: SettingKind.TOGGLE,
    label: 'Invert the climb',
    help: 'Flying the RC plane by keys or the joystick, up dives and down climbs, as on a real RC stick.',
    group: SETTING_GROUPS.CONTROLS,
    default: false,
    needsReload: false,
  },
  RC_ALTIMETER: {
    id: 'rc-altimeter',
    kind: SettingKind.TOGGLE,
    label: 'RC altimeter',
    help: 'Flying the RC plane or helicopter, a height scale above the speed: a line with the height rises and falls with the toy, and its ceiling is marked. The speed plate shows the height either way.',
    group: SETTING_GROUPS.CONTROLS,
    default: false,
    needsReload: false,
  },
  CEL_SHADED,
  OUTLINES: {
    id: 'outlines',
    kind: SettingKind.TOGGLE,
    label: 'Outlines',
    help: 'Ink lines along the edges of houses, cars and people, in the cel-shaded style.',
    group: SETTING_GROUPS.GRAPHICS,
    default: true,
    needsReload: false,
    requires: CEL_SHADED, // the ink is the cel-shaded style's
  },
  EFFECT_GLOW: {
    id: 'effect-glow',
    kind: SettingKind.TOGGLE,
    label: 'Spark and fire glow',
    help: "A soft light round the drift sparks, the boost fire, a shot's muzzle flash and the bass wave, and its pool on the road, strongest in the dark. Off: the same effects without it, a little lighter to draw.",
    group: SETTING_GROUPS.GRAPHICS,
    default: true,
    needsReload: false, // read every frame
  },
  GRAIN,
  GRAIN_AMOUNT: {
    id: 'grain-amount',
    kind: SettingKind.RANGE,
    label: 'Grain amount',
    help: 'How strong the film grain is, from barely there to heavy.',
    group: SETTING_GROUPS.GRAPHICS,
    default: 0.25, // × full strength: barely there, to tie the picture together rather than show as grain; halved from
    // 0.5, which still read as grain. #2175 found 0.3 moved a pixel by about one level of brightness out of 255
    min: 0.2, // the faintest the slider offers: on mid-grey it still moves over half the pixels, by up to 3 levels out of 255
    max: 1,
    step: 0.05,
    format: amount => `${Math.round(amount * 100)}%`,
    needsReload: false,
    requires: GRAIN,
  },
  FORCE_WEBGL2: {
    id: 'force-webgl2',
    kind: SettingKind.TOGGLE,
    label: 'Force WebGL 2',
    help: 'Draw on the WebGL 2 fallback instead of WebGPU. Try it if the About panel says WebGPU and the game flickers, shows black or looks garbled.',
    group: SETTING_GROUPS.GRAPHICS,
    default: false,
    needsReload: true, // the renderer is made once, as the page loads
  },
  LIMIT_FPS: {
    id: 'limit-fps',
    kind: SettingKind.TOGGLE,
    label: 'Limit to 30 fps',
    help: 'Draw half as often on a 60 Hz screen, for a phone or laptop that runs hot or drains fast. The game runs as fast as before.',
    group: SETTING_GROUPS.GRAPHICS,
    default: false,
    needsReload: false,
  },
  HANDWRITING: {
    id: 'handwriting',
    kind: SettingKind.TOGGLE,
    label: 'Handwriting',
    help: 'Notes people in the village pin up show in their own hand when you read them. Off: in print, easier to read.',
    group: SETTING_GROUPS.GRAPHICS,
    default: true,
    needsReload: false, // read each time a note opens
  },
  SOUND,
  VOLUME: {
    id: 'volume',
    kind: SettingKind.RANGE,
    label: 'Volume',
    help: 'How loud the game is, under your device’s own volume.',
    group: SETTING_GROUPS.SOUND,
    default: 0.7, // × full volume: room above it for someone on quiet speakers
    min: 0,
    max: 1,
    step: 0.05,
    needsReload: false,
    requires: SOUND,
  },
  MUSIC: {
    id: 'music',
    kind: SettingKind.RANGE,
    label: 'Music',
    help: 'How loud the music is, beside everything else you hear.',
    group: SETTING_GROUPS.SOUND,
    default: 0.6, // × the music bus: under the game's own sounds, which tell you what happens
    min: 0,
    max: 1,
    step: 0.05,
    needsReload: false,
    requires: SOUND,
  },
  SWEDISH_TIME,
  // the hour and whether the clock runs are what the game's clock has: the game writes them as they change (track), so
  // the menu shows the clock as it is and the next visit starts where this one left off
  HOUR: {
    id: 'hour',
    kind: SettingKind.RANGE,
    label: 'Hour',
    help: 'Drag to the time of day you want. The day goes on from there unless the clock is held.',
    group: SETTING_GROUPS.TIME,
    default: 12,
    min: 0,
    max: DAY_H,
    step: 0.25, // a quarter of an hour
    format: hour => clockText(Math.min(hour, LAST_HOUR)), // 24 sets the clock a minute before midnight, so it says so
    needsReload: false,
    unless: SWEDISH_TIME,
  },
  CLOCK_RUNS: {
    id: 'clock-runs',
    kind: SettingKind.TOGGLE,
    label: 'Clock runs',
    help: 'The day goes on at its real pace. Off: the sun stays at the hour above.',
    group: SETTING_GROUPS.TIME,
    default: true,
    needsReload: false,
    unless: SWEDISH_TIME,
  },
  MINIMAP_ZOOM: {
    id: 'minimap-zoom',
    kind: SettingKind.RANGE,
    label: 'Minimap zoom',
    help: 'How close the minimap shows the village round you. The + and − on its ring change it too, and so do the + and − keys.',
    group: SETTING_GROUPS.MINIMAP,
    default: 1, // × the minimap's own scale, about 210 m round you; 2 shows half as far, 0.5 twice as far
    min: 0.5,
    max: 2,
    step: 0.25,
    format: zoom => `${zoom}×`,
    needsReload: false, // the HUD reads it every frame
  },
  ...MINIMAP_SETTINGS,
  TEXT_SIZE: {
    id: 'text-size',
    kind: SettingKind.RANGE,
    label: 'Text size',
    help: 'Makes what people say over their heads larger.', // the whole HUD's text follows later (#343), under this id
    group: SETTING_GROUPS.ACCESSIBILITY,
    default: 1, // × the text's own size: never smaller, so nothing falls under 12 px
    min: 1,
    max: 2, // twice, as WCAG asks of text that can be resized (1.4.4)
    step: 0.25,
    format: scale => `${Math.round(scale * 100)}%`,
    needsReload: false,
  },
} as const satisfies Record<string, SettingDef>;

export type Setting = (typeof SETTINGS)[keyof typeof SETTINGS];

/** The switch for a layer of the minimap. */
export const minimapSetting = (layer: MinimapLayer): MinimapLayerSetting =>
  byId(`minimap-${layer.id}`) as MinimapLayerSetting;

/** The settings to show the player, in the menu's order: all but those of a lab experiment that is off. */
export const shownSettings = (isLabOn: (id: LabId) => boolean): Setting[] =>
  Object.values(SETTINGS).filter((s: SettingDef) => !s.lab || isLabOn(s.lab)) as Setting[];

type SettingId = Setting['id'];
/** What a setting holds: a number for a slider, on or off for a switch. */
export type SettingValue<S extends SettingDef> = S extends RangeDef ? number : boolean;
type Values = { [S in Setting as S['id']]: SettingValue<S> };

/** Where the values are saved: one entry, versioned, so a later change of shape can read or drop an old one. */
export const SETTINGS_KEY = 'vrigstad-joyride.settings';
const VERSION = 1;
/** Where the first pause menu (#521) saved look speed and invert, before this store: read once nothing is saved here. */
export const LEGACY_SETTINGS_KEY = 'joyride.settings';

/** What the store needs of localStorage, so a test can pass a stub. */
export type SettingsStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The page's address, as the store reads and keeps it: the query string now, and a way to write a new one without loading the page again. */
export interface SettingsAddress {
  search(): string;
  replace(search: string): void;
}

/** A value as the address and the console write it: on or off for a switch, the number for a slider. */
export function wordOf(value: boolean | number): string {
  return typeof value === 'boolean' ? (value ? 'on' : 'off') : String(value);
}

// a value as the address gives it, read as the console reads one (on, off, yes, 1, … and numbers with either decimal
// mark), a slider's held inside its range; undefined for a word the setting can't use, which the address then leaves out
function fromWord(setting: SettingDef, word: string): boolean | number | undefined {
  try {
    return setting.kind === SettingKind.TOGGLE
      ? toggle(setting.id).parse(word)
      : accept(setting, num(setting.id).parse(word));
  } catch {
    return undefined;
  }
}

/**
 * The settings' values: read from `storage` once, saved there on every change. A value it can't read (no storage,
 * a broken or older entry, an unknown setting, a number out of range) falls back to the default or is held inside
 * the range, and a failed save only warns: settings never stop the game.
 */
export class Settings {
  private readonly values = $state<Values>(defaults());
  // whether this player's system asks for high contrast, which starts the film grain off
  private readonly highContrast: boolean;
  // what is saved: the values, but for any the address gave for this visit, which keep what was saved before
  private readonly saved: Values;
  // what each value was when the page loaded, which is what the game built with
  private readonly loaded: Values;
  // why the game holds a group's settings for now, by group id (a guest in a room doesn't set the time of day): state, so
  // the menu draws again when the game adds one, and each reads what it depends on, such as the room's
  private holds = $state.raw<Partial<Record<SettingGroupId, () => string | null>>>({});
  // a plain Map, not a SvelteMap: no one renders from it, the game only calls it
  private readonly listeners = new Map<SettingId, ((value: boolean | number) => void)[]>();

  constructor(
    private readonly storage: SettingsStorage | null,
    private readonly address: SettingsAddress | null = null,
    { highContrast = false } = {},
  ) {
    this.highContrast = highContrast;
    this.write(SETTINGS.GRAIN, this.defaultOf(SETTINGS.GRAIN));
    const { values, fromLegacy } = read(storage);
    for (const [id, value] of Object.entries(values)) {
      const setting = byId(id),
        valid = setting && accept(setting, value);
      if (setting && valid !== undefined) this.write(setting, valid);
    }
    this.saved = $state.snapshot(this.values);
    const given = new URLSearchParams(address?.search() ?? '');
    for (const setting of Object.values(SETTINGS)) {
      const word = given.get(setting.id),
        valid = word === null ? undefined : fromWord(setting, word);
      if (valid !== undefined) this.write(setting, valid);
    }
    this.loaded = $state.snapshot(this.values);
    if (fromLegacy) this.save({ dropLegacy: true }); // moved to this entry once, so the old one isn't read again
  }

  get<S extends Setting>(setting: S): SettingValue<S> {
    return this.values[setting.id] as SettingValue<S>;
  }

  /**
   * Sets a value, held inside a slider's range, saves it and tells whoever watches it. A value that can't be used is
   * dropped. One the address gives is written there too, so a reload keeps it.
   */
  set<S extends Setting>(setting: S, value: SettingValue<S>) {
    const valid = accept(setting, value);
    if (valid === undefined) return;
    // one the address gives can already show the value while another is saved: the player's choice is saved all the same
    const changed = this.values[setting.id] !== valid;
    if (!changed && this.saved[setting.id] === valid) return;
    this.write(setting, valid);
    (this.saved as Record<SettingId, boolean | number>)[setting.id] = valid;
    this.save();
    const search = this.address?.search() ?? '';
    if (new URLSearchParams(search).has(setting.id))
      this.address?.replace(withParam(search, setting.id, wordOf(valid)));
    if (changed) for (const listener of this.listeners.get(setting.id) ?? []) listener(valid);
  }

  /**
   * Shows a value the game moved by itself, such as the hour as the clock runs. No one watching is told, since the game
   * already has it. It is saved too, unless `save` is false (a link's time holds for its visit), the address gives
   * it, which holds for the visit as well, or the game holds its group: a guest's clock is the host's, and their next
   * visit on their own starts at their own hour.
   */
  track<S extends Setting>(setting: S, value: SettingValue<S>, { save = true } = {}) {
    const valid = accept(setting, value);
    if (valid === undefined) return;
    this.write(setting, valid);
    if (
      !save ||
      this.saved[setting.id] === valid ||
      this.heldWhy(setting.group) !== null ||
      new URLSearchParams(this.address?.search() ?? '').has(setting.id)
    )
      return;
    (this.saved as Record<SettingId, boolean | number>)[setting.id] = valid;
    this.save();
  }

  /** Holds a group's settings while `why` gives a reason: the menu disables them and says why. */
  hold(group: SettingGroup, why: () => string | null) {
    this.holds = { ...this.holds, [group.id]: why };
  }

  /** Why the game holds a group's settings now, for the player; null when it doesn't. */
  heldWhy(group: SettingGroup): string | null {
    return this.holds[group.id]?.() ?? null;
  }

  /**
   * Puts every setting back to its default, as `set` does each one, but for the groups the game holds, which it leaves
   * as they are, as a change from the menu or the console is refused there. Returns those groups, each with why.
   */
  reset(): { group: SettingGroup; why: string }[] {
    const held: { group: SettingGroup; why: string }[] = [];
    for (const group of Object.values(SETTING_GROUPS)) {
      const why = this.heldWhy(group);
      if (why !== null) held.push({ group, why });
    }
    for (const setting of Object.values(SETTINGS))
      if (!held.some(h => h.group === setting.group))
        this.set(setting, this.defaultOf(setting) as SettingValue<typeof setting>);
    return held;
  }

  /**
   * Whether a setting does anything: the game doesn't hold its group, the one it requires, if any, is on, and the one it
   * does nothing under, if any, is off, as the page has them.
   */
  isAvailable(setting: SettingDef): boolean {
    if (this.heldWhy(setting.group)) return false;
    return this.switchIs(setting.requires, true) && this.switchIs(setting.unless, false);
  }

  // whether a switch is `on`, as the page has it; true when there is none. One that waits for a reload is what the page
  // loaded with until then: the cel-shaded style switched off still draws its ink, so Outlines still works
  private switchIs(toggle: ToggleDef | undefined, on: boolean): boolean {
    if (!toggle) return true;
    const values = toggle.needsReload ? this.loaded : this.values;
    return values[toggle.id as SettingId] === on;
  }

  /** Calls `listener` with the new value whenever `setting` changes; for a setting the game can change while it runs. */
  watch<S extends Setting>(setting: S, listener: (value: SettingValue<S>) => void) {
    const list = this.listeners.get(setting.id) ?? [];
    list.push(listener as (value: boolean | number) => void); // the id it is kept under says which of the two it gets
    this.listeners.set(setting.id, list);
  }

  /** The settings that only apply on a reload and differ from what the page loaded with, in the menu's order. */
  get waitingForReload(): Setting[] {
    return Object.values(SETTINGS).filter(s => s.needsReload && this.values[s.id] !== this.loaded[s.id]);
  }

  /** Whether any setting waits for a reload. */
  get reloadPending(): boolean {
    return this.waitingForReload.length > 0;
  }

  private defaultOf(setting: Setting): boolean | number {
    return setting.id === SETTINGS.GRAIN.id && this.highContrast ? false : setting.default;
  }

  private write(setting: Setting, value: boolean | number) {
    (this.values as Record<SettingId, boolean | number>)[setting.id] = value;
  }

  private save({ dropLegacy = false } = {}) {
    try {
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify({ version: VERSION, values: this.saved }));
      if (dropLegacy) this.storage?.removeItem(LEGACY_SETTINGS_KEY); // only once its values are saved here
    } catch (err) {
      console.warn('Settings: not saved', err);
    }
  }
}

function defaults(): Values {
  return Object.fromEntries(Object.values(SETTINGS).map(s => [s.id, s.default])) as Values;
}

const byId = (id: string): Setting | undefined => Object.values(SETTINGS).find(s => s.id === id);

// the value as the setting can hold it: a slider's number inside its range, a switch's boolean; undefined for anything else
function accept(setting: SettingDef, value: unknown): boolean | number | undefined {
  if (setting.kind === SettingKind.TOGGLE) return typeof value === 'boolean' ? value : undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined; // not Number(): null or '' would read as 0
  return Math.min(setting.max, Math.max(setting.min, value));
}

// the saved values, by id: from an entry of this version, with the first pause menu's entry filling the ids it lacks
// (an entry saved before look speed moved here holds only the graphics); nothing from anything else. `fromLegacy`:
// the first pause menu's entry was read, so it can be moved here
function read(storage: SettingsStorage | null): { values: Record<string, unknown>; fromLegacy: boolean } {
  try {
    const saved = parse(storage?.getItem(SETTINGS_KEY)),
      legacy = parse(storage?.getItem(LEGACY_SETTINGS_KEY)),
      values = saved?.version === VERSION && saved.values && typeof saved.values === 'object' ? saved.values : null;
    // a later or broken shape: the defaults, rather than half of what it says, and neither entry is touched
    if (saved && !values) return { values: {}, fromLegacy: false };
    const old = legacy ? { [SETTINGS.LOOK_SPEED.id]: legacy.lookSpeed, [SETTINGS.INVERT_LOOK.id]: legacy.invertY } : {};
    return { values: { ...old, ...values }, fromLegacy: !!legacy };
  } catch {
    return { values: {}, fromLegacy: false }; // storage can be blocked (private modes, embeds): the defaults still work
  }
}

function parse(raw: string | null | undefined): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
