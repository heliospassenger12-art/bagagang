/**
 * Affichage des transports : icône par moyen, couleur par famille, adresse de l'écran.
 * Les couleurs sont des TONS du thème : correctes en clair comme en sombre.
 */
import type { TransportCategory, TransportKind, TransportOption } from '@/domain/transport';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import type { IconName, Tone } from '@/ui';

export const KIND_ICONS: Record<TransportKind, IconName> = {
  walk: 'walk-outline',
  metro: 'subway-outline',
  bus: 'bus-outline',
  tram: 'train-outline',
  transitPass: 'card-outline',
  planner: 'git-branch-outline',
  train: 'train-outline',
  airportTrain: 'airplane-outline',
  airportBus: 'bus-outline',
  taxi: 'car-outline',
  rideHailing: 'phone-portrait-outline',
  carpool: 'people-outline',
  coach: 'bus-outline',
  carRental: 'key-outline',
  carSharing: 'car-sport-outline',
  scooter: 'flash-outline',
  bike: 'bicycle-outline',
  moped: 'speedometer-outline',
  ferry: 'boat-outline',
};

export const CATEGORY_ICONS: Record<TransportCategory, IconName> = {
  transit: 'subway-outline',
  taxi: 'car-outline',
  micro: 'bicycle-outline',
  walk: 'walk-outline',
  car: 'key-outline',
  longDistance: 'train-outline',
  water: 'boat-outline',
};

export const CATEGORY_TONES: Record<TransportCategory, Tone> = {
  transit: 'primary',
  taxi: 'warning',
  micro: 'success',
  walk: 'success',
  car: 'private',
  longDistance: 'accent',
  water: 'primary',
};

/** Paramètres de l'écran « Comment se déplacer ici ? ». */
export interface TransportRouteParams {
  /** Ville à afficher (clé du catalogue). */
  city?: string;
  /** Événement d'arrivée (vol, train…) à mettre en avant. */
  arrival?: ID;
  /** Trajet entre deux étapes. */
  from?: ID;
  to?: ID;
  meters?: number;
}

/** `/trip/<id>/transport?arrival=…` */
export function transportPath(tripId: ID, params: TransportRouteParams = {}): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `/trip/${tripId}/transport${query ? `?${query}` : ''}`;
}

/** Lien vers une recherche web (ville hors catalogue) plutôt qu'un site officiel. */
export function isSearchUrl(url: string): boolean {
  return url.startsWith('https://www.google.com/search');
}

/** Texte du bouton : « Ouvrir l'app Uber », « Voir le site officiel », « Rechercher en ligne »… */
export function openLabel(option: Pick<TransportOption, 'kind' | 'name' | 'url' | 'appUrl'>): string {
  if (option.kind === 'walk') return t('transport.option.walkOpen');
  if (isSearchUrl(option.url)) return t('transport.option.search');
  if (option.appUrl) return t('transport.option.openApp', { name: option.name });
  return t('transport.option.openSite');
}

/** `city` : type et prix (« Métro · Environ 1,85 € »). `arrival` : durée et prix, ce qui départage deux trajets. */
export type OptionLineStyle = 'city' | 'arrival';

/**
 * La ligne sous le nom d'une option ; à défaut de prix, son résumé. Le type n'est pas répété quand
 * le nom le dit déjà (« Métro de Lisbonne »). Le détail déplié montre tout.
 */
export function optionLine(option: TransportOption, style: OptionLineStyle = 'city'): string {
  const kind = t(`transport.kinds.${option.kind}`);
  const saidByName = option.name.toLowerCase().includes(kind.slice(0, 4).toLowerCase());
  const first = (style === 'arrival' ? option.duration : undefined) ?? (saidByName ? undefined : kind);
  return [first, option.price ?? option.summary].filter(Boolean).join(' · ');
}
