/**
 * « Le fil » de la page Voyage : les six étapes pour préparer un voyage. Logique PURE, testée dans
 * prepThread.test.ts.
 *
 * La progression n'est enregistrée nulle part : elle se CALCULE à partir de ce qui existe déjà dans le voyage.
 * Seuls « Pas besoin » et « ce moment a déjà été fêté » sont mémorisés (`PrepMemory`), sur le téléphone, par
 * voyage et par personne (`session.prepByKey`) : rien n'est synchronisé.
 *
 * L'ORDRE est celui choisi par le propriétaire (23/12) : gang, valises, billets, logement, envies, programme. Le
 * programme vient en dernier parce qu'il se construit à partir des envies.
 *
 * Une étape est FAITE dès que (rien de plus subtil, pour rester honnête) :
 * - Gang : on est au moins deux, participants et personnes prévues compris ;
 * - Valises : la personne voit au moins une liste de type « valise » (créée ne veut pas dire bouclée) ;
 * - Billets : elle voit au moins un billet (hors logement), ou un trajet réservé importé sans fichier (au programme
 *   avec son numéro de réservation) ;
 * - Logement : elle voit au moins un logement du voyage : « Où dormez-vous ? » (même chez des proches), réservation
 *   importée, ou billet de type hôtel ;
 * - Envies : ELLE a noté une envie (lieu aimé ou idée écrite). Des thèmes seuls ne suffisent pas (ils mènent aux
 *   idées à glisser), ni ses « pourquoi pas », ni les envies des autres ;
 * - Programme : elle voit au moins une étape au programme, hors logement et trajets réservés.
 */
import { canView } from './permissions';
import { tripHeadcount } from './plannedGuests';
import type { Checklist, ID, PlanEvent, Ticket, Trip, TripInterests } from './types';

export const PREP_STEPS = ['gang', 'bags', 'tickets', 'lodging', 'wishes', 'program'] as const;
export type PrepStep = (typeof PREP_STEPS)[number];
export type PrepState = 'done' | 'skipped' | 'todo';

/** Ce que l'on a compté pour chaque étape (sert aussi au petit texte des autocollants). */
export type PrepCounts = Record<PrepStep, number>;

export interface PrepInput {
  trip: Trip;
  userId: ID;
  interests: readonly TripInterests[];
  events: readonly PlanEvent[];
  tickets: readonly Ticket[];
  checklists: readonly Checklist[];
}

/** Trajet déjà réservé : il compte dans « Billets », pas dans « Programme ». */
function isBookedTrip(event: PlanEvent): boolean {
  if (event.ticketId) return true;
  return event.type !== 'activity' && event.type !== 'other' && event.reference.trim() !== '';
}

/** Nombre d'éléments du voyage pour chaque étape. `gang` = personnes du voyage, soi compris. */
export function prepCounts({ trip, userId, interests, events, tickets, checklists }: PrepInput): PrepCounts {
  const visible = <T extends Parameters<typeof canView>[0] & { tripId: ID }>(rows: readonly T[]) =>
    rows.filter((row) => row.tripId === trip.id && canView(row, userId, trip));
  const mine = interests.find((row) => row.tripId === trip.id && row.ownerId === userId);
  const seenEvents = visible(events);
  const seenTickets = visible(tickets);
  const stays = seenEvents.filter((event) => event.type === 'lodging');
  const others = seenEvents.filter((event) => event.type !== 'lodging');
  const booked = others.filter(isBookedTrip);
  // Un billet et l'événement créé avec lui ne comptent qu'une fois.
  const stayTickets = seenTickets.filter(
    (ticket) => ticket.type === 'hotel' && !stays.some((stay) => stay.ticketId === ticket.id || stay.id === ticket.planEventId),
  );
  return {
    gang: tripHeadcount(trip),
    bags: visible(checklists).filter((list) => list.kind === 'packing').length,
    tickets: seenTickets.filter((ticket) => ticket.type !== 'hotel').length + booked.filter((event) => !event.ticketId).length,
    lodging: stays.length + stayTickets.length,
    wishes: mine ? mine.wishes.length + (mine.ideas ?? []).length : 0,
    program: others.length - booked.length,
  };
}

export function isPrepDone(step: PrepStep, counts: PrepCounts): boolean {
  return counts[step] >= (step === 'gang' ? 2 : 1);
}

/** Mémoire locale d'une personne pour un voyage. */
export interface PrepMemory {
  /** Étapes passées par « Pas besoin ». */
  skipped: PrepStep[];
  /** Étapes dont le moment « étape finie » a déjà eu lieu (ou déjà faites à la première ouverture). */
  celebrated: PrepStep[];
  /** Le moment final (« Le gang est prêt ! ») a déjà eu lieu. */
  readySeen: boolean;
}

/** Clé de rangement : par voyage ET par personne (« Je suis… » ne mélange rien). */
export function prepKey(tripId: ID, userId: ID): string {
  return `${tripId}:${userId}`;
}

export interface PrepProgress {
  states: Record<PrepStep, PrepState>;
  /** Étapes faites, dans l'ordre du fil. */
  done: PrepStep[];
  skipped: PrepStep[];
  /** Étapes réglées (faites ou passées) : le « 1 sur 6 ». */
  settled: number;
  /** Première étape qui reste ; `null` quand tout est réglé. */
  current: PrepStep | null;
}

export function prepProgress(counts: PrepCounts, skipped: readonly PrepStep[]): PrepProgress {
  // Faite l'emporte sur passée : on peut dire « Pas besoin », puis le faire quand même.
  const stateOf = (step: PrepStep): PrepState => (isPrepDone(step, counts) ? 'done' : skipped.includes(step) ? 'skipped' : 'todo');
  const states = Object.fromEntries(PREP_STEPS.map((step) => [step, stateOf(step)])) as Record<PrepStep, PrepState>;
  const done = PREP_STEPS.filter((step) => states[step] === 'done');
  const passed = PREP_STEPS.filter((step) => states[step] === 'skipped');
  return {
    states,
    done,
    skipped: passed,
    settled: done.length + passed.length,
    current: PREP_STEPS.find((step) => states[step] === 'todo') ?? null,
  };
}

/** Première ouverture du fil pour ce voyage : ce qui est déjà fait est montré, jamais fêté. */
export function firstPrepMemory(progress: PrepProgress): PrepMemory {
  return { skipped: [], celebrated: [...progress.done], readySeen: progress.current === null };
}

export interface PrepMoment {
  /** Étapes qui viennent d'être faites : leurs autocollants arrivent sur la valise. */
  fresh: PrepStep[];
  /** Tout est réglé : « Prêt à partir ! » ou « Le gang est prêt ! ». */
  ready: boolean;
}

/** Le moment à montrer maintenant, ou `null`. Chaque étape n'est fêtée qu'une fois, la fin aussi. */
export function prepMoment(progress: PrepProgress, memory: PrepMemory): PrepMoment | null {
  const fresh = progress.done.filter((step) => !memory.celebrated.includes(step));
  const ready = progress.current === null && !memory.readySeen;
  return fresh.length > 0 || ready ? { fresh, ready: progress.current === null } : null;
}
