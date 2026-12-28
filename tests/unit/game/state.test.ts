import { describe, expect, it } from 'vitest';
import { newGameState, newPlayerGameState, newViewState } from '#game/state';

describe('newGameState', () => {
  it('starts before Start, on foot, with nothing taken and no timer running', () => {
    expect(newGameState()).toMatchObject({
      started: false,
      paused: false,
      inCar: false,
      onRoof: false,
      pcar: null,
      mount: null,
      lastCar: null,
      jumpQ: false,
      stolen: 0,
      inventory: { counts: {}, held: null, lastHeld: null }, // nothing owned, empty hands, nothing put away
      clockS: 0,
      titleCardT: 0, // no title card holds you
      titleCardShowT: 0, // and none is on screen
      ramCool: 0, // the first ram can give a star at once
    });
  });

  it('gives a fresh object each time, so one game never writes into another', () => {
    const a = newGameState();
    a.inventory.counts['cat-treat'] = 3;
    expect(newGameState().inventory.counts).toEqual({});
  });
});

describe('newPlayerGameState', () => {
  it('is what a game holds beside the world: the same fields newGameState starts a player with', () => {
    const { started, paused, clockS, ...player } = newGameState();
    expect({ started, paused, clockS }).toEqual({ started: false, paused: false, clockS: 0 });
    expect(newPlayerGameState()).toEqual(player);
  });

  it('makes a second player who shares nothing with the first', () => {
    const ann = newPlayerGameState(),
      bo = newPlayerGameState();
    ann.inCar = true;
    ann.stolen = 2;
    ann.inventory.counts['cat-treat'] = 3;
    expect(bo).toEqual(newPlayerGameState());
  });
});

describe('newViewState', () => {
  it('looks the way it is told, straight ahead, with the look-back timer already run out', () => {
    expect(newViewState(0.6, 0.34)).toEqual({ camYaw: 0.6, camPitch: 0.34, lookOff: 0, lookIdle: 9, zoom: 1 });
  });
});
