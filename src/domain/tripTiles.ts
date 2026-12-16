/**
 * Raccourcis de la page d'un voyage, selon le moment : tous sont visibles, et ce qui sert
 * MAINTENANT (avant le départ, pendant, après) passe en premier. « Documents légaux » reste TOUJOURS
 * en tête : on doit pouvoir montrer ses papiers en un geste.
 * Listes, Dépenses, Albums et Chat sont dans la barre d'onglets, toujours visibles.
 */
import type { TripStatus } from './dates';

export type TripTile =
  | 'documents'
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

const ORDER: Record<TripStatus, readonly TripTile[]> = {
  // Avant : on prépare (programme, envies, billets, trajet) et on emporte tout hors ligne.
  upcoming: ['documents', 'planning', 'wishes', 'tickets', 'itinerary', 'offline', 'discover', 'transport', 'memories', 'postcards', 'montage'],
  // Pendant : la journée, où aller, quoi faire autour, comment s'y rendre.
  ongoing: ['documents', 'planning', 'itinerary', 'discover', 'transport', 'tickets', 'wishes', 'postcards', 'memories', 'montage', 'offline'],
  // Après : les souvenirs, le film, les cartes postales.
  past: ['documents', 'memories', 'montage', 'postcards', 'planning', 'itinerary', 'tickets', 'wishes', 'discover', 'transport', 'offline'],
};

/**
 * Tous les raccourcis, dans l'ordre du moment. `transport` n'apparaît que si le voyage en a besoin
 * (`wantsTransportIdeas`).
 */
export function orderedTripTiles(status: TripStatus, withTransport: boolean): TripTile[] {
  return ORDER[status].filter((tile) => withTransport || tile !== 'transport');
}
