// Where the moon stands over Vrigstad, from the low-precision lunar formulas (Meeus's leading terms, as SunCalc uses
// them). Good to about a degree, which is plenty for a disc in the sky and the light it gives.
import { clamp } from './math';
import { LAT_DEG, LON_DEG, type SunPosition } from './sun';

const DEG = Math.PI / 180;
const DAY_MS = 86_400_000;
/** days from 1970-01-01T00:00Z to J2000.0 (2000-01-01T12:00Z) */
const J2000_FROM_EPOCH_D = 10_957.5;
const OBLIQUITY = 23.4397 * DEG; // the tilt of the Earth's axis to the ecliptic

/** Unit vector toward the moon in world axes (x east, y up, z south), plus its elevation in degrees, at `utcMs`. */
export function moonAt(utcMs: number, out: SunPosition = { x: 0, y: 1, z: 0, elevationDeg: 90 }): SunPosition {
  const d = utcMs / DAY_MS - J2000_FROM_EPOCH_D;
  // ecliptic longitude and latitude, from the mean longitude, mean anomaly and argument of latitude
  const L = (218.316 + 13.176396 * d) * DEG,
    M = (134.963 + 13.064993 * d) * DEG,
    F = (93.272 + 13.22935 * d) * DEG;
  const lon = L + 6.289 * DEG * Math.sin(M),
    lat = 5.128 * DEG * Math.sin(F);
  const ra = Math.atan2(Math.sin(lon) * Math.cos(OBLIQUITY) - Math.tan(lat) * Math.sin(OBLIQUITY), Math.cos(lon));
  const dec = Math.asin(Math.sin(lat) * Math.cos(OBLIQUITY) + Math.cos(lat) * Math.sin(OBLIQUITY) * Math.sin(lon));
  const sidereal = (280.16 + 360.9856235 * d) * DEG + LON_DEG * DEG;
  const ha = sidereal - ra; // hour angle: 0 when the moon is due south
  const phi = LAT_DEG * DEG;
  const east = -Math.cos(dec) * Math.sin(ha);
  const north = Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(ha);
  const up = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  out.x = east;
  out.y = up;
  out.z = -north;
  out.elevationDeg = Math.asin(clamp(up, -1, 1)) / DEG;
  return out;
}

/** The share of the moon's disc lit (0 new … 1 full), from the directions to the sun and to the moon. */
export function moonLit(sun: Pick<SunPosition, 'x' | 'y' | 'z'>, moon: Pick<SunPosition, 'x' | 'y' | 'z'>) {
  const cos = sun.x * moon.x + sun.y * moon.y + sun.z * moon.z;
  return (1 - clamp(cos, -1, 1)) / 2;
}
