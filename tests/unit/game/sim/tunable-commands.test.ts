import { describe, expect, it } from 'vitest';
import { Commands } from '../../../../src/game/commands';
import { registerCarTunables } from '../../../../src/game/sim/car-tunables';
import { registerTunableCommands } from '../../../../src/game/sim/tunable-commands';
import { Tunables } from '../../../../src/game/sim/tunables';

/** The console over two small objects, built by hand so each value can be worked out. */
function console_() {
  const car = { SPEED: 10, GRIP: 2 },
    cat = { NAPS: 3 };
  const t = new Tunables();
  t.addFields('car', car, {
    SPEED: { name: 'top-speed', unit: 'm/s', min: 1, max: 50, help: 'top speed' },
    GRIP: { name: 'grip', unit: '1/s', min: 0, max: 5, help: 'grip' },
  });
  t.addFields('cat', cat, { NAPS: { name: 'naps', unit: 'per hour', min: 0, max: 10, help: 'how often it sleeps' } });
  const c = new Commands();
  registerTunableCommands(c, t);
  return { car, cat, c };
}

describe('tunable commands', () => {
  it('tune panel opens the page panel only when the page gives one', () => {
    const t = new Tunables();
    const c = new Commands();
    let opened = 0;
    registerTunableCommands(c, t, () => {
      opened++;
      return 'open';
    });
    expect(c.run('tune panel')).toBe('open');
    expect(opened).toBe(1);
    const bare = new Commands();
    registerTunableCommands(bare, t);
    expect(bare.run('tune panel')).toContain('No subcommand called panel');
  });

  it('sets a number, says what it was, and reads a decimal comma', () => {
    const { car, c } = console_();
    expect(c.run('tune set car.grip 4')).toBe('car.grip = 4 1/s (was 2)');
    expect(c.run('tune set car.top-speed 12,5')).toBe('car.top-speed = 12.5 m/s (was 10)');
    expect(car).toEqual({ SPEED: 12.5, GRIP: 4 });
  });

  it('refuses a value out of range, or an unknown tunable, and changes nothing', () => {
    const { car, c } = console_();
    expect(c.run('tune set car.grip 6')).toBe('car.grip is from 0 to 5 1/s. Usage: tune set <tunable> <value>');
    expect(c.run('tune set car.wings 1')).toBe(
      'No tunable called car.wings. Pick one of: car.grip, car.top-speed, cat.naps. Usage: tune set <tunable> <value>',
    );
    expect(c.run('tune set car.grip x')).toBe('value is a number. Usage: tune set <tunable> <value>');
    expect(car.GRIP).toBe(2);
  });

  it('gets a number with its help, default and range', () => {
    const { c } = console_();
    c.run('tune set car.grip 4');
    expect(c.run('tune get car.grip')).toBe('car.grip = 4 1/s: grip\nDefault 2, from 0 to 5 1/s.');
  });

  it('lists the groups, or the numbers under a prefix, and shows the default of a changed one', () => {
    const { c } = console_();
    c.run('tune set car.grip 4');
    expect(c.run('tune list')).toBe('car: 2 numbers, 1 changed\ncat: 1 number');
    expect(c.run('tune list car')).toBe('car.grip = 4 1/s (default 2)\ncar.top-speed = 10 m/s');
    expect(c.run('tune list car.')).toBe(c.run('tune list car'));
    expect(c.run('tune list car.grip')).toBe('car.grip = 4 1/s (default 2)');
    expect(c.run('tune list ca')).toBe('No tunable starts with ca. Usage: tune list [prefix]');
  });

  it('resets one number or all of them', () => {
    const { car, cat, c } = console_();
    c.run('tune set car.grip 4');
    c.run('tune set cat.naps 9');
    expect(c.run('tune reset car.grip')).toBe('car.grip = 2 1/s');
    expect(cat.NAPS).toBe(9);
    expect(c.run('tune reset')).toBe('Every tunable is back to its default (1 had changed).');
    expect(car).toEqual({ SPEED: 10, GRIP: 2 });
    expect(cat.NAPS).toBe(3);
  });

  it('completes the keys, and the prefixes for list', () => {
    const { c } = console_();
    expect(c.complete('tune set car.')).toEqual(['car.grip', 'car.top-speed']);
    expect(c.complete('tune get c')).toEqual(['car.grip', 'car.top-speed', 'cat.naps']);
    expect(c.complete('tune list c')).toEqual(['car', 'car.grip', 'car.top-speed', 'cat', 'cat.naps']);
    expect(c.complete('tune set car.grip ')).toEqual([]);
  });

  it('registers over the cars’ real tunables', () => {
    const t = new Tunables();
    registerCarTunables(t);
    const c = new Commands();
    registerTunableCommands(c, t);
    expect(c.run('tune get vehicle.volvo.top-speed')).toMatch(/^vehicle\.volvo\.top-speed = [\d.]+ m\/s: /);
    expect(c.run('tune list steering').split('\n')).toHaveLength(2);
  });

  it('shows a typed value in full, without float noise', () => {
    const { c } = console_();
    expect(c.run('tune set car.grip 1.0000001')).toBe('car.grip = 1.0000001 1/s (was 2)');
    expect(c.run('tune set car.grip 0.1')).toBe('car.grip = 0.1 1/s (was 1.0000001)');
  });

  it('marks a number with its own reset as changed once set, even to its default', () => {
    const t = new Tunables();
    let response = 0.2;
    t.add(
      'car.response',
      { unit: 's', min: 0, max: 1, help: 'response' },
      () => response,
      v => (response = v),
      () => (response = 0.2),
    );
    const c = new Commands();
    registerTunableCommands(c, t);
    c.run('tune set car.response 0.2');
    expect(c.run('tune list')).toBe('car: 1 number, 1 changed');
    expect(c.run('tune list car')).toBe('car.response = 0.2 s (default 0.2)');
    c.run('tune reset car.response');
    expect(c.run('tune list')).toBe('car: 1 number');
  });
});
