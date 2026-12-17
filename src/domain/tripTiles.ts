/**
 * Raccourcis de la page d'un voyage, selon le moment : tous sont visibles, et ce qui sert
 * MAINTENANT (avant le départ, pendant, après) passe en premier.
 * Listes, Dépenses, Albums et Chat sont dans la barre d'onglets, toujours visibles.
 * Regroupements : « Programme » = planning + itinéraire (bascule en haut de l'écran) ;
 * « Souvenirs » = photos + films + cartes postales ; les envies sont en tête d'« Activités » ;
 * « Hors ligne » est un encadré en bas de la page du voyage (pas une tuile).
 */
import type { TripStatus } from './dates';

export type TripTile = 'planning' | 'tickets' | 'discover' | 'transport' | 'memories';

const ORDER: Record<TripStatus, readonly TripTile[]> = {
  // Avant : on prépare (programme, billets), puis les idées sur place.
  upcoming: ['planning', 'tickets', 'discover', 'transport', 'memories'],
  // Pendant : la journée, quoi faire autour, comment s'y rendre.
  ongoing: ['planning', 'discover', 'transport', 'tickets', 'memories'],
  // Après : les souvenirs d'abord.
  past: ['memories', 'planning', 'tickets', 'discover', 'transport'],
};

/**
 * Tous les raccourcis, dans l'ordre du moment. `transport` n'apparaît que si le voyage en a besoin
 * (`wantsTransportIdeas`).
 */
export function orderedTripTiles(status: TripStatus, withTransport: boolean): TripTile[] {
  return ORDER[status].filter((tile) => withTransport || tile !== 'transport');
}
