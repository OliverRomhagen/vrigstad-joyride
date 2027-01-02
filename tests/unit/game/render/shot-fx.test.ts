import { describe, expect, it } from 'vitest';
import { FlashGate, trailDots } from '#game/render/shot-fx';

describe('FlashGate', () => {
  it("lets each shooter flash once a step, so a fast gun's flashes don't pile up", () => {
    const gate = new FlashGate(),
      you = {};
    expect(gate.pass(you, 7)).toBe(true);
    expect(gate.pass(you, 7)).toBe(false);
    expect(gate.pass(you, 8)).toBe(true);
  });

  it("keeps two shooters' flashes in one step apart, so neither takes the other's place", () => {
    const gate = new FlashGate(),
      you = {},
      bassBox = {};
    expect(gate.pass(you, 3)).toBe(true);
    expect(gate.pass(bassBox, 3)).toBe(true);
    expect(gate.pass(you, 3)).toBe(false);
  });
});

describe('trailDots', () => {
  it('drops one ball every half metre of a homing pea’s stretch', () => {
    expect(trailDots(0.5)).toBe(1);
    expect(trailDots(1.6)).toBe(3);
  });

  it('drops at least one on a short stretch, so a fast frame still leaves a trail', () => {
    expect(trailDots(0.1)).toBe(1);
    expect(trailDots(0)).toBe(1);
  });

  it('drops no more than six on a long one, however slow the frame', () => {
    expect(trailDots(40)).toBe(6);
  });
});
