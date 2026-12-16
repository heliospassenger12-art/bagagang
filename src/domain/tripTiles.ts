/**
 * Raccourcis de la page d'un voyage, selon le moment : on ne montre d'entrée que ce qui sert
 * MAINTENANT (avant le départ, pendant, après) ; le reste attend derrière « Plus ».
 * Rien n'est retiré : l'ordre complet contient toujours tous les raccourcis.
 * Listes, Dépenses, Albums et Chat sont dans la barre d'onglets, toujours visibles.
 */
import type { TripStatus } from './dates';

export type TripTile =
  | 'planning'
  | 'wishes'
  | 'tickets'
  | 'itinerary'
  | 'discover'
  | 'transport'
  | 'memories'
  | 'postcards'
  | 'montage'
  | 'offline';

/** Raccourcis visibles d'entrée (le suivant est « Plus »). */
export const MAIN_TILE_COUNT = 5;

const ORDER: Record<TripStatus, readonly TripTile[]> = {
  // Avant : on prépare (programme, envies, billets, trajet) et on emporte tout hors ligne.
  upcoming: ['planning', 'wishes', 'tickets', 'itinerary', 'offline', 'discover', 'transport', 'memories', 'postcards', 'montage'],
  // Pendant : la journée, où aller, quoi faire autour, comment s'y rendre.
  ongoing: ['planning', 'itinerary', 'discover', 'transport', 'tickets', 'wishes', 'postcards', 'memories', 'montage', 'offline'],
  // Après : les souvenirs, le film, les cartes postales.
  past: ['memories', 'montage', 'postcards', 'planning', 'itinerary', 'tickets', 'wishes', 'discover', 'transport', 'offline'],
};

/**
 * Tous les raccourcis, dans l'ordre du moment. `transport` n'apparaît que si le voyage en a besoin
 * (`wantsTransportIdeas`). Les `MAIN_TILE_COUNT` premiers sont montrés d'entrée.
 */
export function orderedTripTiles(status: TripStatus, withTransport: boolean): TripTile[] {
  return ORDER[status].filter((tile) => withTransport || tile !== 'transport');
}
