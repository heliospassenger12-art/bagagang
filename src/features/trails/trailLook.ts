/** Mots, couleurs et adresses des sentiers, partagés par leurs pages. */
import type { Href } from 'expo-router';

import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
import { webSearchUrl } from '@/data/transport/build';
import { sharedEmergencyNumbers } from '@/domain/arrival';
import { effortOf, isTrailContinent, roundedMinutes, trailCell, walkMinutes, type Trail, type TrailKind, type TrailZone } from '@/domain/trails';
import type { GeoPoint } from '@/domain/itinerary';
import { durationLabel } from '@/features/discover/discoverDisplay';
import { countryLabel } from '@/features/ideas/ideaPaths';
import { LOCALE, t } from '@/i18n';
import type { IconName } from '@/ui';
import { familyColors } from '@/ui/familyColors';
import type { PictureStickerId } from '@/domain/postcardPictures';

export const TRAIL_LOOK: Readonly<Record<TrailKind, { colors: { fill: string; ink: string }; icon: IconName; sticker: PictureStickerId }>> = {
  walk: { colors: familyColors.nature, icon: 'walk', sticker: 'campfire' },
  trek: { colors: familyColors.see, icon: 'trail-sign', sticker: 'hotAir' },
  skitour: { colors: familyColors.fun, icon: 'triangle', sticker: 'chalet' },
  nordic: { colors: familyColors.snow, icon: 'snow', sticker: 'chalet' },
};

/** Pistes de fond : verte, bleue, rouge, noire ; sans couleur dite, du lagon. */
export const SLOPE_COLORS = ['#2E9E4F', '#1F6FD6', '#D9302F', '#1B1B1F'] as const;
export const slopeColor = (color: number) => SLOPE_COLORS[color] ?? familyColors.all.fill;

const number = (value: number, digits = 0) => value.toLocaleString(LOCALE, { maximumFractionDigits: digits });
export const kmText = (km: number) => t('trails.km', { value: number(km, km < 20 ? 1 : 0) });
export const metersText = (meters: number) => t('trails.altitude', { value: number(meters) });
/** Nombre de mètres seul, pour une phrase. */
export const plain = (value: number) => number(value);
export const kmPlain = (km: number) => number(km, km < 20 ? 1 : 0);

/** Durée : celle du parc si elle est donnée, sinon calculée. À ski, seulement la montée (400 m à l'heure). */
export function trailMinutes(trail: Trail): number {
  if (trail.kind === 'skitour') return roundedMinutes((trail.up / 400 + trail.km / 8) * 60);
  return trail.minutes || roundedMinutes(walkMinutes(trail.km, trail.up, trail.down));
}
export const timeText = (minutes: number) => durationLabel(roundedMinutes(minutes));

export function effortLabel(trail: Trail): string {
  if (trail.level > 0) return t(`trails.levels.l${Math.min(4, trail.level) as 1 | 2 | 3 | 4}`);
  return t(`trails.efforts.e${effortOf(trail)}`);
}

/** Sous le nom, sur une tuile : où, combien, combien de temps. */
export function trailHint(trail: Trail, awayKm?: number): string {
  const where = awayKm === undefined ? trail.town : awayKm >= 1 ? t('trails.away', { km: plain(awayKm) }) : trail.town;
  return [where, kmText(trail.km), trail.kind === 'skitour' ? `↑ ${metersText(trail.up)}` : timeText(trailMinutes(trail))].filter(Boolean).join(' · ');
}

const query = (params: Record<string, string | undefined>) =>
  Object.entries(params)
    .filter((entry): entry is [string, string] => !!entry[1])
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

export interface TrailPlace {
  name: string;
  point: GeoPoint;
  /** Ma position : elle reste en mémoire, jamais dans l'adresse de la page. */
  mine?: true;
}
export const trailsPath = (tripId?: string): Href => `/trails${tripId ? `?${query({ tripId })}` : ''}` as Href;
/** « Italie », « Europe ». */
export const zoneName = (zone: TrailZone): string => (isTrailContinent(zone) ? t(`trails.zones.${zone}`) : countryLabel(zone));
/** Hors d'Europe : papiers, permis, secours à vérifier. */
export const isFar = (country: string): boolean => TOP_ATLAS.countries[country]?.[1] !== 'EU';
/** Les secours des pays traversés ; « cherchez le numéro » quand on n'en est pas sûr. */
export function helpText(countries: readonly string[]): string {
  const [first] = countries.length ? sharedEmergencyNumbers(countries) : [];
  return !countries.length ? t('trails.info.help') : first ? t('trails.info.helpNumber', { number: first.number }) : t('trails.info.helpUnknown');
}
/** Sans endroit : les plus réputés d'un pays ou d'un continent (`zone`), la France si rien n'est dit. */
export const trailListPath = (kind: TrailKind, place?: TrailPlace | null, tripId?: string, zone?: TrailZone): Href =>
  `/trails/list?${query({ kind, tripId, zone: place ? undefined : zone, ...(place?.mine ? { near: 'me' } : place ? { place: place.name, lat: place.point.latitude.toFixed(3), lon: place.point.longitude.toFixed(3) } : {}) })}` as Href;
export const trailPath = (trail: Trail, tripId?: string): Href => `/trails/route?${query({ cell: trailCell(trail.start), id: trail.id, tripId })}` as Href;
export const trekPath = (id: string, tripId?: string): Href => `/trails/trek?${query({ id, tripId })}` as Href;
export const nordicPath = (id: string, tripId?: string): Href => `/trails/nordic?${query({ id, tripId })}` as Href;

/** Une recherche, jamais une adresse devinée : ces sites n'ouvrent pas leurs données. */
export const searchOf = (site: string, ...words: string[]) => webSearchUrl([site, ...words].filter(Boolean).join(' '));

/** Un endroit de la page, écrit dans l'adresse. */
export type TrailParams = { kind?: string; place?: string; near?: string; lat?: string; lon?: string; zone?: string; tripId?: string; id?: string; cell?: string };
