/**
 * Menu de la page « Voyage », sous le fil. Avant le départ : des lignes sobres, les souvenirs repliés derrière
 * « Photos et souvenirs » (tout en bas). Dès le premier jour du voyage, et après : les souvenirs passent en tête,
 * dépliés (Photos, Films, Cartes). « Hors ligne » a toujours sa propre ligne : elle sert surtout AVANT de partir.
 * Programme, Explorer, Dépenses et Groupe sont dans la barre d'onglets, jamais répétés ici.
 */
import type { TripStatus } from './dates';

/** `tickets` mène aussi aux papiers d'entrée ; `daily` aux courses et pharmacies autour du logement ; `memories` aux photos, films et cartes postales. */
export type TripMenuRow = 'tickets' | 'lists' | 'transport' | 'daily' | 'offline' | 'memories';

export interface TripMenu {
  /** Souvenirs dépliés, en tête. */
  memoriesFirst: boolean;
  rows: TripMenuRow[];
}

/** `transport` n'apparaît que si le voyage en a besoin (`wantsTransportIdeas`). */
export function tripMenu(status: TripStatus, withTransport: boolean): TripMenu {
  const rows: TripMenuRow[] = withTransport ? ['tickets', 'lists', 'transport', 'daily', 'offline'] : ['tickets', 'lists', 'daily', 'offline'];
  return status === 'upcoming' ? { memoriesFirst: false, rows: [...rows, 'memories'] } : { memoriesFirst: true, rows };
}
