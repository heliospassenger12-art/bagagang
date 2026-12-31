/**
 * MON budget de chaque voyage, rangé dans ma fiche privée (`UserProfile.tripBudgets`) : personne d'autre ne la lit, et elle ne voyage que
 * scellée avec ma clé. Le montrer au gang est un geste à part (`shareMyBudget`, `discover.ts`).
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { withTripBudget } from '@/domain/budget';
import { profileOf } from '@/domain/profile';
import type { ID, TripBudget } from '@/domain/types';

/** Range mon budget d'un voyage, ou l'oublie avec `null`. La fiche se crée au premier budget. */
export function keepTripBudget(tripId: ID, budget: TripBudget | null, actorId: ID): void {
  const profile = profileOf(db.list('profiles'), actorId);
  if (profile) {
    if (!budget && !Object.hasOwn(profile.tripBudgets ?? {}, tripId)) return;
    db.update('profiles', profile.id, { tripBudgets: withTripBudget(profile.tripBudgets, tripId, budget) });
  } else if (budget) {
    db.insert('profiles', { ...newEntity(), userId: actorId, homeCurrency: null, themes: [], tripBudgets: withTripBudget(undefined, tripId, budget) });
  }
}
