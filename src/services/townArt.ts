/** Le dessin d'une ville : celui des grandes destinations, posé dans l'app, sinon celui du site (`public/villes-dessins/`). Toujours une illustration, jamais une photo. */
import type { ImageSourcePropType } from 'react-native';

import { destinationArt } from '@/data/destinationArt';
import { DESTINATIONS } from '@/data/destinations';
import { TOWN_ART } from '@/data/townArt';
import { findDestination } from '@/domain/destinations';
import { townArtKey } from '@/domain/towns';

import { siteFile } from './openFiles';

export function townArt(name: string, country: string): ImageSourcePropType | null {
  const known = findDestination(name, DESTINATIONS);
  const drawn = known?.country === country ? destinationArt(known.key) : null;
  if (drawn) return drawn;
  const key = townArtKey(country, name);
  const url = TOWN_ART.has(key) ? siteFile(`villes-dessins/${key}.webp`) : null;
  return url ? { uri: url } : null;
}
