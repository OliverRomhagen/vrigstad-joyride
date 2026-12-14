import { b as buildings } from '#data/vrigstad.json'; // Vite bundles it, so no path depends on the working directory
import { SKROT_HALL } from '#game/skroten-yard';
import { pointInPolygon } from '#world/polygon';

// Skroten's workshop is cut from a real footprint, the treatment plant's hall; the yard is built around it (yardLayout). Only that one
// leaves the server, not the whole of data/vrigstad.json.
const footprints = (buildings as { p: number[] }[]).filter(b => pointInPolygon(b.p, SKROT_HALL.x, SKROT_HALL.z));

export const load = () => ({ footprints });
