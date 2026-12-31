/**
 * L'assistance dans les transports pour une personne à mobilité réduite : combien de temps avant le départ la demander. Logique
 * PURE, testée dans assistance.test.ts.
 *
 * Délais lus le 31/12/2026 sur la page officielle de l'Union européenne (`ASSISTANCE_SOURCE`) : avion et bateau 48 h, autocar
 * 36 h, train 24 h (36 h dans certains pays). Hors d'Europe, les règles changent : la carte le dit.
 */
import type { ISODateTime, Ticket } from './types';

export const ASSISTANCE_SOURCE = 'https://europa.eu/youreurope/citizens/travel/transport-disability/reduced-mobility/index_fr.htm';

export const ASSISTANCE_HOURS = { flight: 48, train: 24, bus: 36, boat: 48 } as const;
export type AssistedTransport = keyof typeof ASSISTANCE_HOURS;

const HOUR_MS = 3_600_000;

export interface Assistance {
  transport: AssistedTransport;
  hours: number;
  /** Dernier moment pour la demander ; `null` : le billet n'a pas de date. */
  before: ISODateTime | null;
  /** Le délai est dépassé, le départ n'a pas eu lieu : il faut appeler. */
  late: boolean;
}

/** Ce qu'il faut demander pour ce billet ; `null` : pas un transport, ou déjà parti. */
export function assistanceFor(ticket: Pick<Ticket, 'type' | 'startsAt'>, now: Date = new Date()): Assistance | null {
  if (!(ticket.type in ASSISTANCE_HOURS)) return null;
  const transport = ticket.type as AssistedTransport;
  const hours = ASSISTANCE_HOURS[transport];
  const leaves = ticket.startsAt ? Date.parse(ticket.startsAt) : NaN;
  if (Number.isNaN(leaves)) return { transport, hours, before: null, late: false };
  if (leaves <= now.getTime()) return null;
  const limit = leaves - hours * HOUR_MS;
  return { transport, hours, before: new Date(limit).toISOString(), late: limit <= now.getTime() };
}
