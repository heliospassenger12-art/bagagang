/**
 * « Plats typiques » ailleurs qu'en France. OpenStreetMap écrit rarement « regional » à Tokyo ou à Mexico : la cuisine du pays, mangée
 * dans ce pays, EST le plat du coin. Logique PURE ; la cuisine vient toujours de l'étiquette du restaurant, jamais de son nom.
 */
import type { Cuisine } from './foodTags';
import type { Place } from './places';
import type { GeoPoint } from './itinerary';

/**
 * La cuisine de chez eux. « asian » range aussi l'indonésien, le malaisien, le philippin, le népalais, le cambodgien, le lao, le
 * taïwanais, le tibétain, le mongol et le sri-lankais ; « lebanese » range le syrien, le palestinien et l'arabe. La France n'y est
 * pas : ses cuisines de région sont nommées une à une (`isRegionalCuisine`).
 */
export const HOME_CUISINES: Readonly<Record<string, readonly Cuisine[]>> = {
  JP: ['japanese'], CN: ['chinese'], HK: ['chinese'], MO: ['chinese', 'portuguese'], TW: ['chinese', 'asian'], KR: ['korean'], VN: ['vietnamese'], TH: ['thai'],
  LA: ['asian'], KH: ['asian'], ID: ['asian'], MY: ['asian', 'chinese', 'indian'], SG: ['asian', 'chinese', 'indian'], BN: ['asian'], PH: ['asian'],
  MN: ['asian'], NP: ['asian'], BT: ['asian'], LK: ['asian'], IN: ['indian'], PK: ['indian'], BD: ['indian'],
  TR: ['turkish', 'kebab'], LB: ['lebanese'], SY: ['lebanese'], JO: ['lebanese'], PS: ['lebanese'], IQ: ['lebanese'], SA: ['lebanese'], AE: ['lebanese'],
  QA: ['lebanese'], KW: ['lebanese'], BH: ['lebanese'], OM: ['lebanese'], YE: ['lebanese'], EG: ['lebanese'],
  MA: ['maghreb'], DZ: ['maghreb'], TN: ['maghreb'], EH: ['maghreb'], MR: ['african', 'maghreb'], LY: ['maghreb', 'lebanese'],
  MX: ['mexican', 'tacos'], US: ['american', 'burger'], JM: ['creole'], HT: ['creole'], MU: ['creole'], DM: ['creole'], LC: ['creole'],
  IT: ['italian', 'pizza'], ES: ['spanish'], PT: ['portuguese'], GR: ['greek'], DE: ['german'], AT: ['german'],
  SN: ['african'], CI: ['african'], CM: ['african'], ML: ['african'], ET: ['african'], ER: ['african'], MG: ['african'], CD: ['african'], CG: ['african'],
  BF: ['african'], BJ: ['african'], TG: ['african'], GH: ['african'], NG: ['african'], GN: ['african'], GA: ['african'], NE: ['african'], TD: ['african'], GM: ['african'],
  KE: ['african'], TZ: ['african'], UG: ['african'], RW: ['african'], MW: ['african'], ZM: ['african'], ZW: ['african'], MZ: ['african', 'portuguese'], AO: ['african', 'portuguese'],
  CV: ['african', 'portuguese'], ST: ['african', 'portuguese'], GW: ['african', 'portuguese'], ZA: ['african', 'grill'], NA: ['african', 'grill'], BW: ['african', 'grill'], DJ: ['african'],
  SC: ['creole'], KM: ['african'],
};

/** Un pays par case de `size` degrés ; les cases à cheval sur une frontière sont redécoupées (`scripts/stay/pays.mjs`). */
export interface CountryGrid {
  size: number;
  fine: number;
  big: Readonly<Record<string, string>>;
  small: Readonly<Record<string, string>>;
}

const codes = (raw: unknown): Record<string, string> => {
  const kept: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [key, value] of Object.entries(raw)) if (typeof value === 'string' && /^[A-Z]{2}$/.test(value)) kept[key] = value;
  return kept;
};

export function readCountryGrid(raw: unknown): CountryGrid | null {
  const grid = raw as { size?: unknown; fine?: unknown; big?: unknown; small?: unknown } | null;
  if (!grid || typeof grid.size !== 'number' || typeof grid.fine !== 'number' || !(grid.size > 0) || !(grid.fine > 0)) return null;
  return { size: grid.size, fine: grid.fine, big: codes(grid.big), small: codes(grid.small) };
}

const cell = (point: GeoPoint, size: number): string => `${Math.floor(point.latitude / size)}_${Math.floor(point.longitude / size)}`;

/** Le pays de ce point, `null` si l'on ne sait pas (en mer, ou pays sans cuisine à part). */
export function countryIn(grid: CountryGrid, point: GeoPoint): string | null {
  return grid.small[cell(point, grid.fine)] ?? grid.big[cell(point, grid.size)] ?? null;
}

/** Les restaurants à la cuisine du pays gagnent le goût « Plats typiques ». */
export function withHomeFood(places: Place[], country: string | null): Place[] {
  const home = country && Object.prototype.hasOwnProperty.call(HOME_CUISINES, country) ? HOME_CUISINES[country] : null;
  if (!home) return places;
  return places.map((place) =>
    (place.kind === 'restaurant' || place.kind === 'pizzeria') && !place.themes.includes('localFood') && place.cuisines?.some((one) => home.includes(one))
      ? { ...place, themes: [...place.themes, 'localFood'] }
      : place,
  );
}
