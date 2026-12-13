/**
 * Transforme la liste des participants du formulaire en identifiants
 * d'utilisateurs : les voyageurs qui n'existent pas encore en base sont créés
 * à ce moment-là (et seulement à l'enregistrement, pour ne rien créer si
 * l'on annule le formulaire).
 */
import type { ID, User } from '@/domain/types';
import { SIMULATED_TRAVELERS } from '@/domain/users';
import { createSimulatedUser, ensureSimulatedTravelers } from '@/services/users';

import type { ParticipantDraft } from './tripFormModel';

export async function resolveParticipants(participants: readonly ParticipantDraft[]): Promise<ID[]> {
  const ids: ID[] = [];
  let defaults: User[] | null = null;
  for (const draft of participants) {
    if (draft.userId) {
      ids.push(draft.userId);
      continue;
    }
    // Léa, Malik et Chloé sont partagés entre tous les voyages : on ne les crée qu'une fois.
    if (SIMULATED_TRAVELERS.some((traveler) => traveler.name === draft.name)) {
      defaults = defaults ?? (await ensureSimulatedTravelers());
      const known = defaults.find((user) => user.name === draft.name);
      if (known) {
        ids.push(known.id);
        continue;
      }
    }
    const created = await createSimulatedUser(draft.name);
    ids.push(created.id);
  }
  return Array.from(new Set(ids));
}
