// Neon (#455) draws nothing on the model: its glow lies on the road under every car that wears it, one batch for all of them
// (render/car-neon.ts, updated each frame next to the lamps' glow), so this drawer has nothing to restyle.
import type { PartDrawer } from './index';

export const NEON_DRAWER: PartDrawer = { apply() {} };
