/**
 * Hors ligne : contrôle de ce qui est réellement enregistré sur le téléphone.
 *
 * Tout ce que contient un voyage est déjà sur l'appareil (base locale + fichiers dans le dossier de
 * l'app) ; rien n'est « à télécharger ». Ce service répond à la question « est-ce que tout est bien
 * là ? » : il compte les éléments, mesure la place occupée et repère les fichiers introuvables.
 *
 * Confidentialité : le contrôle se fait TOUJOURS pour une identité (`viewerId`) et ne porte que sur
 * ce qu'elle a le droit de voir. Un autre participant ne peut donc pas deviner l'existence ni le
 * poids d'éléments privés. Le tri est fait par `selectVisibleTripData` (src/domain/offline.ts).
 *
 * Demain, avec le compte en ligne, ce même rapport dira aussi ce qui reste à synchroniser.
 */
import { Platform } from 'react-native';

import { db, nowIso } from '@/data/db';
import {
  buildOfflineInventory,
  buildOfflineReport,
  inventoryFilePaths,
  selectVisibleTripData,
  type OfflineFileState,
  type OfflineReport,
  type TripRows,
  type VisibleTripData,
} from '@/domain/offline';
import type { ID, ISODateTime } from '@/domain/types';

import { fileSize } from './files';
import { requireTripMember } from './guards';

/** Rapport d'un contrôle, pour une personne et à un instant donnés. */
export interface OfflineCheck extends OfflineReport {
  tripId: ID;
  viewerId: ID;
  checkedAt: ISODateTime;
}

/** Vrai pour une adresse complète (navigateur : `blob:`, `data:`, `http:`), impossible à mesurer. */
function isAbsoluteUri(path: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('/');
}

/** Toutes les lignes d'un voyage, telles qu'elles sont en base (privées et partagées mélangées). */
function tripRows(tripId: ID): TripRows {
  const inTrip = (row: { tripId: ID }) => row.tripId === tripId;
  return {
    checklists: db.list('checklists', inTrip),
    checklistItems: db.list('checklistItems', inTrip),
    expenses: db.list('expenses', inTrip),
    planEvents: db.list('planEvents', inTrip),
    tickets: db.list('tickets', inTrip),
    albums: db.list('albums', inTrip),
    media: db.list('media', inTrip),
    messages: db.list('messages', inTrip),
    postcards: db.list('postcards', inTrip),
    montages: db.list('montages', inTrip),
  };
}

/**
 * Ce que `viewerId` voit du voyage. Refuse (`forbidden`) une personne qui n'y participe pas et
 * signale (`not-found`) un voyage supprimé. Sert au contrôle hors ligne et au carnet de voyage.
 */
export function visibleTripData(tripId: ID, viewerId: ID): VisibleTripData {
  const trip = requireTripMember(tripId, viewerId);
  return selectVisibleTripData(tripRows(tripId), trip, viewerId);
}

/** État d'un fichier sur le téléphone. Ne lève jamais d'erreur. */
async function fileState(path: string): Promise<OfflineFileState> {
  // Dans un navigateur il n'y a pas de dossier d'app : on ne peut ni mesurer ni dire « manquant ».
  if (Platform.OS === 'web' || isAbsoluteUri(path)) return { status: 'unknown' };
  try {
    const bytes = await fileSize(path);
    return bytes === null ? { status: 'missing' } : { status: 'present', bytes };
  } catch {
    return { status: 'unknown' };
  }
}

/**
 * Contrôle hors ligne d'un voyage, tel que le voit `viewerId` : par catégorie (listes, dépenses,
 * planning et itinéraire, billets, albums, chat, cartes postales, montages), le nombre d'éléments
 * visibles, les fichiers utilisés, la place occupée et les fichiers manquants.
 * Dans un navigateur, les tailles sont inconnues (`sizesKnown` faux) sans que ce soit une erreur.
 */
export async function getOfflineReport(tripId: ID, viewerId: ID): Promise<OfflineCheck> {
  const inventory = buildOfflineInventory(visibleTripData(tripId, viewerId));
  const paths = inventoryFilePaths(inventory);
  const states = new Map<string, OfflineFileState>();
  const results = await Promise.all(paths.map((path) => fileState(path)));
  paths.forEach((path, index) => states.set(path, results[index]));
  return { ...buildOfflineReport(inventory, states), tripId, viewerId, checkedAt: nowIso() };
}
