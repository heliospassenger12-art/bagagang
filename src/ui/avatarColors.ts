/**
 * Couleurs de l'écran « Mon avatar » : chaque rubrique a la sienne, comme les familles d'Explorer.
 * Couleurs d'illustration, identiques en clair et en sombre (comme `brand.ts`). `ink` : ce qui est écrit dessus.
 */
import type { AvatarSection } from '@/domain/avatar';

const LIGHT = '#FFFFFF';
const DARK = '#0B1418';

export const avatarSectionColors: Readonly<Record<AvatarSection | 'start', { fill: string; ink: string }>> = {
  start: { fill: '#0A7E8C', ink: LIGHT },
  face: { fill: '#E5502F', ink: LIGHT },
  hair: { fill: '#7B4FC9', ink: LIGHT },
  body: { fill: '#3A964A', ink: LIGHT },
  clothes: { fill: '#FFB52E', ink: DARK },
  extras: { fill: '#FF9DB6', ink: DARK },
  scene: { fill: '#2F6FD6', ink: LIGHT },
};

/** Le fond d'une vignette : un ciel clair, sur lequel toutes les peaux, les cheveux noirs et une chemise blanche se voient. */
export const avatarTile = '#CFE9EE';
