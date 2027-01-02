import { describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import {
  clockText,
  DAWN_H,
  DAY_S,
  DUSK_H,
  gameMomentOf,
  hourOf,
  hudMinute,
  makeClock,
  makePace,
  makeRealClock,
  makeSky,
  NIGHT_S,
  pausedSkyMs,
  registerDayCommands,
  type Sky,
  START_H,
  setHour,
  setToUtc,
  skyAt,
  stepClock,
  sunOf,
  swedishUtcOffsetH,
  tickClock,
} from '#game/day-cycle';
import { STEP_S } from '#game/sim/fixed-step';
import { chorusAt } from '#game/sim/sounds/ambience';

const blank = (): Sky => ({ ...makeSky(), sun: 0, light: 0 });
const DT = 1 / 30;

describe('day clock', () => {
  it('starts inside the day', () => {
    expect(makeClock(2).hour).toBe(DAWN_H);
    expect(makeClock(23).hour).toBe(DUSK_H);
    expect(makeClock(Number.NaN).hour).toBe(START_H);
  });

  it('carries time past dusk and past the skip, so one long step lands where many short ones would', () => {
    const big = makeClock(DAWN_H);
    tickClock(big, DAY_S + NIGHT_S / 2);
    expect(big).toEqual({ hour: DUSK_H, night: 0.5 });
    tickClock(big, NIGHT_S / 2 + DAY_S / 4);
    expect(big.night).toBe(0);
    expect(big.hour).toBeCloseTo(DAWN_H + (DUSK_H - DAWN_H) / 4, 9);
  });

  it('runs from dawn to dusk in DAY_S, then skips the night in NIGHT_S', () => {
    const c = makeClock(DAWN_H);
    tickClock(c, DAY_S / 2);
    expect(c.hour).toBeCloseTo((DAWN_H + DUSK_H) / 2, 9);
    tickClock(c, DAY_S / 2);
    expect(c.hour).toBe(DUSK_H);
    tickClock(c, NIGHT_S / 2);
    expect(c.night).toBeCloseTo(0.5, 9);
    expect(c.hour).toBe(DUSK_H);
    tickClock(c, NIGHT_S / 2 + DT);
    expect(c.night).toBe(0);
    expect(c.hour).toBeCloseTo(DAWN_H + (DT * (DUSK_H - DAWN_H)) / DAY_S, 9); // the frame past the skip counts into the morning
  });
});

describe('the time it is', () => {
  it('shows an hour as 24-hour HH:MM, rounded down to the minute', () => {
    expect(clockText(DAWN_H)).toBe('05:00');
    expect(clockText(10.5)).toBe('10:30');
    expect(clockText(DUSK_H - 1 / 3600)).toBe('18:59');
    expect(clockText(24)).toBe('00:00');
  });

  it('runs on through midnight in the night skip, from dusk to dawn', () => {
    expect(hourOf({ hour: 12.25, night: 0 })).toBe(12.25);
    expect(hourOf({ hour: DUSK_H, night: 0.25 })).toBe(21.5);
    expect(hourOf({ hour: DUSK_H, night: 0.5 })).toBe(0);
    expect(hourOf({ hour: DUSK_H, night: 0.75 })).toBe(2.5);
    expect(hourOf({ hour: DUSK_H, night: 1 })).toBe(DAWN_H);
  });

  it('shows minutes by day and whole hours at night', () => {
    const shown = (hour: number, night: number) => clockText(hudMinute({ hour, night }) / 60);
    expect(shown(12.25, 0)).toBe('12:15');
    expect(shown(DUSK_H - 1 / 3600, 0)).toBe('18:59');
    expect(shown(DUSK_H, 0.25)).toBe('21:00');
    expect(shown(DUSK_H, 0.2 - 1e-12)).toBe('21:00'); // a hair short of the hour
    expect(shown(DUSK_H, 0.5)).toBe('00:00');
    expect(shown(DUSK_H, 0.99)).toBe('04:00');
    expect(shown(DUSK_H, 1)).toBe('05:00');
  });
});

describe('skyAt', () => {
  it('gives the midday look the game was tuned with', () => {
    const s = skyAt(makeClock(13), blank());
    expect(s.sun).toBeCloseTo(1, 2);
    expect(s.warm).toBeLessThan(0.01); // a few minutes off the peak, so a trace of the drift (#376)
    expect(s.light).toBe(1);
  });

  it('keeps changing through the middle of the day, from the 10:00 start to the peak and down again (#376)', () => {
    const at = (h: number) => skyAt(makeClock(h), blank());
    for (const [a, b] of [
      [10, 11],
      [11, 12],
      [15, 14],
      [16, 15],
    ]) {
      expect(at(a).warm - at(b).warm).toBeGreaterThan(0.004);
    }
    expect(at(10).warm).toBeLessThan(0.3); // the start is only a little warmer than midday
  });

  it('never holds the light still for 15 game minutes, midday included (#376)', () => {
    const at = (h: number) => skyAt(makeClock(h), blank());
    // within every 15 minutes something differs from its start, the window centred on the peak included: stepped by the
    // game minute, so which windows are tried doesn't hang on where the peak falls
    for (let h = DAWN_H; h + 0.25 <= DUSK_H; h += 1 / 60) {
      const a = at(h);
      let moved = 0;
      for (let k = 1; k <= 15; k++) {
        const b = at(h + k / 60);
        moved = Math.max(moved, Math.abs(b.warm - a.warm), Math.abs(b.light - a.light));
      }
      expect(moved).toBeGreaterThan(0.003);
    }
  });

  it('is warmer and weaker than midday at both ends of the day', () => {
    for (const h of [DAWN_H, DUSK_H]) {
      const s = skyAt(makeClock(h), blank());
      expect(s.warm).toBeGreaterThan(0.6);
      expect(s.sun).toBeLessThan(0.8);
    }
  });

  it('gives no direct sun halfway through the night skip', () => {
    expect(skyAt({ hour: DUSK_H, night: 0.5 }, blank()).sun).toBe(0);
  });

  it('never gets dark, never lights from below, and changes smoothly through a whole day and night', () => {
    const c = makeClock(DAWN_H),
      s = blank(),
      prev = { ...skyAt(c, s) };
    for (let t = 0; t < DAY_S + NIGHT_S + 1; t += DT) {
      tickClock(c, DT);
      skyAt(c, s);
      expect(s.light).toBeGreaterThan(0.4);
      expect(s.y).toBeGreaterThanOrEqual(0.1 - 1e-12);
      expect(Math.hypot(s.x, s.y, s.z)).toBeCloseTo(1, 9);
      for (const k of ['sun', 'warm', 'light'] as const) expect(Math.abs(s[k] - prev[k])).toBeLessThan(0.02);
      // the direction swings fastest past north in the night skip, where the sun gives no light
      expect(Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z)).toBeLessThan(0.05);
      Object.assign(prev, s);
    }
    expect(c.hour).toBeLessThan(DAWN_H + 0.1);
    // a whole day and night of steps, each with several expects: more than the default 5 s on a busy runner
  }, 30_000);
});

describe('setHour', () => {
  it('sets an hour today, out of any night, and keeps 24 inside today', () => {
    const c = makeRealClock(Date.UTC(2026, 6, 15, 10));
    c.night = 0.5;
    setHour(c, 19.25);
    expect(c).toMatchObject({ hour: 19.25, night: 0 });
    setHour(c, 24);
    expect(c.hour).toBeCloseTo(24 - 1 / 60, 9);
    setHour(c, -1);
    expect(c.hour).toBe(0);
  });
});

describe('the pace of the clock', () => {
  it('holds the time while it is not running, and says the time did not move', () => {
    const c = makeClock(12),
      pace = makePace(false);
    expect(stepClock(c, pace, DAY_S)).toBe(false);
    expect(c).toEqual({ hour: 12, night: 0 });
  });

  it('runs speed times faster: at 14×, the 14 hours of the day pass in DAY_S / 14, so one in DAY_S / 14 / 14', () => {
    const c = makeClock(DAWN_H),
      pace = makePace();
    pace.speed = 14;
    expect(stepClock(c, pace, DAY_S / 14 / 14)).toBe(true);
    expect(c.hour).toBeCloseTo(DAWN_H + 1, 9);
  });

  it('keeps time on the game’s fixed steps: a minute of steps through dusk lands where one minute-long tick does', () => {
    const stepped = makeClock(DUSK_H - 0.5),
      ticked = makeClock(DUSK_H - 0.5),
      pace = makePace();
    for (let n = 0; n < 60 / STEP_S; n++) stepClock(stepped, pace, STEP_S); // half an hour of day, the skip, and into the morning
    tickClock(ticked, 60);
    expect(ticked.hour).toBeGreaterThan(DAWN_H);
    expect(stepped.hour).toBeCloseTo(ticked.hour, 6);
    expect(stepped.night).toBeCloseTo(ticked.night, 6);
  });

  it('draws the sky behind the pause menu every 30 s at the normal pace, sooner on a faster clock, never more than once a second', () => {
    const pace = makePace();
    expect(pausedSkyMs(pace)).toBe(30_000);
    pace.speed = 10;
    expect(pausedSkyMs(pace)).toBe(3000);
    pace.speed = 200; // `time speed 200`: the sun visibly sets behind the menu
    expect(pausedSkyMs(pace)).toBe(1000);
  });
});

describe('the console time command', () => {
  const setup = (hour = 10) => {
    const commands = new Commands(),
      c = makeClock(hour),
      pace = makePace(),
      applyLight = vi.fn(),
      changed = vi.fn();
    registerDayCommands(commands, c, pace, applyLight, changed);
    return { commands, c, pace, applyLight, changed };
  };

  it('tells whoever shows the clock after each change, and not when it only says the time', () => {
    const { commands, changed } = setup();
    commands.run('time');
    expect(changed).not.toHaveBeenCalled();
    for (const line of ['time 16:30', 'time hold', 'time run', 'time speed 20']) {
      changed.mockClear();
      commands.run(line);
      expect(changed, line).toHaveBeenCalledOnce();
    }
  });

  it("refuses every change with the reason while the game holds the clock, passes a macro's over, and still says where it is", () => {
    const commands = new Commands(),
      c = makeRealClock(Date.UTC(2026, 6, 15, 8), 10),
      pace = makePace();
    let why: string | null = 'In a room, the host sets the time of day.';
    registerDayCommands(
      commands,
      c,
      pace,
      () => {},
      undefined,
      () => why,
    );
    for (const line of ['time 16:30', 'time night', 'time hold', 'time run', 'time speed 20', 'time real']) {
      const out = commands.execute(line);
      expect(out, line).toMatchObject({ ok: false, code: 'time-held', text: why });
    }
    expect(c.hour).toBe(10);
    expect(pace).toEqual(makePace());
    expect(commands.execute('time').ok).toBe(true);
    // a mode's macro, or a link, that starts with `time noon`: passed over as done, so its later lines still run
    for (const source of ['script', 'url'] as const) {
      const out = commands.execute('time noon', source);
      expect(out.ok, source).toBe(true);
      expect(out.text, source).toContain(why);
    }
    expect(c.hour).toBe(10);
    expect(commands.executeLines('time night; time speed 20', 'script').every(r => r.outcome.ok)).toBe(true);
    expect(pace).toEqual(makePace());
    why = null; // alone again
    expect(commands.execute('time 16:30').ok).toBe(true);
    expect(c.hour).toBe(16.5);
  });

  it('lists the times of day and the subcommands in the hint under the input', () => {
    const { commands } = setup();
    expect(commands.usageFor('time ')).toBe('time [hour|dawn|noon|dusk|night] | <hold|run|speed> …');
  });

  it('says where the clock is', () => {
    const { commands } = setup(16.5);
    expect(commands.run('time')).toBe('Time: 16:30, running at 1×.');
  });

  it('jumps to an hour written as 16.5, 16,5 or 16:30, and tells the light to follow', () => {
    for (const hour of ['16.5', '16,5', '16:30']) {
      const { commands, c, applyLight } = setup();
      expect(commands.run('time ' + hour)).toBe('Time: 16:30, running at 1×.');
      expect(c).toEqual({ hour: 16.5, night: 0 });
      expect(applyLight).toHaveBeenCalledOnce();
    }
  });

  it('jumps to dawn, noon and dusk, and to the middle of the night skip', () => {
    const { commands, c } = setup();
    commands.run('time dawn');
    expect(c).toEqual({ hour: DAWN_H, night: 0 });
    commands.run('time noon');
    expect(c.hour).toBe(12);
    commands.run('time DUSK');
    expect(c.hour).toBe(DUSK_H);
    expect(commands.run('time night')).toBe('Time: night, 50% through, running at 1×.');
    expect(c).toEqual({ hour: DUSK_H, night: 0.5 });
    commands.run('time 9'); // an hour leaves the night
    expect(c).toEqual({ hour: 9, night: 0 });
  });

  it('holds and runs the clock, without moving the time or touching the light', () => {
    const { commands, c, pace, applyLight } = setup();
    expect(commands.run('time hold')).toBe('Time: 10:00, held at 1×.');
    expect(pace.running).toBe(false);
    expect(stepClock(c, pace, 60)).toBe(false);
    expect(commands.run('time run')).toBe('Time: 10:00, running at 1×.');
    expect(pace.running).toBe(true);
    expect(applyLight).not.toHaveBeenCalled();
  });

  it('sets the speed, which holding keeps and shows', () => {
    const { commands, pace } = setup();
    expect(commands.run('time speed 20')).toBe('Time: 10:00, running at 20×.');
    expect(commands.run('time hold')).toBe('Time: 10:00, held at 20×.');
    expect(commands.run('time speed 3')).toBe('Time: 10:00, held at 3×.');
    commands.run('time run');
    expect(pace.speed).toBe(3);
  });

  it('takes the first and last hour of the day and the slowest and fastest speed', () => {
    const { commands, c, pace } = setup();
    expect(commands.run('time 5')).toBe('Time: 05:00, running at 1×.');
    expect(commands.run('time 19:00')).toBe('Time: 19:00, running at 1×.');
    expect(c.hour).toBe(DUSK_H);
    commands.run('time speed 0.1');
    expect(pace.speed).toBe(0.1);
    commands.run('time speed 200');
    expect(pace.speed).toBe(200);
  });

  it('shows the minute it is, not the nearest one', () => {
    const { commands } = setup();
    expect(commands.run('time 18.999')).toBe('Time: 18:59, running at 1×.');
  });

  it('refuses an hour outside the day, a speed out of range and extra words, and changes nothing', () => {
    const { commands, c, pace, applyLight } = setup();
    for (const line of ['time 3', 'time 4.99', 'time 19.01', 'time 19:01', 'time 25:00', 'time -6'])
      expect(commands.run(line), line).toMatch(
        /^hour is from 5 to 19\. Or one of: dawn, dusk, night, noon\. Or a subcommand: hold, run, speed\. Usage: time /,
      );
    for (const line of ['time lunch', 'time 16:60', 'time 16:5'])
      expect(commands.run(line), line).toMatch(
        /^hour is a number\. Or one of: dawn, dusk, night, noon\. Or a subcommand: hold, run, speed\. Usage: time /,
      );
    for (const line of ['time speed 0', 'time speed 0.09', 'time speed 200.01', 'time speed 500'])
      expect(commands.run(line), line).toBe('factor is from 0.1 to 200. Usage: time speed <factor>');
    expect(commands.run('time speed fast')).toBe('factor is a number. Usage: time speed <factor>');
    expect(commands.run('time speed')).toBe('factor is missing. Usage: time speed <factor>');
    expect(commands.run('time 12 13')).toMatch(/^Too many words\. Usage: time /);
    expect(commands.run('time speed 2 3')).toMatch(/^Too many words\. Usage: time /);
    expect(commands.run('time hold 5')).toBe('Too many words. Usage: time hold');
    expect(c).toEqual({ hour: 10, night: 0 });
    expect(pace).toEqual({ running: true, speed: 1 });
    expect(applyLight).not.toHaveBeenCalled();
  });

  it('completes its words with Tab', () => {
    const { commands } = setup();
    expect(commands.complete('time ')).toEqual(['dawn', 'dusk', 'hold', 'night', 'noon', 'run', 'speed']);
    expect(commands.complete('time n')).toEqual(['night', 'noon']);
    expect(commands.complete('time speed ')).toEqual([]);
  });
});

describe('the real clock (#1677)', () => {
  // 2026-12-18 19:30 UTC is 20:30 in Vrigstad, winter time
  const WINTER_EVENING = Date.UTC(2026, 11, 18, 19, 30);
  // 2026-07-15 10:00 UTC is 12:00, summer time
  const SUMMER_NOON = Date.UTC(2026, 6, 15, 10, 0);

  it("reaches the birds as the game's day and skip, so they never jump at a real dawn or dusk", () => {
    // a December day crowds the game's 14 hours into 7, so its dawn chorus rises about 0.03 a minute; a jump was 0.3 at once
    const MAX_STEP_PER_MIN = 0.05;
    for (const at of [WINTER_EVENING, SUMMER_NOON]) {
      const c = makeRealClock(at, 0);
      const m = { hour: 0, night: 0 };
      let last = chorusAt(gameMomentOf(c, m).hour, m.night);
      let sawNight = false,
        lastNight = m.night;
      for (let min = 1; min < 24 * 60; min++) {
        c.hour = min / 60;
        gameMomentOf(c, m);
        const now = chorusAt(m.hour, m.night);
        expect(Math.abs(now - last)).toBeLessThan(MAX_STEP_PER_MIN);
        last = now;
        // and the night's halves meet where the sun is lowest, which a summer night's clock midnight isn't
        if (m.night > 0 && lastNight > 0) expect(Math.abs(m.night - lastNight)).toBeLessThan(0.02);
        lastNight = m.night;
        if (m.night > 0) sawNight = true;
      }
      expect(sawNight).toBe(true);
    }
    const skip = makeClock(DUSK_H);
    skip.night = 0.3;
    expect(gameMomentOf(skip, { hour: 0, night: 0 })).toEqual({ hour: DUSK_H, night: 0.3 });
  });

  it('keeps Swedish winter and summer time, switching at 01:00 UTC on the last Sundays of March and October', () => {
    expect(swedishUtcOffsetH(WINTER_EVENING)).toBe(1);
    expect(swedishUtcOffsetH(SUMMER_NOON)).toBe(2);
    expect(swedishUtcOffsetH(Date.UTC(2026, 2, 29, 0, 59))).toBe(1);
    expect(swedishUtcOffsetH(Date.UTC(2026, 2, 29, 1, 0))).toBe(2);
    expect(swedishUtcOffsetH(Date.UTC(2026, 9, 25, 0, 59))).toBe(2);
    expect(swedishUtcOffsetH(Date.UTC(2026, 9, 25, 1, 0))).toBe(1);
  });

  it('shows the hour it is in Vrigstad, on its date', () => {
    const c = makeRealClock(WINTER_EVENING);
    expect(c.hour).toBeCloseTo(20.5, 9);
    expect(c.real).toEqual({ year: 2026, day: 352, utcOffsetH: 1 });
    expect(makeRealClock(SUMMER_NOON, 23).hour).toBe(23);
  });

  it('runs through the night into the next day and the next year, at one second a second', () => {
    const c = makeRealClock(Date.UTC(2026, 11, 31, 22, 0)); // 23:00 on New Year's Eve
    tickClock(c, 2 * 3600);
    expect(c.hour).toBeCloseTo(1, 9);
    expect(c.night).toBe(0);
    expect(c.real).toMatchObject({ year: 2027, day: 1 });
  });

  it('leaves a following clock to the page, and setToUtc moves it', () => {
    const c = makeRealClock(WINTER_EVENING),
      pace = makePace();
    pace.real = true;
    expect(stepClock(c, pace, 60)).toBe(false);
    setToUtc(c, WINTER_EVENING + 3600_000);
    expect(c.hour).toBeCloseTo(21.5, 9);
  });

  it("setToUtc writes into the clock's date, onto the next year in the first Swedish hour of 1 January", () => {
    const c = makeRealClock(WINTER_EVENING),
      real = c.real;
    setToUtc(c, Date.UTC(2026, 11, 31, 23, 30)); // 00:30 on 1 January 2027 in Vrigstad
    expect(c.real).toBe(real);
    expect(c.real).toEqual({ year: 2027, day: 1, utcOffsetH: 1 });
    expect(c.hour).toBeCloseTo(0.5, 9);
    setToUtc(c, Date.UTC(2024, 11, 31, 12, 0)); // a leap year's last day
    expect(c.real).toEqual({ year: 2024, day: 366, utcOffsetH: 1 });
    expect(c.hour).toBeCloseTo(13, 9);
  });

  it('is night on a winter evening, with stars and the light down to its floor, and day at a summer noon', () => {
    const night = skyAt(makeRealClock(WINTER_EVENING), makeSky());
    expect(sunOf(makeRealClock(WINTER_EVENING), { x: 0, y: 0, z: 0, elevationDeg: 0 }).elevationDeg).toBeLessThan(-30);
    expect(night.night).toBe(1);
    expect(night.sun).toBe(0);
    expect(night.light).toBeLessThan(0.6); // a sunken sun's
    const day = skyAt(makeRealClock(SUMMER_NOON), makeSky());
    expect(day.night).toBe(0);
    expect(day.sun).toBeGreaterThan(0.9);
  });

  it('keeps every night under the dusk and over a floor, moonless or under a full moon (#888)', () => {
    // from 17:00 to 23:00 on 9 December 2026, a new moon, and on the 24th, a full one
    const lightsOn = (day: number) =>
      Array.from({ length: 7 }, (_, h) => skyAt(makeRealClock(Date.UTC(2026, 11, day, 16 + h)), makeSky()).light);
    for (const light of lightsOn(9)) expect(light).toBeCloseTo(0.5, 2);
    const fullMoon = lightsOn(24);
    expect(Math.max(...fullMoon)).toBeGreaterThan(0.55);
    expect(Math.max(...fullMoon)).toBeLessThanOrEqual(0.6);
  });

  it('lights the night by the moon when it is up and full, aiming the shadows at it', () => {
    // full moon 2024-01-25 17:54 UTC; at local midnight it stands high in the south
    const s = skyAt(makeRealClock(Date.UTC(2024, 0, 25, 23, 0)), makeSky());
    expect(s.moon).toBeGreaterThan(0.6);
    expect(s.moonDir.z).toBeGreaterThan(0); // south
    expect(s.x).toBeCloseTo((s.moonDir.x / Math.hypot(s.moonDir.x, s.moonDir.z)) * Math.sqrt(1 - s.y * s.y), 6);
    // new moon 2024-01-11: no moonlight at midnight
    expect(skyAt(makeRealClock(Date.UTC(2024, 0, 11, 23, 0)), makeSky()).moon).toBe(0);
  });

  it('fades the sun’s glow out before the light turns to the moon, so the glow never jumps across the sky', () => {
    let before = makeSky();
    for (let m = 14 * 60; m < 17 * 60; m++) {
      const s = skyAt(makeRealClock(WINTER_EVENING, m / 60), makeSky());
      expect(Math.abs(s.glow - before.glow)).toBeLessThan(0.1);
      before = s;
    }
  });

  it("takes any hour in the console's time, and `time real` goes back to Swedish time", () => {
    const commands = new Commands();
    const c = makeRealClock(WINTER_EVENING),
      pace = makePace();
    pace.real = true;
    registerDayCommands(commands, c, pace, () => {});
    commands.run('time 23:30');
    expect(c.hour).toBe(23.5);
    expect(pace.real).toBe(false);
    commands.run('time night');
    expect(c.hour).toBe(23);
    commands.run('time real');
    expect(pace.real).toBe(true);
  });

  it("puts `time dawn` and `time dusk` at a low sun on the clock's date, not at 05:00 and 19:00", () => {
    const at = (utcMs: number, moment: string) => {
      const commands = new Commands();
      const c = makeRealClock(utcMs);
      registerDayCommands(commands, c, makePace(), () => {});
      commands.run(`time ${moment}`);
      return sunOf(c, { x: 0, y: 0, z: 0, elevationDeg: 0 }).elevationDeg;
    };
    for (const day of [WINTER_EVENING, SUMMER_NOON])
      for (const moment of ['dawn', 'dusk']) {
        const elevation = at(day, moment);
        expect(elevation, moment).toBeGreaterThan(0); // up, where 05:00 and 19:00 are black night in December
        expect(elevation, moment).toBeLessThan(15); // and low
      }
  });
});
