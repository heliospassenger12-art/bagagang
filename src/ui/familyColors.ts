/**
 * La couleur de chaque famille d'Explorer (« Bien manger », « Nature »…) : le bandeau sous son image.
 * Couleurs d'illustration, identiques en mode clair et sombre (comme `brand.ts`). `ink` : le nom écrit dessus.
 */
import type { ExploreKey } from '@/domain/families';

const LIGHT = '#FFFFFF';
const DARK = '#0B1418';

export const familyColors: Readonly<Record<ExploreKey, { fill: string; ink: string }>> = {
  see: { fill: '#E5502F', ink: LIGHT },
  eat: { fill: '#FFB52E', ink: DARK },
  nature: { fill: '#3A964A', ink: LIGHT },
  fun: { fill: '#7B4FC9', ink: LIGHT },
  out: { fill: '#C2337A', ink: LIGHT },
  relax: { fill: '#148F86', ink: LIGHT },
  shop: { fill: '#FF9DB6', ink: DARK },
  events: { fill: '#2F6FD6', ink: LIGHT },
  snow: { fill: '#6CC3F0', ink: DARK },
  gang: { fill: '#D9481F', ink: LIGHT },
  all: { fill: '#0A7E8C', ink: LIGHT },
  baby: { fill: '#FFD27A', ink: DARK },
  child: { fill: '#9ADB57', ink: DARK },
  pet: { fill: '#A8642F', ink: LIGHT },
};
