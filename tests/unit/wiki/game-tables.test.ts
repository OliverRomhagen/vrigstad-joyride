import { describe, expect, it } from 'vitest';
import { fmtKr, KORV_KR, TRISS_PLAN } from '#game/economy';
import { GAME_FACTS, GAME_TABLES } from '../../../site/src/lib/game-tables';

describe('GAME_TABLES', () => {
  it("lists the kiosk's menu at the game's prices", () => {
    const kiosk = GAME_TABLES.kiosk();
    expect(kiosk.rows.find(r => r[0] === 'Korv me brö')?.[1]).toBe(fmtKr(KORV_KR));
  });

  it('gives every trisslott prize its chance, the biggest first, and what comes back', () => {
    const t = GAME_TABLES.trisslott();
    expect(t.rows).toHaveLength(TRISS_PLAN.length + 1);
    expect(t.rows[0]).toEqual([fmtKr(10_000), `1 in ${(10_000).toLocaleString('sv-SE')}`]);
    expect(t.rows.at(-2)).toEqual([fmtKr(30), `1 in ${(12.5).toLocaleString('sv-SE')}`]); // 8 000 tickets in 100 000
    expect(t.rows.at(-1)).toEqual(['Nothing', 'Most tickets (90 %)']); // one ticket in ten wins
    expect(t.note).toContain('about 20 %'); // 587 000 kr back on 100 000 tickets at 30 kr
  });

  it("names the vehicles Pelle paints no decal on by the game's rule, and leaves out the police car", () => {
    const decal = GAME_TABLES['skroten-work']().rows.find(r => r[2].startsWith('Flames'));
    expect(decal?.[2]).toBe(
      'Flames, rally stripes or a start number; not on the Motocross or the Flakmoped MCB 1189 or the Traktor',
    );
  });
});

describe('GAME_FACTS', () => {
  it("gives a place's hours as its clock shows them", () => {
    expect(GAME_FACTS['skroten-hours']()).toEqual({ label: 'Open', value: '08:00–17:00' });
    expect(GAME_FACTS['kiosk-hours']()).toEqual({ label: 'Open', value: '05:00–17:00' });
  });

  it('gives the speed a slide starts at in km/h', () => {
    expect(GAME_FACTS['drift-from']()).toEqual({ label: 'Drifts from', value: '27 km/h' });
  });

  it("gives Hagabanan's lap in km and the grip a car keeps on its dirt", () => {
    expect(GAME_FACTS['track-length']()).toEqual({ label: 'Lap', value: '1.7 km' });
    expect(GAME_FACTS['dirt-grip']()).toEqual({ label: 'Grip on the dirt', value: "80 % of a road's" });
  });
});
