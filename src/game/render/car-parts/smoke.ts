// Tyre smoke (#465): nothing to draw on the model. The colour is read where the smoke is made (render/drift-fx.ts), from the car's parts.
import type { PartDrawer } from './index';

export const SMOKE_DRAWER: PartDrawer = { apply() {} };
