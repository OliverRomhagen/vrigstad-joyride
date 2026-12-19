// The characters' own movement numbers in the tunables registry (#217), so `?tune=` and the console change them while
// you play (#1527): the body's hop under `character.<id>.*`, and each item's moves under `item.<item>.*`, as an item
// isn't one character's (docs/plans/powers.md: the rocket is Conny's kit, the sneakers lillebror's). Pure: no DOM, no three.js.
import { HOP, RUN_MS } from '#game/player';
import { ROOF_PITCH } from '#world/buildings';
import { ROOF_STEP_M } from '#world/roofs';
import { CLOAK } from './cloak';
import { CONNY } from './conny';
import { STEP_S } from './fixed-step';
import { LILLEBROR } from './lillebror';
import type { Tunables } from './tunables';

/**
 * The fastest burst that still walks him up the steepest pitch: a step's rise up it stays within the roof's snap
 * (ROOF_STEP_M), or he drops under the roof and slides back to the eave. 3.2 times his run, against the 3 he bursts at.
 */
export const BURST_PACE_MAX = Math.floor((10 * ROOF_STEP_M) / (RUN_MS * ROOF_PITCH * STEP_S)) / 10;

/** Which items' labs are on, by the character whose kit it is: each one's numbers are registered only while played. */
export interface CharacterLabs {
  conny: boolean;
  lillebror: boolean;
  /** Armbandet, the bracelet: nobody wears it yet but in ?lab=powers */
  cloak: boolean;
}

/** Adds every character's movement numbers to the registry. */
export function registerCharacterTunables(t: Tunables, labs: CharacterLabs): void {
  t.addFields('character.box-person', HOP, {
    jumpMs: { name: 'jump-speed', unit: 'm/s', min: 0, max: 30, help: 'how fast you leave the ground on a jump' },
    gravityMs2: { name: 'gravity', unit: 'm/s²', min: 1, max: 50, help: 'how fast you fall' },
  });
  if (labs.lillebror)
    t.addFields('item.dojorna', LILLEBROR, {
      BURST_K: {
        name: 'burst-pace',
        unit: '×',
        min: 1,
        max: BURST_PACE_MAX,
        help: 'how many times his run a burst is (Jump while running)',
      },
      BURST_S: { name: 'burst-time', unit: 's', min: 0.1, max: 5, help: 'how long a burst lasts' },
      CHARGES: { name: 'charges', unit: 'bursts', min: 1, max: 9, help: 'how many bursts he can make in a row' },
      RECHARGE_S: { name: 'recharge-time', unit: 's', min: 0.1, max: 60, help: 'how long a burst takes to come back' },
      PUSH_MIN: {
        name: 'burst-push',
        unit: 'share',
        min: 0,
        max: 1,
        help: 'how far the stick must push for a run to burst from',
      },
      WALL_RUN_M: {
        name: 'wall-run-height',
        unit: 'm',
        min: 0,
        max: 30,
        help: 'how high a burst runs him up a wall: past a lower top, back down a higher one',
      },
      WALL_RUN_MIN_M: {
        name: 'wall-run-lowest',
        unit: 'm',
        min: 0,
        max: 10,
        help: 'below this, a wall is a step he stops at',
      },
      WALL_RUN_FACING: {
        name: 'wall-run-facing',
        unit: 'cos',
        min: 0,
        max: 1,
        help: 'how straight at a wall he must run to run up it: 1 head-on only',
      },
      WALL_RUN_LATE_S: {
        name: 'wall-run-late',
        unit: 's',
        min: 0,
        max: 2,
        help: 'how soon after a burst ends a wall still runs him up it',
      },
      WALL_PAST_S: {
        name: 'wall-past-burst',
        unit: 's',
        min: 0,
        max: 3,
        help: 'how long his burst picks up again at least, once past a wall’s top',
      },
      DECOY_S: {
        name: 'afterimage-time',
        unit: 's',
        min: 0,
        max: 20,
        help: 'how long the police chase the afterimage a burst leaves, instead of him',
      },
      WALL_SLIDE_MS: {
        name: 'wall-slide-speed',
        unit: 'm/s',
        min: 0.1,
        max: 30,
        help: 'how fast he slides down a wall too high to run past',
      },
    });
  if (labs.cloak)
    t.addFields('item.armbandet', CLOAK, {
      INVISIBLE_S: {
        name: 'invisible-time',
        unit: 's',
        min: 0.5,
        max: 30,
        help: 'how long nobody sees you once you vanish',
      },
      RECHARGE_S: {
        name: 'recharge-time',
        unit: 's',
        min: 1,
        max: 120,
        help: 'how long the next vanish takes to come back, once you are seen again',
      },
      QUICK_RECHARGE_K: {
        name: 'quick-recharge',
        unit: '×',
        min: 0.05,
        max: 1,
        help: 'of the recharge time the top tier takes',
      },
    });
  if (!labs.conny) return;
  t.addFields('item.raketen', CONNY, {
    GRAVITY_MS2: { name: 'gravity', unit: 'm/s²', min: 1, max: 50, help: 'how fast Conny falls' },
    JUMP_MS: { name: 'jump-speed', unit: 'm/s', min: 0, max: 30, help: 'how fast he leaves the ground on a jump' },
    BOOST_MS: {
      name: 'boost-speed',
      unit: 'm/s',
      min: 0,
      max: 40,
      help: 'how fast a fart in the air sends him up (Jump in the air)',
    },
    BOOST_GAS: { name: 'boost-gas', unit: 'share', min: 0, max: 1, help: 'of the gas meter a boost takes' },
    HOVER_MS2: {
      name: 'hover-push',
      unit: 'm/s²',
      min: 0,
      max: 100,
      help: 'how hard a hover pushes up (Jump held in the air), gravity included',
    },
    HOVER_RISE_MS: {
      name: 'hover-rise',
      unit: 'm/s',
      min: -10,
      max: 10,
      help: 'how fast a hover lifts him at most; below 0 a slow sink',
    },
    HOVER_GAS_S: {
      name: 'hover-gas',
      unit: 'share/s',
      min: 0,
      max: 5,
      help: 'of the gas meter a hover takes a second',
    },
    REFILL_S: {
      name: 'refill',
      unit: 'share/s',
      min: 0,
      max: 10,
      help: 'of the gas meter that fills a second while he stands on something',
    },
    SLAM_MS: {
      name: 'slam-speed',
      unit: 'm/s',
      min: 0,
      max: 60,
      help: 'how fast a slam (Use in the air) sends him down',
    },
    SLAM_GRAVITY_K: { name: 'slam-gravity', unit: '×', min: 1, max: 10, help: 'how much harder he falls in a slam' },
    SLAM_R_M: { name: 'slam-reach', unit: 'm', min: 0, max: 20, help: 'how far round him a slam reaches' },
    SLAM_MIN_M: {
      name: 'slam-height',
      unit: 'm',
      min: 0,
      max: 20,
      help: 'how high over what he stands on he must be for Use to slam',
    },
  });
}
