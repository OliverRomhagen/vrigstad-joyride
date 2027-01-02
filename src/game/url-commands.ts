// The console's way to the URL parameters (#218): `url` lists what `?` can switch, and `url clouds=clear time=18` loads
// the page again with them, since the game reads them once, at page load. As `lab` does (src/lab/lab-commands.ts), it
// keeps every other parameter as written and adds `at=`, so the page starts where you stand. No DOM here: the page hands
// in its query string, where you are and how to reload. docs/console.md.

import { LAB_EXPERIMENTS, withParam } from '#lab/flags';
import { CLOUD_COVERS, CloudQuality, CloudsSetting } from '#world/clouds';
import { GardensSetting } from '#world/gardens';
import { DetailLevel } from '#world/mesh/tree-models';
import { VegetationQuality } from '#world/mesh/vegetation-renderer';
import { PlaceSetting } from './audio/place';
import { SpaceSetting } from './audio/space';
import { MODES } from './built-in-macros';
import { LightsMode } from './car-lamps';
import { num } from './command-args';
import { type Commands, reloading, UsageError } from './commands';
import { CycleSetting, clockTime, DAY_H, SunraysSetting } from './day-cycle';
import { DebugView } from './debug-view';
import { TalkCommand } from './dialogue/talks';
import { SUBCOMMAND } from './macros';
import { MenuTab } from './menu-tab';
import { Connector, NetParam } from './net/connector-names';
import { TOY_HITS_PARAM, ToyHits } from './net/room-rules';
import { GPU_PARAM, GpuBackend } from './render/gpu-backend';
import { SETTINGS, SettingKind, wordOf } from './settings.svelte';
import { FilmLook } from './sim/film-grade';
import { GATEWAY_PARAM, GATEWAYS } from './sim/gateways';
import { WEAR_PARAM } from './sim/items';
import { LOADING_PARAM, LoadingScenario } from './sim/loading-scenarios';
import { CHARACTER_PARAM, PLAYABLE_ORDER } from './sim/playable';

export interface UrlCommandDeps {
  /** the page's query string now: `location.search` */
  search(): string;
  /** where you stand and look, as `?at=` reads it, so the page loads with you there again */
  at(): string;
  /** loads the page again with this query string, '' for none */
  reload(search: string): void;
  /** the ids `?vehicle=` takes */
  vehicleIds: readonly string[];
}

/** The parameters the url command treats specially, beyond listing them: by these names in the list and the checks. */
const ParamKey = { LAB: 'lab', AT: 'at', TIME: 'time' } as const;

/** A URL parameter the game reads, for `url`'s list and Tab: the values it takes (left out when free) and what it does. */
interface UrlParam {
  readonly key: string;
  readonly values?: readonly string[];
  /** takes several of its values at once, comma-separated */
  readonly takesSeveral?: boolean;
  /** reads a free value as the game will, as it goes in the address; throws a UsageError for one the game can't use */
  readonly parse?: (typed: string) => string;
  readonly help: string;
}

/**
 * What `?` can switch, read at page load in main.ts and the modules it names. Add one here when you add a parameter:
 * tests/unit/game/url-commands.test.ts fails on a parameter the code reads that isn't here.
 */
export function urlParams(vehicleIds: readonly string[]): readonly UrlParam[] {
  // `?time=` reads a plain number, the hour today that the clock starts at and runs on from; unread, it keeps Swedish time:
  // the hour is checked and written as the console's `time` takes it, so 16:30 is 16.5
  const hour = clockTime(ParamKey.TIME, 0, DAY_H);
  return [
    { key: 'dev', help: 'dev mode, with any value: this console, fps, tune' },
    { key: ParamKey.LAB, help: 'lab experiments, comma-separated: the lab command lists them' },
    { key: ParamKey.AT, help: 'start at x,z[,yaw[,pitch]]; coords gives yours' },
    {
      key: ParamKey.TIME,
      parse: w => hourValue(hour.parse(w)),
      help: 'the hour today the clock starts at, 0 to 24, in place of Swedish time now: 16.5 or 16:30',
    },
    { key: 'cycle', values: Object.values(CycleSetting), help: 'hold the clock' },
    { key: 'clouds', values: [...CLOUD_COVERS, ...Object.values(CloudsSetting)], help: 'cloud cover' },
    { key: 'cloudQuality', values: Object.values(CloudQuality), help: 'cloud detail' },
    { key: 'cloudSeed', help: 'which clouds: a whole number' },
    { key: 'cloudSoft', help: 'cloud softness, 0.3 to 3' },
    { key: 'wind', help: 'wind from degrees, in m/s: 250,7' },
    { key: 'sunrays', values: Object.values(SunraysSetting), help: 'no sunlight streaks or sun disc' },
    { key: 'grade', values: Object.values(FilmLook), help: 'colours the world like a film stock' },
    { key: 'lights', values: Object.values(LightsMode), help: 'car lamps lit by the hour, or always on or off' },
    {
      key: 'menu',
      values: Object.values(MenuTab),
      help: 'open the menu on a tab once Start is pressed (friends: multiplayer lab only)',
    },
    { key: 'veg', values: Object.values(VegetationQuality), help: 'how many town trees and how much greenery' },
    { key: 'gardens', values: Object.values(GardensSetting), help: 'no shrubs or flower beds round the houses' },
    // main.ts reads ?lod= as DetailLevel's names in lower case
    {
      key: 'lod',
      values: Object.keys(DetailLevel).map(k => k.toLowerCase()),
      help: 'one level of tree detail everywhere',
    },
    { key: 'dpr', help: 'with dev, the pixel ratio, 0.5 to 4: past the cap a phone gets' },
    { key: GPU_PARAM, values: [GpuBackend.WEBGL2], help: "draw on the WebGPU renderer's WebGL 2 fallback" },
    {
      key: 'debug',
      values: Object.values(DebugView),
      takesSeveral: true,
      help: 'tint by evidence, source or context, show coords, outline plots or record frame times (with dev); several with commas',
    },
    { key: 'vehicle', values: vehicleIds, help: 'the car parked at Torget' },
    { key: LOADING_PARAM, values: Object.values(LoadingScenario), help: 'play the load slow or failing, in dev mode' },
    { key: 'space', values: Object.values(SpaceSetting), help: 'no sound coming back off the houses' },
    {
      key: 'place',
      values: Object.values(PlaceSetting),
      help: 'sounds the same in both ears, or placed as a head hears them',
    },
    { key: 'tune', help: 'tunables, key:value,…: tune list has the keys' },
    { key: CHARACTER_PARAM, values: PLAYABLE_ORDER, help: 'who you play as, with ?lab=characters' },
    {
      key: WEAR_PARAM,
      help: 'items and their tiers, with ?lab=characters: raketen:3,dojorna:1,armbandet:2 (1–3; alone, 3)',
    },
    { key: 'seed', help: 'the trisslott seed: a whole number' },
    { key: 'capture', help: 'the camera hook the trailer rig uses, with any value' },
    // the multiplayer lab's (src/game/net/start.ts, the design in #1457)
    {
      key: NetParam.NET,
      values: Object.values(Connector),
      help: 'multiplayer lab: other tabs, a friend by invite codes, or everyone with the link through the relay',
    },
    {
      key: NetParam.ROOM,
      help: 'multiplayer lab: which tabs play together, a name; on the relay, the room from the link',
    },
    {
      key: NetParam.BUILD,
      help: 'multiplayer lab: on the relay, the build the link’s room is on; a page of another build won’t join it',
    },
    {
      key: NetParam.RELAY,
      help: 'multiplayer lab: a relay on this computer or the home network, as ws://localhost:8788',
    },
    { key: 'stun', help: 'multiplayer lab: the STUN server as host:port, or off' },
    {
      key: TOY_HITS_PARAM,
      values: Object.values(ToyHits),
      help: 'multiplayer lab, with rc: in a room you host, whether toy hits do damage or only paint',
    },
    { key: 'cmd', help: 'with dev, console lines to run once at Start, split on ;' },
    { key: 'mode', values: MODES, help: 'start in a mode, for any player: a showcase macro run at Start' },
    {
      key: GATEWAY_PARAM,
      values: GATEWAYS.map(g => g.id),
      help: "a lab gateway's reload: its way in runs once the lab's code is in, then it leaves the address",
    },
    // the pause menu's settings, under their ids: for this visit, not saved (src/game/settings.svelte.ts)
    ...Object.values(SETTINGS).map(s =>
      s.kind === SettingKind.TOGGLE
        ? { key: s.id, values: [wordOf(true), wordOf(false)], help: `setting: ${s.label.toLowerCase()}` }
        : {
            key: s.id,
            // the store drops a word it can't read, which would load the page again for nothing
            parse: (w: string) => String(num(s.id, { min: s.min, max: s.max }).parse(w)),
            help: `setting: ${s.label.toLowerCase()}, ${s.min} to ${s.max}`,
          },
    ),
  ];
}

/** A value as withParam writes it: encoded, but with the commas and colons that `at`, `wind` and `tune` use kept. */
const encoded = (value: string) => encodeURIComponent(value).replace(/%2C/gi, ',').replace(/%3A/gi, ':');

/** An hour as `?time=` gets it: a minute's worth of digits, so 16:20 is 16.3333, not 16.333333333333332. */
// rounded up, not to the nearest: the game reads the minute it is (floor), so 16:20 written as 16.3333 would start at 16:19
export const hourValue = (h: number) => String(Math.ceil(h * 1e4) / 1e4);

/** The ids in a `lab=` value that no experiment has: the game would drop them and load without them. */
const unknownLabIds = (value: string) =>
  value
    .split(',')
    .map(id => id.trim().toLowerCase())
    .filter(id => id && !LAB_EXPERIMENTS.some(e => e.id === id));

/** A query string as people read it: decoded, or as it is when it holds a `%` that isn't an escape. */
function readable(search: string): string {
  try {
    return decodeURIComponent(search);
  } catch {
    return search;
  }
}

/**
 * The commands a link's `?cmd=` lines may not run, by name, each with the subcommands that save (null: all of it): they
 * save in the player's browser, so what a link changed would outlast the visit. A setting for one visit is a URL parameter.
 */
const SAVES_IN_BROWSER = new Map<string, readonly string[] | null>([
  ['settings', null],
  ['macro', [SUBCOMMAND.ADD, SUBCOMMAND.REMOVE]],
  [TalkCommand.FORGET, null],
]);

/** Refuses a line from a link (source `url`) that would save in the player's browser: their settings, their own macros, or
 * what characters remember of them. */
export function refuseSavesFromLinks(commands: Pick<Commands, 'use'>): void {
  commands.use((call, next) => {
    const subcommands = call.source === 'url' ? SAVES_IN_BROWSER.get(call.name) : undefined;
    if (subcommands === undefined) return next();
    if (subcommands === null || subcommands.includes(call.args[0]?.toLowerCase() ?? ''))
      return `Not from a link: ${call.name} would save in this browser.`;
    return next();
  });
}

/** Adds `url`: alone it lists the parameters, with `key=value` words it loads the page again with them. */
export function registerUrlCommand(commands: Pick<Commands, 'register'>, deps: UrlCommandDeps): void {
  const params = urlParams(deps.vehicleIds);
  // by the key in lower case: Tab matches `cloudq` to cloudQuality, so typing it so is taken too
  const byKey = new Map(params.map(p => [p.key.toLowerCase(), p]));
  commands.register('url', {
    usage: '[key=value …]',
    help: 'set URL parameters and load the page again (key= removes one)',
    // in the order listed, not sorted: lights reads auto|on|off
    // every one is optional: the ones you leave out stay as they are
    params: params.map(({ key, values, help }) => ({
      name: key,
      optional: true,
      help,
      options: values && (() => values),
    })),
    details:
      'Alone, it lists them with what is set now. Parameters you leave out stay as they are, and at= is set to where you ' +
      'stand unless you give it. A value replaces the old one: lab=hello,rc sets the whole list. ' +
      'You start again where you stand, on foot: the car, your money and the stars are as at a new start.',
    examples: ['url', 'url clouds=clear time=18', 'url clouds= cycle=off'],
    // key=value for a parameter with set values, key= for a free one: Tab leaves no space after the =. A parameter
    // already on the line isn't offered again
    complete: (_index, before) => {
      const given = new Set(before.map(w => w.slice(0, w.indexOf('=')).toLowerCase()));
      return params
        .filter(p => !given.has(p.key.toLowerCase()))
        .flatMap(p => (p.values ? p.values.map(v => `${p.key}=${v}`) : [`${p.key}=`]));
    },
    run: words => {
      const now = deps.search();
      if (!words.length)
        return [
          now ? 'Now: ' + readable(now) : 'No URL parameters now.',
          ...params.map(p => `${p.key}=${p.values?.join('|') ?? '…'}: ${p.help}`),
        ].join('\n');
      let next = now;
      const keysGiven = new Set<string>();
      for (const word of words) {
        const eq = word.indexOf('=');
        if (eq < 1) throw new UsageError(`Not key=value: ${word}.`);
        const typedKey = word.slice(0, eq),
          param = byKey.get(typedKey.toLowerCase());
        // a typo would load the page again for nothing, in the key, in a value from a set or in a lab id
        if (!param) throw new UsageError(`No URL parameter called ${typedKey}. Type url for the list.`);
        const { key } = param,
          typed = word.slice(eq + 1),
          value = !typed ? '' : param.parse ? param.parse(typed) : param.values ? typed.toLowerCase() : typed;
        const picked = param.takesSeveral ? value.split(',') : [value];
        if (value && param.values && !picked.every(v => param.values?.includes(v)))
          throw new UsageError(`${key} takes ${param.values.join(', ')}, not ${typed}. ${key}= removes it.`);
        const unknown = key === ParamKey.LAB ? unknownLabIds(value) : [];
        if (unknown.length)
          throw new UsageError(`No lab experiment called ${unknown.join(', ')}. Type lab for the list.`);
        next = withParam(next, key, value ? encoded(value) : null);
        keysGiven.add(key);
      }
      if (!keysGiven.has(ParamKey.AT)) next = withParam(next, ParamKey.AT, deps.at());
      deps.reload(next);
      return reloading(`Loading the page again with ${next || 'no parameters'}…`);
    },
  });
}
