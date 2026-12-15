/**
 * « Comment se déplacer ici ? » : réglage du voyage et ouverture des apps / sites de transport.
 *
 * - `setTripMobility` : SEUL le créateur du voyage choisit « Nous avons notre propre véhicule »
 *   (l'app ne propose alors plus rien) ou « Je veux des idées sur place ». Même règle côté base :
 *   déclencheur `trips_mobility_by_creator` (supabase/schema.sql).
 * - `openTransportOption` : tente l'app (`uber://`), puis le site officiel en https (avec le suivi d'un
 *   partenaire signé, s'il y en a un : `transportLink`). On n'interroge
 *   JAMAIS `canOpenURL` (dans Expo Go il répond « non » même quand l'app est installée).
 */
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { PARTNER_PROGRAMS } from '@/data/partners';
import { transportLink } from '@/domain/partners';
import { linkCandidates, TRIP_MOBILITIES, type TransportOption } from '@/domain/transport';
import type { ID, Trip, TripMobility } from '@/domain/types';

import { ServiceError } from './errors';

/**
 * Change la façon dont le groupe se déplace. `actorId` : la personne qui agit ; seul le créateur
 * du voyage peut le faire (`forbidden` sinon). Renvoie le voyage à jour.
 */
export async function setTripMobility(tripId: ID, mobility: TripMobility, actorId: ID): Promise<Trip> {
  const trip = db.get('trips', tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${tripId}`);
  if (trip.createdBy !== actorId) throw new ServiceError('forbidden', 'only the trip creator sets mobility');
  if (!TRIP_MOBILITIES.includes(mobility)) throw new ServiceError('invalid', `mobility ${String(mobility)}`);
  if ((trip.mobility ?? 'ideas') === mobility) return trip;
  const updated = db.update('trips', tripId, { mobility });
  if (!updated) throw new ServiceError('not-found', `trips/${tripId}`);
  return updated;
}

/**
 * Ouvre l'app du transport si elle est installée, sinon son site officiel. Ne lève jamais d'erreur :
 * renvoie `false` si rien ne s'ouvre (l'écran affiche alors un message).
 */
export async function openTransportOption(input: Pick<TransportOption, 'url' | 'appUrl'>): Promise<boolean> {
  const isWeb = Platform.OS === 'web';
  // Site d'un partenaire signé : le lien reçoit son suivi (sinon il reste tel quel). Voir src/domain/partners.ts.
  const option = { ...input, url: transportLink(input.url, PARTNER_PROGRAMS).url };
  // Navigateur : nouvel onglet, pour ne pas quitter Escale (frontière avec l'API du navigateur).
  // Sans « noopener » : avec lui, le navigateur renvoie toujours `null` et l'on ne saurait plus si un
  // bloqueur de fenêtres a agi. On coupe donc le lien avec Escale à la main (`opener = null`).
  const browserOpen = (globalThis as { open?: (url: string, target: string) => { opener: unknown } | null | undefined }).open;
  if (isWeb && typeof browserOpen === 'function') {
    const [url] = linkCandidates(option, true);
    if (!url) return false;
    try {
      const opened = browserOpen(url, '_blank');
      // Fenêtre bloquée : rien ne s'est ouvert, l'écran affiche « impossible d'ouvrir ».
      if (!opened) return false;
      opened.opener = null;
      return true;
    } catch {
      return false;
    }
  }
  for (const url of linkCandidates(option, isWeb)) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      // App absente : on essaie l'adresse suivante (le site officiel).
    }
  }
  return false;
}
