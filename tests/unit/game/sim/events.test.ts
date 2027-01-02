import { describe, expect, it } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import {
  EVENT_MAX_BYTES,
  EventOrigin,
  GAME_EVENTS,
  type GameEventName,
  type GameEventPayloads,
  GameEvents,
  MAX_FLUSH_EVENTS,
  Reach,
  SHOT_FROM_MAX_M,
  SHOT_SPAN_MAX_MS,
  SHOTS_PER_EVENT_MAX,
  type ShotFired,
} from '#game/sim/events';
import { RadioEvent } from '#game/sim/police-radio';
import { NoiseKind } from '#game/sim/senses';
import { WeaponId } from '#game/sim/shots';

/**
 * A payload of each event, as full as it gets: a new event doesn't typecheck until it has one here, so its reach is
 * checked below. Strings at their longest in the game.
 */
const SAMPLES: { [K in GameEventName]: GameEventPayloads[K][] } = {
  'star-added': [
    { stars: 1, radio: RadioEvent.STAR_1 },
    {
      stars: 3,
      why: '”Polisen! Han tar min Volvo 240 GL!” The driver calls the police. Ramming a police car. That will not help.',
      radio: RadioEvent.RAMMED,
    },
  ],
  caught: [{ stars: 3, fineKr: 12_500, x: -1100, z: 1250 }],
  'shot-fired': [
    {
      weapon: WeaponId.PICKADOLL,
      ammo: AmmoId.GEGGA,
      noise: NoiseKind.SHOT,
      shots: 1,
      spanMs: 0,
      dx: 0.3,
      dy: 1.4,
      dz: -0.5,
      yaw: 1.571,
      pitch: 0.05,
      endDx: 0.3,
      endDy: 1.4,
      endDz: -0.5,
      endYaw: 1.571,
      endPitch: 0.05,
    },
    // a minigun's stretch at its longest, every number at its longest too
    {
      weapon: WeaponId.GULDARTPUFFRA,
      ammo: AmmoId.FOTANGLAR,
      noise: NoiseKind.QUIET_SHOT,
      shots: SHOTS_PER_EVENT_MAX,
      spanMs: SHOT_SPAN_MAX_MS,
      dx: -49.9,
      dy: -12.3,
      dz: -SHOT_FROM_MAX_M,
      yaw: -3.1,
      pitch: -1.571,
      endDx: -49.8,
      endDy: -12.3,
      endDz: -49.7,
      endYaw: -Math.round(Math.PI * 1000) / 1000, // -π to a milliradian, past -π itself
      endPitch: -1.571,
    },
  ],
};

/** The values a payload's string may take when it is an id: every id map a payload uses. */
const IDS: ReadonlySet<unknown> = new Set<unknown>([
  ...Object.values(RadioEvent),
  ...Object.values(WeaponId),
  ...Object.values(AmmoId),
  ...Object.values(NoiseKind),
]);

const allNumbersFinite = (v: unknown): boolean =>
  typeof v === 'number'
    ? Number.isFinite(v)
    : typeof v === 'object' && v !== null
      ? Object.values(v).every(allNumbersFinite)
      : true;

describe('GameEvents', () => {
  it('delivers an event at the flush, not when it is raised', () => {
    const bus = new GameEvents(),
      got: number[] = [];
    bus.on('caught', e => got.push(e.stars));
    bus.emit('caught', { stars: 2, fineKr: 0, x: 0, z: 0 });
    expect(got).toEqual([]);
    expect(bus.pending).toBe(1);
    bus.flush();
    expect(got).toEqual([2]);
    expect(bus.pending).toBe(0);
    bus.flush();
    expect(got).toEqual([2]); // once
  });

  it('delivers in the order raised, to every listener of that event only, as this game’s own', () => {
    const bus = new GameEvents(),
      got: string[] = [];
    bus.on('star-added', (e, origin) => got.push(`a star ${e.stars} ${origin}`));
    bus.on('caught', (e, origin) => got.push(`a caught ${e.stars} ${origin}`));
    bus.on('star-added', e => got.push(`b star ${e.stars}`));
    bus.emit('star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.emit('star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    bus.flush();
    expect(got).toEqual(['a star 1 local', 'b star 1', 'a caught 1 local', 'a star 1 local', 'b star 1']);
    expect(EventOrigin.LOCAL).toBe('local');
  });

  it('takes a listener out with the function on() returns, even while an event is being delivered', () => {
    const bus = new GameEvents(),
      got: string[] = [];
    const offA = bus.on('caught', () => {
      got.push('a');
      offA(); // takes itself out: b still hears this one
    });
    bus.on('caught', () => got.push('b'));
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.flush();
    expect(got).toEqual(['a', 'b', 'b']);
    offA(); // twice is harmless
  });

  it('delivers what a listener raises in the same flush, after what was already queued', () => {
    const bus = new GameEvents(),
      got: string[] = [];
    bus.on('caught', () => {
      got.push('caught');
      bus.emit('star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    });
    bus.on('star-added', () => got.push('star'));
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.flush();
    expect(got).toEqual(['caught', 'caught', 'star', 'star']);
  });

  it('stops listeners that raise each other for ever, and empties the queue', () => {
    const bus = new GameEvents();
    bus.on('caught', () => bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 }));
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    expect(() => bus.flush()).toThrow(String(MAX_FLUSH_EVENTS));
    expect(bus.pending).toBe(0);
  });

  it('delivers to every listener when one throws, then throws its error', () => {
    const bus = new GameEvents(),
      got: string[] = [];
    bus.on('caught', () => {
      throw new Error('first');
    });
    bus.on('caught', () => got.push('second'));
    bus.on('star-added', () => {
      throw new Error('later');
    });
    bus.emit('caught', { stars: 1, fineKr: 0, x: 0, z: 0 });
    bus.emit('star-added', { stars: 1, radio: RadioEvent.STAR_1 });
    expect(() => bus.flush()).toThrow('first');
    expect(got).toEqual(['second']);
    expect(bus.pending).toBe(0);
  });
});

describe('GAME_EVENTS', () => {
  it('declares a reach for every event', () => {
    for (const { reach } of Object.values(GAME_EVENTS)) expect(Object.values(Reach)).toContain(reach);
    expect(Object.keys(SAMPLES).sort()).toEqual(Object.keys(GAME_EVENTS).sort());
  });

  it('sends a room event only ids and numbers: any other string is declared local-only', () => {
    for (const [name, declared] of Object.entries(GAME_EVENTS)) {
      if (declared.reach !== Reach.ROOM) continue;
      const localOnly: readonly string[] = 'localOnly' in declared ? declared.localOnly : [];
      for (const payload of SAMPLES[name as GameEventName])
        for (const [field, value] of Object.entries(payload))
          if (typeof value === 'string' && !localOnly.includes(field))
            expect(IDS.has(value), `${name}.${field} is text, not an id`).toBe(true);
    }
  });

  it('keeps every room event’s payload the same through JSON, with finite numbers, within its size', () => {
    for (const [name, { reach }] of Object.entries(GAME_EVENTS)) {
      if (reach !== Reach.ROOM) continue;
      for (const payload of SAMPLES[name as GameEventName]) {
        const json = JSON.stringify(payload);
        expect(JSON.parse(json), name).toStrictEqual(payload); // JSON drops an undefined field and turns NaN into null
        expect(allNumbersFinite(payload), name).toBe(true);
        expect(new TextEncoder().encode(json).length, name).toBeLessThanOrEqual(EVENT_MAX_BYTES);
      }
    }
  });
  it('reads every room event’s sample back as it was sent, less its local-only fields, and refuses one with a field missing', () => {
    for (const [name, declared] of Object.entries(GAME_EVENTS)) {
      if (declared.reach !== Reach.ROOM) continue;
      const localOnly: readonly string[] = 'localOnly' in declared ? declared.localOnly : [];
      for (const payload of SAMPLES[name as GameEventName]) {
        const sent = Object.fromEntries(Object.entries(payload).filter(([field]) => !localOnly.includes(field)));
        expect(declared.read(JSON.parse(JSON.stringify(sent))), name).toStrictEqual(sent);
        for (const field of Object.keys(sent)) {
          const { [field]: _, ...missing } = sent;
          expect(declared.read(missing), `${name} without ${field}`).toBeNull();
        }
      }
    }
  });
});

describe('shot-fired', () => {
  const read = GAME_EVENTS['shot-fired'].read,
    shot: ShotFired = SAMPLES['shot-fired'][0],
    // the shot with one field changed, as a peer's JSON would bring it
    with_ = (field: string, value: unknown) => read({ ...shot, [field]: value });

  it('reads a real shot back', () => {
    expect(read({ ...shot })).toStrictEqual(shot);
    expect(with_('weapon', WeaponId.MINIGUN)?.weapon).toBe(WeaponId.MINIGUN);
  });

  it('refuses a weapon or ammo this build has none of', () => {
    expect(with_('weapon', 'raketgevar')).toBeNull();
    expect(with_('weapon', 7)).toBeNull();
    expect(with_('ammo', 'glitter')).toBeNull();
  });

  it('refuses a shot whose noise is missing or not a shot’s', () => {
    expect(with_('noise', undefined)).toBeNull();
    expect(with_('noise', NoiseKind.SIREN)).toBeNull();
    expect(with_('noise', true)).toBeNull();
    expect(with_('noise', NoiseKind.QUIET_SHOT)?.noise).toBe('quiet-shot');
  });

  it('refuses numbers out of range, not whole where they must be, or not numbers', () => {
    expect(with_('shots', 0)).toBeNull();
    expect(with_('shots', SHOTS_PER_EVENT_MAX + 1)).toBeNull();
    expect(with_('shots', 1.5)).toBeNull();
    expect(with_('spanMs', -1)).toBeNull();
    expect(with_('spanMs', SHOT_SPAN_MAX_MS + 1)).toBeNull();
    expect(with_('dx', SHOT_FROM_MAX_M + 0.1)).toBeNull();
    expect(with_('endDz', -SHOT_FROM_MAX_M - 0.1)).toBeNull();
    expect(with_('dy', Number.NaN)).toBeNull();
    expect(with_('dy', null)).toBeNull(); // what JSON makes of an Infinity
    expect(with_('dx', '12')).toBeNull();
    expect(with_('yaw', 3.2)).toBeNull();
    expect(with_('endPitch', 1.6)).toBeNull();
  });

  it('builds the payload again from its own fields only', () => {
    const sent = JSON.parse(`{"__proto__":{"hurts":true},"damage":100,${JSON.stringify(shot).slice(1)}`);
    expect(read(sent)).toStrictEqual(shot);
  });
});

describe('GameEvents.receive', () => {
  it('delivers a peer’s event at the next flush, in the order raised, with its origin and the peer’s id', () => {
    const bus = new GameEvents(),
      got: string[] = [];
    bus.on('caught', (e, origin, peer) => got.push(`${e.fineKr} ${origin} ${peer}`), { peers: true });
    bus.emit('caught', { stars: 1, fineKr: 1, x: 0, z: 0 });
    bus.receive('anna', 'caught', { stars: 1, fineKr: 2, x: 0, z: 0 });
    expect(got).toEqual([]);
    bus.flush();
    expect(got).toEqual([`1 ${EventOrigin.LOCAL} undefined`, `2 ${EventOrigin.PEER} anna`]);
  });
  it('gives a listener only this game’s own events unless it asks for the room’s', () => {
    const bus = new GameEvents(),
      own: number[] = [],
      all: number[] = [];
    bus.on('caught', e => own.push(e.fineKr));
    bus.on('caught', e => all.push(e.fineKr), { peers: true });
    bus.emit('caught', { stars: 1, fineKr: 1, x: 0, z: 0 });
    bus.receive('anna', 'caught', { stars: 1, fineKr: 2, x: 0, z: 0 });
    bus.flush();
    expect(own).toEqual([1]);
    expect(all).toEqual([1, 2]);
  });
});
