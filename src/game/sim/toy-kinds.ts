// The RC toys' kinds and the range of their remotes: kept out of src/game/rc-lab.ts, so multiplayer, which names the
// toys in its messages, doesn't pull the RC lab's code into its own download (#1267).

/** The toys you can steer. */
export const ToyKind = { CAR: 'car', PLANE: 'plane', HELI: 'heli' } as const;
export type ToyKind = (typeof ToyKind)[keyof typeof ToyKind];

/** m from you each toy answers its remote; past it, the signal is lost and the toy carries on alone */
// the plane's reaches every ring of TORGET_RINGS from the toys' stand; the helicopter's is shorter, as it hovers where you can still see which way its nose points
export const RANGE_M: Readonly<Record<ToyKind, number>> = {
  [ToyKind.CAR]: 150,
  [ToyKind.PLANE]: 350,
  [ToyKind.HELI]: 200,
};
