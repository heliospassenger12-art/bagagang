import { useEffect } from 'react';

import { useBarColor } from '@/ui/barColor';
import { brand } from '@/ui/brand';

import type { LaunchVideoProps } from './LaunchVideo';
import { uncover } from './pageCover';

/**
 * Jumeau web de `LaunchVideo` : le film est dans la page, pas dans l'app (`scripts/web-app/ouverture.js`), pour commencer sans attendre
 * qu'elle soit téléchargée. Ici, on garde seulement la barre du haut couleur crème jusqu'à ce qu'il s'efface.
 */
export function LaunchVideo({ onDone }: LaunchVideoProps) {
  useBarColor(brand.colors.creme, true);
  useEffect(() => uncover(onDone), [onDone]);
  return null;
}
