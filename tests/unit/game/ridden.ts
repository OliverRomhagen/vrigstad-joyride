import { Keeper, type Rideable } from '#game/sim/riding';

/** Something you ride, for a test that only asks whether you are on foot. */
export const ridden = (): Rideable => ({ x: 0, z: 0, h: 0, v: 0, keeper: Keeper.PLAYER, dmg: 0 });
