/**
 * Événements locaux pour « Organiser » : appel de la fonction serveur `evenements`
 * (supabase/functions/evenements), qui interroge Ticketmaster avec la clé du propriétaire du projet.
 *
 * - Seulement connecté à son compte, pour un voyage EN LIGNE, et en son propre nom (comme l'IA).
 * - Ne part que le point arrondi (≈ 1 km) et les dates (`eventsRequest`) : ni prénom, ni position exacte.
 * - La réponse est revérifiée (`sanitizeEvents`) : rien d'inventé, lien officiel obligatoire.
 * - Même demande → même réponse gardée en mémoire le temps de la session (pas de nouvel appel).
 * Sans compte ni service, l'écran propose une recherche web neutre (`eventsSearchUrl`).
 */
import { FunctionsHttpError } from '@supabase/supabase-js';

import { session } from '@/data/session';
import { webSearchUrl } from '@/data/transport/build';
import { eventsCacheKey, eventsRequest, eventsSearchQuery, sanitizeEvents, type EventsRequest, type LocalEvent } from '@/domain/localEvents';
import type { GeoPoint } from '@/domain/itinerary';
import type { ID, ISODate } from '@/domain/types';

import type { AiHelpProblem } from './aiHelp';
import { canUseAi } from './aiHelp';
import { requireTripMember } from './guards';
import { isBackendConfigured, supabaseClient } from './sync/client';
import { openTransportOption } from './transport';

export class LocalEventsError extends Error {
  readonly problem: AiHelpProblem;

  constructor(problem: AiHelpProblem) {
    super(`local-events: ${problem}`);
    this.name = 'LocalEventsError';
    this.problem = problem;
  }
}

/** Réponse brute de la fonction serveur ; `status` à `null` quand le serveur n'a pas répondu. */
export type EventsInvoker = (body: EventsRequest) => Promise<{ data: unknown; status: number | null }>;

async function defaultInvoker(body: EventsRequest): Promise<{ data: unknown; status: number | null }> {
  const client = supabaseClient();
  if (!client) return { data: null, status: 503 };
  try {
    const { data, error } = await client.functions.invoke('evenements', { body });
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

/** La recherche d'événements est-elle proposée ici ? (mêmes conditions que l'IA). */
export function canFindEvents(tripId: ID, actorId: ID, configured: boolean = isBackendConfigured()): boolean {
  return canUseAi(tripId, actorId, configured);
}

const cache = new Map<string, LocalEvent[]>();

/** Pour les tests. */
export function clearLocalEventsCache(): void {
  cache.clear();
}

/**
 * Événements pendant `days` autour de `point`. Lève `LocalEventsError`.
 * `configured` et `invoke` ne servent qu'aux tests.
 */
export async function findLocalEvents(
  tripId: ID,
  point: GeoPoint | null,
  days: readonly ISODate[],
  actorId: ID,
  options: { invoke?: EventsInvoker; configured?: boolean } = {},
): Promise<LocalEvent[]> {
  requireTripMember(tripId, actorId);
  if (!canFindEvents(tripId, actorId, options.configured ?? isBackendConfigured()) || session.get().currentUserId !== actorId) {
    throw new LocalEventsError('needs-account');
  }
  const request = eventsRequest(tripId, point, days);
  if (!request) return [];
  const key = eventsCacheKey(request);
  const cached = cache.get(key);
  if (cached) return cached;

  const { data, status } = await (options.invoke ?? defaultInvoker)(request);
  if (status === null) throw new LocalEventsError('network');
  if (status === 429) throw new LocalEventsError('limit');
  if (status === 401) throw new LocalEventsError('needs-account');
  if (status !== 200) throw new LocalEventsError('unavailable');
  const events = sanitizeEvents(data, days);
  cache.set(key, events);
  return events;
}

/** Recherche web neutre « événements à <ville> en <mois> » (rien d'autre ne part). */
export function eventsSearchUrl(destination: string, monthLabel: string): string {
  return webSearchUrl(eventsSearchQuery(destination, monthLabel));
}

/** Ouvre la page officielle d'un événement ou la recherche neutre. Ne lève jamais d'erreur. */
export async function openEventLink(url: string): Promise<boolean> {
  if (!url.startsWith('https://')) return false;
  return openTransportOption({ url });
}
