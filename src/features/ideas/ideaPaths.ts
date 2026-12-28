import type { Href } from 'expo-router';

import { ALL_COUNTRIES } from '@/data/destinations';
import { ideaDestination, type IdeaCity } from '@/domain/ideas';
import type { ShelfKey } from '@/domain/shelves';
import type { Continent } from '@/domain/tops';

/** Ce que montre une liste entière. */
export type IdeaListKind = 'sights' | 'odd';

export const countryLabel = (code: string): string => ALL_COUNTRIES[code]?.name ?? code;

export const countryPath = (code: string): Href => `/ideas/${code}`;
export const countryListPath = (code: string, what: IdeaListKind | 'cities'): Href => `/ideas/${code}?all=${what}`;
export const zoneListPath = (zone: Continent | null, what: IdeaListKind): Href => `/ideas/list?what=${what}${zone ? `&zone=${zone}` : ''}`;

export function cityPath({ name, country, region, point }: Omit<IdeaCity, 'population'>, shelf?: ShelfKey): Href {
  const params = { name, country, region, lat: String(point.latitude), lon: String(point.longitude), ...(shelf ? { shelf } : null) };
  return `/ideas/city?${Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&')}` as Href;
}

/** « Nouveau voyage », avec la destination déjà écrite. */
export const newTripPath = (town: string, country: string): Href => `/trip/new?destination=${encodeURIComponent(ideaDestination(town, countryLabel(country)))}` as Href;
