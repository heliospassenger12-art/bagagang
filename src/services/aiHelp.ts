/**
 * Coup de main de l'IA pour « Organiser le séjour » : appel de la fonction serveur `organiser`
 * (supabase/functions/organiser), qui interroge Claude avec la clé du propriétaire du projet.
 *
 * - Seulement connecté à son compte, pour un voyage EN LIGNE, et en son propre nom.
 * - Ne part que la destination, le mois et le titre des envies (`hintsRequest`).
 * - La réponse est revérifiée (`sanitizeHints`) : une envie inventée ou un champ bizarre est jeté.
 * - Mêmes envies → même réponse gardée en mémoire : pas de nouvel appel (ni de nouveau coût).
 */
import { FunctionsHttpError } from '@supabase/supabase-js';

import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { hintsCacheKey, hintsRequest, sanitizeHints, type AiHintsRequest, type WishHint } from '@/domain/aiHints';
import type { DraftWish } from '@/domain/programDraft';
import type { ID } from '@/domain/types';

import { requireTripMember } from './guards';
import { isBackendConfigured, supabaseClient } from './sync/client';
import { mainDestination } from '@/domain/roadTrip';

/** Pourquoi l'IA n'a pas pu aider (l'écran en tire une phrase simple). */
export type AiHelpProblem = 'needs-account' | 'limit' | 'unavailable' | 'network';

export class AiHelpError extends Error {
  readonly problem: AiHelpProblem;

  constructor(problem: AiHelpProblem) {
    super(`ai-help: ${problem}`);
    this.name = 'AiHelpError';
    this.problem = problem;
  }
}

/** Réponse brute de la fonction serveur ; `status` à `null` quand le serveur n'a pas répondu. */
export type AiInvoker = (body: AiHintsRequest) => Promise<{ data: unknown; status: number | null }>;

async function defaultInvoker(body: AiHintsRequest): Promise<{ data: unknown; status: number | null }> {
  const client = supabaseClient();
  if (!client) return { data: null, status: 503 };
  try {
    const { data, error } = await client.functions.invoke('organiser', { body });
    if (!error) return { data, status: 200 };
    if (error instanceof FunctionsHttpError) {
      const status = (error.context as { status?: unknown } | undefined)?.status;
      return { data: null, status: typeof status === 'number' ? status : 500 };
    }
    return { data: null, status: null };
  } catch {
    return { data: null, status: null };
  }
}

/** L'IA est-elle proposée ici ? (compte relié, voyage en ligne, on agit en son nom). */
export function canUseAi(tripId: ID, actorId: ID, configured: boolean = isBackendConfigured()): boolean {
  const state = syncState.get();
  return configured && state.accountUserId !== null && state.accountUserId === actorId && syncState.isTripOnline(tripId);
}

const cache = new Map<string, WishHint[]>();

/** Pour les tests. */
export function clearAiHelpCache(): void {
  cache.clear();
}

/**
 * Indications de l'IA pour ces envies (durée, moment, dehors ou non). Lève `AiHelpError`.
 * `configured` et `invoke` ne servent qu'aux tests.
 */
export async function askWishHints(
  tripId: ID,
  wishes: readonly DraftWish[],
  actorId: ID,
  options: { invoke?: AiInvoker; configured?: boolean } = {},
): Promise<WishHint[]> {
  const trip = requireTripMember(tripId, actorId);
  if (!canUseAi(tripId, actorId, options.configured ?? isBackendConfigured()) || session.get().currentUserId !== actorId) {
    throw new AiHelpError('needs-account');
  }
  // Road trip : la première étape seulement (on n'envoie qu'une ville).
  const request = hintsRequest(tripId, mainDestination(trip.destination), trip.startDate, wishes);
  if (!request) return [];
  const key = hintsCacheKey(request);
  const cached = cache.get(key);
  if (cached) return cached;

  const { data, status } = await (options.invoke ?? defaultInvoker)(request);
  if (status === null) throw new AiHelpError('network');
  if (status === 429) throw new AiHelpError('limit');
  if (status === 401) throw new AiHelpError('needs-account');
  if (status !== 200) throw new AiHelpError('unavailable');
  const hints = sanitizeHints(data, request.wishes.map((wish) => wish.key));
  if (hints.length === 0) throw new AiHelpError('unavailable');
  cache.set(key, hints);
  return hints;
}
