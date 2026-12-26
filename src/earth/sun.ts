/** Où est le soleil dans le ciel, à un endroit et à un instant donnés (à un quart de degré près). */
const RAD = Math.PI / 180;
/** 1er janvier 2000 à midi, le point de départ des calculs des astronomes. */
const J2000 = 946_728_000_000;

export interface SunPlace {
  /** Direction en degrés (0 = nord, 90 = est). */
  azimuth: number;
  /** Hauteur au-dessus de l'horizon en degrés ; sous zéro, il est couché. */
  height: number;
}

export function sunAt(lon: number, lat: number, ms: number): SunPlace {
  const days = (ms - J2000) / 86_400_000;
  const g = (357.529 + 0.98560028 * days) * RAD;
  const long = (280.459 + 0.98564736 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(long));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const turn = (18.697374558 + 24.06570982441908 * days) * 15 * RAD;
  const hour = turn + lon * RAD - ascension;
  const phi = lat * RAD;
  const height = Math.asin(Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hour));
  const azimuth = Math.atan2(-Math.sin(hour), Math.tan(declination) * Math.cos(phi) - Math.sin(phi) * Math.cos(hour));
  return { azimuth: (azimuth / RAD + 360) % 360, height: height / RAD };
}

/** Il fait nuit : le soleil est passé sous l'horizon depuis une vingtaine de minutes. */
export const NIGHT_BELOW = -4;
