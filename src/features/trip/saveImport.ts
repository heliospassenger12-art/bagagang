import type { ShareSettings } from '@/domain/permissions';
import type { CurrencyCode, ID } from '@/domain/types';
import { importBooking, placeImportedEvent } from '@/services/bookingImport';
import { saveStay } from '@/services/savedStays';

import { staysToKeep, toImportInputs, type PendingImport } from './importBookingModel';

/**
 * Enregistre toutes les réservations importées dans un voyage existant, puis place les étapes sur la
 * carte d'après leur adresse SANS faire attendre l'écran (une recherche peut prendre quelques secondes).
 * `failed` : nombre d'éléments qui n'ont pas pu être ajoutés (les autres le sont) ; `ticketIds` : les billets créés.
 * « Enregistrer ce logement » le garde aussi dans « Mes logements », sur cet appareil seulement.
 * `share` : « Tout le gang » voit les logements et les activités ; trajets, billets et prix restent privés.
 */
export async function saveImport(
  tripId: ID,
  pending: PendingImport,
  tripCurrency: CurrencyCode,
  actorId: ID,
  share?: ShareSettings,
): Promise<{ failed: number; ticketIds: ID[] }> {
  const toPlace: { eventId: ID; address: string }[] = [];
  const ticketIds: ID[] = [];
  let failed = 0;
  for (const input of toImportInputs(pending, tripCurrency)) {
    const result = await importBooking(tripId, input, actorId, share);
    failed += result.failed;
    ticketIds.push(...result.ticketIds);
    if (result.eventId && input.event?.address) toPlace.push({ eventId: result.eventId, address: input.event.address });
  }
  for (const stay of staysToKeep(pending.items)) {
    await saveStay(actorId, stay, actorId).catch((error: unknown) => {
      console.warn('[import] logement non enregistré', error);
      failed += 1;
    });
  }
  void (async () => {
    // Une adresse à la fois : le téléphone refuse les recherches trop rapprochées.
    for (const { eventId, address } of toPlace) await placeImportedEvent(eventId, address, actorId);
  })();
  return { failed, ticketIds };
}
