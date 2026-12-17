/**
 * Personnes prévues d'un voyage (pas encore inscrites) : prénoms donnés par le créateur.
 * Logique PURE, testée dans plannedGuests.test.ts.
 */
import type { PlannedGuest, Trip } from './types';

/** Au-delà, c'est une erreur de saisie. */
export const MAX_PLANNED_GUESTS = 100;
const MAX_NAME = 40;

/**
 * Nettoie une liste saisie : espaces retirés, noms vides et doublons (même nom, casse ignorée)
 * écartés, longueur bornée. `makeId` donne un identifiant aux nouveaux noms ; un nom déjà présent
 * dans `previous` garde le sien (un ami qui a déjà dit « C'est moi » n'est pas recréé).
 */
export function normalizePlannedGuests(
  names: readonly string[],
  previous: readonly PlannedGuest[],
  makeId: () => string,
): PlannedGuest[] {
  const seen = new Set<string>();
  const out: PlannedGuest[] = [];
  for (const raw of names) {
    const name = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    const key = name.toLocaleLowerCase('fr');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    const kept = previous.find((guest) => guest.name.toLocaleLowerCase('fr') === key);
    out.push(kept ? { id: kept.id, name } : { id: makeId(), name });
    if (out.length >= MAX_PLANNED_GUESTS) break;
  }
  return out;
}

/** Personnes prévues d'un voyage (liste vide si aucune, ou si la valeur lue est abîmée). */
export function plannedGuestsOf(trip: Pick<Trip, 'plannedGuests'>): PlannedGuest[] {
  const list = Array.isArray(trip.plannedGuests) ? trip.plannedGuests : [];
  return list.filter(
    (guest): guest is PlannedGuest =>
      !!guest && typeof guest.id === 'string' && typeof guest.name === 'string' && guest.name.trim().length > 0,
  );
}

/** Nombre de personnes du voyage : participants + personnes prévues. */
export function tripHeadcount(trip: Pick<Trip, 'memberIds' | 'plannedGuests'>): number {
  return trip.memberIds.length + plannedGuestsOf(trip).length;
}
