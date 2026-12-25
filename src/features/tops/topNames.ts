import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
import type { TopPlace, TopScope } from '@/domain/tops';
import { t } from '@/i18n';

export function countryName(code: string): string {
  return TOP_ATLAS.countries[code]?.[0] ?? code;
}

/** Nom de l'endroit regardé : « Bretagne », « France », « Europe », « Monde ». */
export function scopeName(scope: TopScope): string {
  if (scope.region) return scope.region;
  if (scope.country) return countryName(scope.country);
  return scope.continent ? t(`tops.continents.${scope.continent}`) : t('tops.world');
}

const list = (values: readonly (string | null)[]) => [...new Set(values.filter((value): value is string => !!value))].join(', ');

/** Où est un lieu, sans répéter l'endroit déjà choisi : « Calvi · Corse · France ». */
export function placeWhere(place: TopPlace, scope: TopScope): string {
  const areas = scope.country ? place.areas.filter((area) => area.country === scope.country) : place.areas;
  const regions = list(areas.map((area) => area.region));
  // Un long sentier traverse trop de régions pour toutes les écrire.
  const shortRegions = areas.length > 3 ? null : regions;
  const countries = list(place.areas.map((area) => countryName(area.country)));
  return [place.town, scope.region ? null : shortRegions, scope.country ? null : countries].filter(Boolean).join(' · ');
}
