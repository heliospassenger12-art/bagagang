import type { CurrencyCode, ID } from '@/domain/types';
import { importBooking, placeImportedEvent, type BookingImportResult } from '@/services/bookingImport';

import { toImportInput, type PendingImport } from './importBookingModel';

/**
 * Enregistre un import validé dans un voyage existant, puis place l'étape sur la carte d'après
 * l'adresse SANS faire attendre l'écran (la recherche d'adresse peut prendre quelques secondes).
 */
export async function saveImport(
  tripId: ID,
  pending: PendingImport,
  tripCurrency: CurrencyCode,
  actorId: ID,
): Promise<BookingImportResult> {
  const input = toImportInput(pending, tripCurrency);
  const result = await importBooking(tripId, input, actorId);
  const address = input.event?.address ?? '';
  if (result.eventId && address) void placeImportedEvent(result.eventId, address, actorId);
  return result;
}
