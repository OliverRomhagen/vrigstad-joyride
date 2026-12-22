// Exhausts (#458): chrome pipes seen from behind, or under the doors. The rear ones sit on `kit.exhaust` (the rear face at the
// pipe's height, z), poke out of it a little and have a dark mouth; the side pipes run along the sill between the wheels.

import type { VehicleKit } from '#game/render/vehicle-registry';
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import { type BoltOnDesign, type BoltOnDesigner, BoltOnMaterial, boltOnDrawer } from './bolt-ons';
import { box, discFacingFront, rodAlong } from './shapes';

const PIPE_X_M = 0.55; // where the rear pipes are, off the middle: where the kit's rear face is read
const MOUTH_M = 0.004; // the dark disc in a pipe's end stands this far proud of it, to read as a hole
const MOUTH_SHARE = 0.72; // of the pipe's radius
const SIDE_SPAN_Z_M = { from: -0.55, to: 0.75 }; // along the car, beside the doors and short of the wheels
const SIDE_SINK_M = 0.035; // a side pipe's centre in from the body's side at the height of its middle
const SIDE_RADIUS_M = 0.045;
const SIDE_DROP_M = 0.015; // the gap between the sill and a side pipe's top, where its brackets show

const rearSeat = (kit: VehicleKit): BoltOnDesign['seat'] => ({ x: 0, y: kit.exhaust.y, z: kit.exhaust.z, rotX: 0 });

/** A chrome pipe out of the rear face: `poke` past it, `length` in all, and a dark mouth. */
const rearPipe = (radius: number, length: number, poke: number, x: number) => ({
  [BoltOnMaterial.CHROME]: [rodAlong(radius, length, x, 0, poke)],
  [BoltOnMaterial.PLASTIC]: [discFacingFront(radius * MOUTH_SHARE, MOUTH_M, x, 0, poke + MOUTH_M / 2)],
});
const joined = (...parts: ReturnType<typeof rearPipe>[]): BoltOnDesign['shapes'] => ({
  [BoltOnMaterial.CHROME]: parts.flatMap(p => p[BoltOnMaterial.CHROME]),
  [BoltOnMaterial.PLASTIC]: parts.flatMap(p => p[BoltOnMaterial.PLASTIC]),
});

const chromeTip: BoltOnDesigner = kit => ({ seat: rearSeat(kit), shapes: joined(rearPipe(0.04, 0.2, 0.07, PIPE_X_M)) });

const twin: BoltOnDesigner = kit => ({
  seat: rearSeat(kit),
  shapes: joined(rearPipe(0.034, 0.22, 0.06, -PIPE_X_M), rearPipe(0.034, 0.22, 0.06, PIPE_X_M)),
});

const kanon: BoltOnDesigner = kit => ({ seat: rearSeat(kit), shapes: joined(rearPipe(0.075, 0.5, 0.14, PIPE_X_M)) });

const side: BoltOnDesigner = kit => {
  const { sideX, sillY } = kit.exhaust,
    length = SIDE_SPAN_Z_M.to - SIDE_SPAN_Z_M.from,
    x = sideX - SIDE_SINK_M,
    radius = SIDE_RADIUS_M,
    pipeY = -SIDE_DROP_M - radius, // hung under the sill, so the brackets above it show
    bracketH = SIDE_DROP_M + radius / 2; // from the sill down into the pipe
  const pipes = [-x, x].map(px => rodAlong(radius, length, px, pipeY, SIDE_SPAN_Z_M.to));
  return {
    seat: { x: 0, y: sillY, z: 0, rotX: 0 },
    shapes: {
      [BoltOnMaterial.CHROME]: pipes,
      [BoltOnMaterial.PLASTIC]: [
        ...[-x, x].map(px => discFacingFront(radius * MOUTH_SHARE, MOUTH_M, px, pipeY, SIDE_SPAN_Z_M.to + MOUTH_M / 2)),
        // the brackets that hold them to the sill
        ...[-x, x].flatMap(px => [
          box(0.03, bracketH, 0.04, px, -bracketH / 2, SIDE_SPAN_Z_M.from + 0.2),
          box(0.03, bracketH, 0.04, px, -bracketH / 2, SIDE_SPAN_Z_M.to - 0.2),
        ]),
      ],
    },
  };
};

export const EXHAUST_DRAWER = boltOnDrawer({
  [EXHAUSTS.CHROME_TIP]: chromeTip,
  [EXHAUSTS.TWIN]: twin,
  [EXHAUSTS.SIDE]: side,
  [EXHAUSTS.KANON]: kanon,
});
