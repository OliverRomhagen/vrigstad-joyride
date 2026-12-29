// The game's shared state, as plain data that modules read and write (#294): what used to be module-level lets in src/game/main.ts.
// Two objects, so #49 can split them: GameState is the game itself, ViewState only how you look at it (the camera).
// GameState is two types, WorldState and PlayerGameState, so a second player is a second PlayerGameState (#723).
import type { Car } from './cars';
import { type Inventory, newInventory } from './sim/inventory';
import type { Rideable } from './sim/riding';

/** The world's own state: one per game, however many players are in it (#723). */
export interface WorldState {
  started: boolean; // Start was pressed
  paused: boolean; // the pause menu is open: the frames draw, nothing moves
  clockS: number; // the game's time (s): the fixed steps run since the page loaded, so it stops while paused. For cool-downs and timers
}

/** One player's own state: a second player is a second one of these (#723). Their wanted level is their `Wanted` (police.ts). */
export interface PlayerGameState {
  inCar: boolean; // in a car, for car-only code; whether you are on foot is `!ride`, which a horse (#97) sets too
  onRoof: boolean; // on foot up on a roof at least OUT_OF_REACH_M high, or in the air off one until you land (#1526): E reaches nothing below, and the police wait under you
  pcar: Car | null; // the car you drive, while inCar
  ride: Rideable | null; // what you ride (sim/riding.ts), null on foot: code every kind shares reads it (on foot or not, where you are). In a car it is pcar, set and cleared with it; car-only code reads pcar
  lastCar: Car | null; // the car you last got out of: kept where it stands, however far you go (#70)
  jumpQ: boolean; // set by a fresh Space / Jump press on foot, used up by the next frame: a held key (braking, then getting out) never jumps, a tap between frames isn't lost
  stolen: number; // cars stolen, each counted the first time you take it
  ramCool: number; // s until ramming a police car can give another star
  titleCardT: number; // s the title card (Gripen!, Däckad!) still holds you still: at most TITLE_CARD_S
  titleCardShowT: number; // s it stays on screen: longer than titleCardT when it has a long line to read
  inventory: Inventory; // what you own and hold: cat treats and weapons (src/game/sim/inventory.ts); never replaced, as the weapons keep it
}

/** The single-player game: the world and its one player in one flat object, so modules keep reading `game.ride`. Take a `Pick` of it, as they do. */
export type GameState = WorldState & PlayerGameState;

/** s a title card holds you still; a card with more to read stays on screen after, without the tint and its title. */
export const TITLE_CARD_S = 3;

export const newPlayerGameState = (): PlayerGameState => ({
  inCar: false,
  onRoof: false,
  pcar: null,
  ride: null,
  lastCar: null,
  jumpQ: false,
  stolen: 0,
  ramCool: 0,
  titleCardT: 0,
  titleCardShowT: 0,
  inventory: newInventory(),
});

export const newGameState = (): GameState => ({ started: false, paused: false, clockS: 0, ...newPlayerGameState() });

export interface ViewState {
  camYaw: number; // radians
  camPitch: number; // radians above the horizon
  lookOff: number; // radians: in a car, how far you have looked away from straight ahead
  lookIdle: number; // s since you last looked around in a car; the view swings back ahead after a while
  zoom: number; // times the normal camera distance (#208): above 1 is further out
}

export const newViewState = (camYaw: number, camPitch: number): ViewState => ({
  camYaw,
  camPitch,
  lookOff: 0,
  lookIdle: 9,
  zoom: 1,
});
