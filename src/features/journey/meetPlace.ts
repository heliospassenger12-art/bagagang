import { Platform } from 'react-native';

import type { Journey } from '@/domain/journey';
import { t } from '@/i18n';

/**
 * L'endroit où aller chercher quelqu'un, dans Plans ou Google Maps. On y cherche son NOM (« Aéroport Luxembourg ») : le
 * point gardé par le trajet est arrondi au kilomètre, il ne mènerait pas à la bonne porte.
 */
export function meetPlaceUrl({ vehicle, to }: Pick<Journey, 'vehicle' | 'to'>, platform: string = Platform.OS): string {
  const name = encodeURIComponent(t(`journey.meet.place.${vehicle}`, { name: to.name }));
  if (platform === 'ios') return `https://maps.apple.com/?q=${name}&sll=${to.latitude},${to.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${name}`;
}
