/**
 * « Vous êtes quatre, les comptes n'en connaissent qu'un » : les adultes annoncés dans « Qui vient ? » reçoivent un prénom et entrent
 * dans les comptes (personnes prévues, `plannedGuests.ts`). Les enfants n'y entrent pas d'office : leur part est celle de leurs parents.
 */
import { db } from '@/data/db';
import { splitEqually } from '@/domain/splits';
import { plannedGuestsOf, tripHeadcount } from '@/domain/plannedGuests';
import type { ID, Trip } from '@/domain/types';

import { useParty } from './companions';
import { canCountGuests, updateExpense } from './expenses';
import { setPlannedGuests } from './trips';

/** Adultes annoncés que les comptes ne connaissent pas encore ; 0 pour qui ne peut pas les nommer. */
export function useMissingAdults(trip: Trip, userId: ID): number {
  const { adults } = useParty(trip, userId);
  return trip.createdBy === userId && canCountGuests(trip.id) ? Math.max(0, adults - tripHeadcount(trip)) : 0;
}

/** Tout le monde, pour une dépense partagée entre tous : les participants, puis les amis sans l'app. */
export function everyoneOf(trip: Trip): ID[] {
  return [...trip.memberIds, ...(canCountGuests(trip.id) ? plannedGuestsOf(trip).map((guest) => guest.id) : [])];
}

/**
 * Ajoute ces prénoms. Une dépense commune notée quand on était seul n'était partagée avec personne : elle se partage alors entre tous.
 * Les autres ne changent pas. Renvoie les identifiants ajoutés.
 */
export async function namePeople(tripId: ID, names: readonly string[], actorId: ID): Promise<{ added: ID[]; shared: number }> {
  const before = db.get('trips', tripId);
  const known = before ? everyoneOf(before) : [];
  const trip = await setPlannedGuests(tripId, [...(before ? plannedGuestsOf(before).map((guest) => guest.name) : []), ...names], actorId);
  const everyone = everyoneOf(trip);
  const added = everyone.filter((id) => !known.includes(id));
  let shared = 0;
  if (known.length === 1 && added.length > 0) {
    const alone = db.list('expenses', (row) => row.tripId === tripId && row.kind === 'expense' && row.visibility === 'group' && row.splitMode === 'equal' && row.shares.length === 1 && row.shares[0]?.userId === actorId);
    for (const { title, amountMinor, currency, rateToBase, paidBy, category, date, note, id } of alone) {
      await updateExpense(id, { title, amountMinor, currency, rateToBase, paidBy, category, date, note, splitMode: 'equal', shares: splitEqually(amountMinor, everyone) }, actorId);
      shared += 1;
    }
  }
  return { added, shared };
}
