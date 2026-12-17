// The characters' own movement numbers in the tunables registry (#217), one entry each under `character.<id>.*`, so
// `?tune=` and the console change them while you play (#1527). The box person's hop first; each character who moves in
// a way of their own adds theirs here, as each car type does in car-tunables.ts. Pure: no DOM, no three.js.
import { HOP } from '#game/player';
import { CONNY } from './conny';
import type { Tunables } from './tunables';

/** Adds every character's movement numbers to the registry; Conny's only while `?lab=conny` plays him. */
export function registerCharacterTunables(t: Tunables, conny: boolean): void {
  t.addFields('character.box-person', HOP, {
    jumpMs: { name: 'jump-speed', unit: 'm/s', min: 0, max: 30, help: 'how fast you leave the ground on a jump' },
    gravityMs2: { name: 'gravity', unit: 'm/s²', min: 1, max: 50, help: 'how fast you fall' },
  });
  if (!conny) return;
  t.addFields('character.conny', CONNY, {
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
