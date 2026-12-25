/**
 * Activités du Grand Nord pour « Ça vous tente ? » : ce qu'on vient y FAIRE (traîneau, rennes, aurores…). Aucune source
 * libre ne liste ces sorties, donc aucun lieu, prix ni agence n'est inventé : « J'aime » note une envie écrite, et
 * « Voir la fiche » mène à la page des excursions. Logique pure, selon la latitude et le mois.
 */
import type { GeoPoint } from './itinerary';
import type { Place, PlaceKind } from './places';
import type { InterestTheme, ISODate } from './types';

export const POLAR_KEYS = ['sledDogs', 'reindeer', 'aurora', 'snowmobile', 'snowshoe', 'sauna', 'iceFishing', 'nordicSki'] as const;
export type PolarKey = (typeof POLAR_KEYS)[number];

interface PolarIdea {
  kind: PlaceKind;
  themes: readonly InterestTheme[];
  outdoor: boolean;
}

export const POLAR_IDEAS: Readonly<Record<PolarKey, PolarIdea>> = {
  sledDogs: { kind: 'sleighRide', themes: ['snow', 'nature', 'thrills', 'family'], outdoor: true },
  reindeer: { kind: 'sleighRide', themes: ['nature', 'family', 'localCulture', 'snow'], outdoor: true },
  aurora: { kind: 'viewpoint', themes: ['nature', 'viewpoints', 'photo'], outdoor: true },
  snowmobile: { kind: 'snowPark', themes: ['snow', 'thrills', 'sport'], outdoor: true },
  snowshoe: { kind: 'snowshoe', themes: ['snow', 'nature', 'sport'], outdoor: true },
  sauna: { kind: 'spa', themes: ['wellness', 'localCulture'], outdoor: false },
  iceFishing: { kind: 'experience', themes: ['nature', 'localCulture', 'snow'], outdoor: true },
  nordicSki: { kind: 'nordicSki', themes: ['snow', 'sport'], outdoor: true },
};

const ID = 'idea-';
export const polarId = (key: PolarKey): string => `${ID}${key}`;
export function polarKeyOf(placeId: string): PolarKey | null {
  const key = placeId.startsWith(ID) ? placeId.slice(ID.length) : '';
  return (POLAR_KEYS as readonly string[]).includes(key) ? (key as PolarKey) : null;
}

/** Laponie et ses voisines (Finlande, Suède, Norvège, presqu'île de Kola) : neige sûre de décembre à avril. */
const inLapland = ({ latitude, longitude }: GeoPoint) => latitude >= 65 && longitude >= 10 && longitude <= 42;
/** Sous les aurores : Laponie, et l'Islande. */
const underAurora = (point: GeoPoint) => inLapland(point) || (point.latitude >= 63 && point.longitude >= -25 && point.longitude <= -13);

/** Mois touchés par le séjour (1 à 12). */
function monthsOf(start: ISODate, end: ISODate): number[] {
  const first = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1;
  const last = Number(end.slice(0, 4)) * 12 + Number(end.slice(5, 7)) - 1;
  return Array.from({ length: Math.min(12, Math.max(0, last - first) + 1) }, (_, index) => ((first + index) % 12) + 1);
}

/** Activités à proposer pour ce séjour, dans l'ordre d'envie ; rien ailleurs, ni hors saison. */
export function polarKeysFor(center: GeoPoint | null, start: ISODate, end: ISODate): PolarKey[] {
  if (!center) return [];
  const months = monthsOf(start, end);
  const snow = inLapland(center) && months.some((month) => month === 12 || month <= 4);
  // De mai à août, les nuits sont trop claires pour voir une aurore.
  const dark = underAurora(center) && months.some((month) => month >= 9 || month <= 3);
  // Rennes et sauna : toute l'année en Laponie.
  return POLAR_KEYS.filter((key) => (key === 'aurora' ? dark : key === 'reindeer' || key === 'sauna' ? inLapland(center) : snow));
}

/** La carte d'une activité, au format des lieux. Elle n'a pas d'endroit précis : le centre sert de point, jamais montré. */
export function polarCard(key: PolarKey, name: string, center: GeoPoint): Place {
  const { kind, themes } = POLAR_IDEAS[key];
  return {
    id: polarId(key),
    city: null,
    name,
    kind,
    themes: [...themes],
    durationMin: null,
    price: null,
    priceNote: '',
    hours: '',
    description: '',
    address: '',
    escaleStars: null,
    bookingAdvised: false,
    source: 'catalog',
    latitude: center.latitude,
    longitude: center.longitude,
  };
}
