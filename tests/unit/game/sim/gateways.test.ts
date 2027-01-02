import { describe, expect, it } from 'vitest';
import { BUILT_IN_MACROS } from '#game/built-in-macros';
import { BACK_KNOCK_AT } from '#game/kiosk-back-hatch';
import { HOME } from '#game/player';
import { standFor } from '#game/rc-lab';
import {
  closetSite,
  GATEWAY_BACK_M,
  GATEWAY_REACH_M,
  GATEWAYS,
  GatewayId,
  GatewayKind,
  gatewayById,
  hagabananSite,
  hasMode,
  INDOOR_GATEWAY_REACH_M,
  RC_HOST_AT,
  RC_STAND_SPOT,
  rcStandSite,
  siteInReach,
  siteReachM,
  skjutbananSite,
  spotBeside,
  tallasenSite,
} from '#game/sim/gateways';
import { GALLERY_REACH_M, GALLERY_SPOT, offRange } from '#game/sim/shooting-gallery';
import { LAB_EXPERIMENTS } from '#lab/flags';
import { LandUse } from '#world/data';
import { tallasenFurniture } from '#world/furniture/tallasen';
import { CLUB_BOOTH, CLUB_DECK, CLUB_GATE, CLUB_HOUSE, GRILL_KIOSK, landmarkPoint } from '#world/landmarks';
import { pointInPolygon, segmentDistance } from '#world/polygon';
import { inRoom } from '#world/rooms';
import { BARBER_CHAIR, SALON_FACING_FRONT, SALON_FURNITURE, salonPoint, salonRoom, salonSolids } from '#world/salon';
import { A_PLAN, A_RAIL, type PitchFrame, pitchPoint, STREET_FENCE } from '#world/tallasen';
import { GroundCover, TALLASEN_GROUND } from '#world/tallasen-markings';
import { TORGET_GROUND } from '#world/torget-ground';

/** how near an RC toy E takes it (m): REACH_M in src/game/rc-lab.ts */
const RC_TOY_REACH_M = 2.2;

describe('the gateways', () => {
  it('each has a kebab-case id of its own, listed in GatewayId', () => {
    const ids = GATEWAYS.map(g => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect([...ids].sort()).toEqual(Object.values(GatewayId).sort());
  });

  // E is the player's own key press, so what its lines change is saved: a `time` there would turn off Follow Swedish time
  // for good (main.ts keepTimeSettings), and `settings` changes a setting outright. A ?mode= link may set the clock; E may not.
  it('runs nothing on the way in or out that changes a saved setting', () => {
    const expand = (lines: string): string[] =>
      lines
        .split(';')
        .map(l => l.trim())
        .flatMap(l => {
          const [word, name] = l.split(/\s+/);
          const macro = word === 'macro' ? BUILT_IN_MACROS.find(m => m.name === name) : undefined;
          return macro ? expand(macro.lines) : [l];
        });
    for (const g of GATEWAYS)
      for (const line of expand(`${'lines' in g ? g.lines : ''};${(hasMode(g) && g.leaveLines) || ''}`))
        expect(['time', 'settings'], `${g.id}: ${line}`).not.toContain(line.split(/\s+/)[0]);
  });

  it('names only lab experiments that exist', () => {
    const labs = LAB_EXPERIMENTS.map(e => e.id as string);
    for (const g of GATEWAYS) if (g.lab) expect(labs).toContain(g.lab);
  });

  it('each into a mode has something to say on the way in, out and when its mode ends, and a try gateway once its lab is on', () => {
    for (const g of GATEWAYS) {
      if (g.kind === GatewayKind.TRY) {
        expect(g.says).not.toBe('');
        continue;
      }
      if (!hasMode(g)) continue; // a panel says nothing of its own: it opens
      expect(g.saysIn.length).toBeGreaterThan(0);
      expect(g.saysOut.length).toBeGreaterThan(0);
      expect(g.saysEnded).not.toBe('');
    }
  });

  it('the salon’s closet opens the character picker, a lab panel', () => {
    const s = closetSite();
    expect(hasMode(s.gateway)).toBe(false);
    expect(s.gateway).toMatchObject({ lines: 'look characters', lab: 'characters' });
  });

  it('finds a gateway by id, and nothing for another word', () => {
    expect(gatewayById(GatewayId.HAGABANAN)?.id).toBe('hagabanan');
    expect(gatewayById('nowhere')).toBeNull();
  });
});

describe('where the gateways stand', () => {
  it('puts the closet’s ring inside the salon, in front of the closet, where you fit, and out of the barber chair’s reach', () => {
    const s = closetSite(),
      room = salonRoom({ heightAt: () => 0 }),
      solids = salonSolids(),
      body = 0.5; // the player's radius (player.ts WALL_R_M)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI,
        x = s.x + Math.cos(a) * body,
        z = s.z + Math.sin(a) * body;
      expect(inRoom(room, x, z)).toBe(true);
      for (const { p } of solids) expect(pointInPolygon(p, x, z)).toBe(false);
      // and its ring, drawn as wide as E reaches, stays inside the walls
      const r = siteReachM(s);
      expect(inRoom(room, s.x + Math.cos(a) * r, s.z + Math.sin(a) * r)).toBe(true);
    }
    expect(siteReachM(s)).toBe(INDOOR_GATEWAY_REACH_M);
    // standing against the closet's doors you are in the ring, and you face away from them, out into the shop
    const { closet } = SALON_FURNITURE,
      doors = salonPoint((closet.u0 + closet.u1) / 2, closet.v0);
    expect(Math.hypot(doors.x - s.x, doors.z - s.z) - body).toBeLessThan(siteReachM(s));
    expect(s.h).toBe(SALON_FACING_FRONT);
    const chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v);
    expect(Math.hypot(chair.x - s.x, chair.z - s.z)).toBeGreaterThan(siteReachM(s) + 1.3); // the chair's CHAIR_REACH_M
  });

  it('puts Lillebror behind Torggrillen, out of the way of Start, the back hatch and the RC toys’ reach, so E at him is his', () => {
    const toys = RC_STAND_SPOT,
      s = rcStandSite();
    expect(s).toMatchObject(RC_HOST_AT);
    expect(Math.hypot(s.x - toys.x, s.z - toys.z)).toBeGreaterThan(RC_TOY_REACH_M + GATEWAY_REACH_M);
    expect(Math.hypot(s.x - BACK_KNOCK_AT.x, s.z - BACK_KNOCK_AT.z)).toBeGreaterThan(GATEWAY_REACH_M + 1.5); // KNOCK_M
    expect(Math.hypot(s.x - HOME.x, s.z - HOME.z)).toBeGreaterThan(15); // not beside where every player starts
  });

  it('stands the RC toys and their player on Torget’s ground in from the quay, a room’s first four sets too, clear of Torggrillen', () => {
    const { setts, yard } = TORGET_GROUND,
      { u0, u1, v0, v1 } = GRILL_KIOSK.masses.hall,
      grill = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ].flatMap(([u, v]) => {
        const c = landmarkPoint(GRILL_KIOSK, u, v);
        return [c.x, c.z];
      });
    for (let seat = 0; seat < 4; seat++)
      for (const [right, ahead] of [
        [0, 0],
        [1.6, 0],
        [3.2, 0],
        [1.6, -1.5],
      ]) {
        // the car, the plane, the helicopter and you, behind the plane
        const { x, z } = standFor(RC_STAND_SPOT, RC_STAND_SPOT.h, seat),
          [sin, cos] = [Math.sin(RC_STAND_SPOT.h), Math.cos(RC_STAND_SPOT.h)],
          at = [x + cos * right + sin * ahead, z + sin * right - cos * ahead] as const;
        expect(pointInPolygon([...setts], ...at) || pointInPolygon([...yard], ...at)).toBe(true);
        expect(pointInPolygon(grill, ...at)).toBe(false);
      }
  });

  it('puts Hagabanan’s gateway to the right of the straight and a little behind its start', () => {
    const s = hagabananSite({ x: 100, z: 50, h: Math.PI / 2 }); // the straight runs east: right of it is south (+z)
    expect(s.x).toBeCloseTo(98);
    expect(s.z).toBeCloseTo(54);
    expect(s.h).toBeCloseTo(0); // facing north, across the straight
  });

  it('puts the skjutbanan gateway on the range, and clear of where E starts a round', () => {
    const s = skjutbananSite(),
      back = spotBeside(s);
    expect(offRange(s.x, s.z)).toBe(false);
    expect(offRange(back.x, back.z)).toBe(false); // leaving puts you here: still on the range, so practice holds
    expect(Math.hypot(s.x - GALLERY_SPOT.x, s.z - GALLERY_SPOT.z)).toBeGreaterThan(GATEWAY_REACH_M + GALLERY_REACH_M);
  });

  it('puts Tallåsen’s gateway in by the gates, clear of the way in, the gates, the booth, the rail, the clubhouse, the street and the props', () => {
    const s = tallasenSite(),
      back = spotBeside(s),
      clearOf = (x: number, z: number, m: number) => Math.hypot(s.x - x, s.z - z) > GATEWAY_REACH_M + m,
      inFrame = (f: PitchFrame, { x, z }: { x: number; z: number }) => ({
        u: (x - f.x) * Math.cos(f.angle) + (z - f.z) * Math.sin(f.angle),
        v: (z - f.z) * Math.cos(f.angle) - (x - f.x) * Math.sin(f.angle),
      }),
      inA = (x: number, z: number) => inFrame(A_PLAN, { x, z });
    // the gates' posts and the booth's corners
    const { u0, u1, v0, v1 } = CLUB_BOOTH;
    for (const [u, v] of [
      [CLUB_GATE.u0, v0],
      [CLUB_GATE.u0, v1],
      [CLUB_GATE.u1, v0],
      [CLUB_GATE.u1, v1],
      [u0, v0],
      [u0, v1],
      [u1, v0],
      [u1, v1],
    ]) {
      const p = landmarkPoint(CLUB_DECK, u, v);
      expect(clearOf(p.x, p.z, 2)).toBe(true);
    }
    const gate = landmarkPoint(CLUB_DECK, (CLUB_GATE.u0 + CLUB_GATE.u1) / 2, (v0 + v1) / 2),
      at = inA(s.x, s.z);
    expect(Math.hypot(s.x - gate.x, s.z - gate.z)).toBeLessThan(14); // its ring shows from 14 m (RING_SHOW_M): in sight through the gates
    expect(at.v).toBeGreaterThan(inA(gate.x, gate.z).v); // inside them
    // off the asphalt the cars come in on, but near enough to it for its ring to show from it
    const offAsphalt = Math.min(
      ...TALLASEN_GROUND.filter(g => g.cover === GroundCover.ASPHALT).flatMap(({ p, widthM }) =>
        Array.from(
          { length: p.length / 2 - 1 },
          (_, i) => segmentDistance(s.x, s.z, p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3]) - widthM / 2,
        ),
      ),
    );
    expect(offAsphalt).toBeGreaterThan(GATEWAY_REACH_M + 2);
    expect(offAsphalt).toBeLessThan(10);
    // well north of the rail, so a car turning off the asphalt for the gap by the way in has room
    expect(at.v + GATEWAY_REACH_M).toBeLessThan(-A_RAIL.v - 8);
    // the way back faces the ring and stands on clear grass too
    expect(Math.hypot(back.x - s.x, back.z - s.z)).toBeCloseTo(GATEWAY_BACK_M);
    expect(inA(back.x, back.z).u).toBeLessThan(at.u);
    // the clubhouse, in its own frame, and the street, which runs along the outside of its fence
    for (const l of [CLUB_DECK, CLUB_HOUSE]) {
      const o = l.outline!.flatMap((u, i) => (i % 2 ? [] : Object.values(landmarkPoint(l, u, l.outline![i + 1]))));
      for (const p of [s, back]) {
        expect(pointInPolygon(o, p.x, p.z)).toBe(false);
        for (let i = 0; i < o.length; i += 2) {
          const j = (i + 2) % o.length;
          expect(segmentDistance(p.x, p.z, o[i], o[i + 1], o[j], o[j + 1])).toBeGreaterThan(GATEWAY_REACH_M + 2);
        }
      }
    }
    expect(inFrame(STREET_FENCE, s).v).toBeGreaterThan(GATEWAY_REACH_M + 2); // inside the fence, off the street
    // what stands round the pitches, laid on a world that has only the A-plan
    const aPlan = [-1, 1, 1, -1].flatMap((u, i) => {
      const p = pitchPoint(A_PLAN, (u * A_PLAN.widthM) / 2, ((i < 2 ? -1 : 1) * A_PLAN.lengthM) / 2);
      return [p.x, p.z];
    });
    const props = tallasenFurniture({ l: [{ k: LandUse.PITCH, p: aPlan }] });
    expect(props.length).toBeGreaterThan(0);
    for (const p of props) expect(clearOf(p.x, p.z, 3), p.id).toBe(true);
  });

  it('puts you back in front of the gateway, facing it', () => {
    const s = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
      at = spotBeside(s);
    expect(Math.hypot(at.x - s.x, at.z - s.z)).toBeCloseTo(GATEWAY_BACK_M);
    expect(at.x).toBeLessThan(s.x); // Lillebror faces west, so in front of him is west
    expect(Math.sin(at.h)).toBeCloseTo(1); // looking east, at him
  });
});

describe('siteInReach', () => {
  const a = rcStandSite({ x: 0, z: 0, h: -Math.PI / 2 }),
    b = hagabananSite({ x: 10, z: 0, h: 0 });

  it('takes the nearest site within reach', () => {
    expect(siteInReach([a, b], a.x + 0.5, a.z)).toBe(a);
    expect(siteInReach([a, b], b.x, b.z + 0.2)).toBe(b);
  });

  it('takes none past the reach', () => {
    expect(siteInReach([a], a.x + GATEWAY_REACH_M + 0.01, a.z)).toBeNull();
  });

  it('reaches only as far as a site’s own smaller reach, as the closet’s indoors', () => {
    const indoors = { ...a, reachM: INDOOR_GATEWAY_REACH_M };
    expect(siteInReach([indoors], a.x + INDOOR_GATEWAY_REACH_M - 0.01, a.z)).toBe(indoors);
    expect(siteInReach([indoors], a.x + INDOOR_GATEWAY_REACH_M + 0.01, a.z)).toBeNull();
    // a nearer site with a smaller reach still wins over a further one in reach
    const far = { ...b, x: a.x + 1.2 };
    expect(siteInReach([far, indoors], a.x + 0.3, a.z)).toBe(indoors);
  });

  it('leaves out a site the filter hides', () => {
    expect(siteInReach([a], a.x, a.z, s => s !== a)).toBeNull();
  });
});
