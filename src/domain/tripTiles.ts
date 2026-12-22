/**
 * Raccourcis de la page « Voyage », en deux groupes : « Préparer » et « Garder ». Tous sont visibles.
 * Avant et pendant le voyage, on prépare d'abord ; après, les souvenirs passent devant.
 * Programme, Explorer, Dépenses et Groupe sont dans la barre d'onglets, jamais répétés ici.
 */
import type { TripStatus } from './dates';

export type TripTile = 'tickets' | 'lists' | 'transport' | 'papers' | 'photos' | 'films' | 'postcards' | 'offline';

export interface TripTileGroup {
  key: 'prepare' | 'keep';
  tiles: TripTile[];
}

/** `transport` n'apparaît que si le voyage en a besoin (`wantsTransportIdeas`). */
export function tripTileGroups(status: TripStatus, withTransport: boolean): TripTileGroup[] {
  const prepare: TripTileGroup = {
    key: 'prepare',
    tiles: withTransport ? ['tickets', 'lists', 'transport', 'papers'] : ['tickets', 'lists', 'papers'],
  };
  const keep: TripTileGroup = { key: 'keep', tiles: ['photos', 'films', 'postcards', 'offline'] };
  return status === 'past' ? [keep, prepare] : [prepare, keep];
}
