/**
 * Catalogue des transports : Rome (très complet), Paris, Barcelone, Lisbonne, Londres,
 * Amsterdam, New York, et des options génériques pour toute autre ville.
 */
import type { TransportCity } from '@/domain/transport';

import {
  AMSTERDAM_TRANSPORT,
  BARCELONA_TRANSPORT,
  LISBON_TRANSPORT,
  LONDON_TRANSPORT,
  NEW_YORK_TRANSPORT,
  PARIS_TRANSPORT,
} from './cities';
import { genericTransportCity } from './generic';
import { ROME_TRANSPORT } from './rome';

export const TRANSPORT_CITIES: readonly TransportCity[] = [
  ROME_TRANSPORT,
  PARIS_TRANSPORT,
  BARCELONA_TRANSPORT,
  LISBON_TRANSPORT,
  LONDON_TRANSPORT,
  AMSTERDAM_TRANSPORT,
  NEW_YORK_TRANSPORT,
];

export { genericTransportCity };
