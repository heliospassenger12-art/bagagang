/**
 * « Assistance demandée » : une coche par billet de transport. Gardée sur CE téléphone (`session.assistanceAskedByKey`), comme
 * « mobilité réduite » dans « Qui vient ? » : rien n'est envoyé au groupe ni à la base.
 */
import { db } from '@/data/db';
import { session, type SessionState } from '@/data/session';
import { companionsKey } from '@/domain/companions';
import type { ID, Ticket } from '@/domain/types';

import { ServiceError } from './errors';
import { requireCanView, requireTripMember } from './guards';

const MOST_KEPT = 100;

export function assistanceAsked(state: Pick<SessionState, 'assistanceAskedByKey'>, ticket: Pick<Ticket, 'id' | 'tripId'>, userId: ID): boolean {
  return ((state.assistanceAskedByKey ?? {})[companionsKey(ticket.tripId, userId)] ?? []).includes(ticket.id);
}

export async function setAssistanceAsked(ticketId: ID, asked: boolean, actorId: ID): Promise<void> {
  const ticket = db.get('tickets', ticketId);
  if (!ticket) throw new ServiceError('not-found', `tickets/${ticketId}`);
  requireTripMember(ticket.tripId, actorId);
  requireCanView(ticket, actorId);
  const all = session.get().assistanceAskedByKey ?? {};
  const key = companionsKey(ticket.tripId, actorId);
  const others = (all[key] ?? []).filter((id) => id !== ticketId);
  session.set({ assistanceAskedByKey: { ...all, [key]: (asked ? [...others, ticketId] : others).slice(-MOST_KEPT) } });
}
