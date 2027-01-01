/**
 * Petite fabrique pour écrire le catalogue de façon lisible : une ligne par lieu.
 * Les textes du catalogue sont des DONNÉES éditoriales (comme le voyage de démonstration),
 * pas des textes d'interface.
 */
import { TWIN_FAME } from './twinFame';
import type { Place, PlaceKind, PriceLevel } from '@/domain/places';
import type { InterestTheme } from '@/domain/types';

export interface PlaceExtras {
  /** Durée conseillée (minutes). */
  d: number;
  /** Prix : 0 gratuit, 1 €, 2 €€, 3 €€€. */
  p: PriceLevel;
  /** Précision sur le prix. */
  pn?: string;
  /** Horaires indicatifs. */
  h: string;
  /** Coup de cœur Escale : 1 à 5 étoiles (sélection de la rédaction). */
  s: 1 | 2 | 3 | 4 | 5;
  /** Adresse. */
  a: string;
  /** Réservation conseillée. */
  b?: boolean;
}

/** Fabrique de lieux pour une ville : `place('rome')('rome-colosseum', 'Colisée', …)`. */
export function placeFactory(city: string) {
  return (
    id: string,
    name: string,
    kind: PlaceKind,
    themes: InterestTheme[],
    latitude: number,
    longitude: number,
    extras: PlaceExtras,
    description: string,
  ): Place => ({
    id,
    city,
    name,
    kind,
    themes,
    latitude,
    longitude,
    durationMin: extras.d,
    price: extras.p,
    priceNote: extras.pn ?? '',
    hours: extras.h,
    description,
    address: extras.a,
    escaleStars: extras.s,
    bookingAdvised: extras.b ?? false,
    source: 'catalog',
    ...(TWIN_FAME[id] ? { renown: TWIN_FAME[id] } : {}),
  });
}

/**
 * Fabrique des lieux GÉNÉRÉS (docs/destinations/gen.py) : fiche Wikidata, étoiles = notoriété,
 * texte de Wikipédia. Ni prix, ni horaires, ni adresse, ni durée : les sources ne les donnent pas.
 */
export function wikiPlaceFactory(city: string) {
  return (
    wikidata: string,
    name: string,
    kind: PlaceKind,
    themes: InterestTheme[],
    latitude: number,
    longitude: number,
    stars: 1 | 2 | 3 | 4 | 5,
    description: string,
    commonsFile: string | null,
    wikipedia: string | null,
    fame = 0,
  ): Place => ({
    id: `${city}-${wikidata.toLowerCase()}`,
    city,
    name,
    kind,
    themes,
    latitude,
    longitude,
    durationMin: null,
    price: null,
    priceNote: '',
    hours: '',
    description,
    address: '',
    escaleStars: stars,
    bookingAdvised: false,
    source: 'catalog',
    wikidata,
    commonsFile,
    wikipedia,
    fame,
  });
}
