import type { Journey } from '@/domain/journey';

/**
 * Le trajet que l'on regarde AVANT de le montrer (« Aperçu »). Gardé en mémoire le temps d'aller sur la carte 3D : rien
 * n'est enregistré, rien n'est envoyé. Page rechargée : il n'y a plus d'aperçu, l'écran montre le gang.
 */
let draft: Journey | null = null;

export function setPreview(journey: Journey): void {
  draft = journey;
}

export const readPreview = (): Journey | null => draft;
