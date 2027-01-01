/**
 * « Le fil » de la page Voyage : les six étapes pour préparer un voyage. Logique PURE, testée dans
 * prepThread.test.ts.
 *
 * La progression n'est enregistrée nulle part : elle se CALCULE à partir de ce qui existe déjà dans le voyage.
 * Seuls « Pas besoin » et « ce moment a déjà été fêté » sont mémorisés (`PrepMemory`), sur le téléphone, par
 * voyage et par personne (`session.prepByKey`) : rien n'est synchronisé.
 *
 * L'ORDRE est celui choisi par le propriétaire (25/12, après un essai) : gang, billets, logement, envies, programme,
 * valises. Le programme se construit à partir des envies, et on fait ses valises quand on sait ce qu'on va faire.
 *
 * Une étape est FAITE seulement quand elle est complète (retour du propriétaire, 23/12) ; entre les deux elle est
 * COMMENCÉE, et le fil dit ce qu'il manque (`prepMissing`) :
 * - Gang : on est au moins deux, d'après « Qui vient ? » ou les personnes déjà nommées (pas d'état « commencé »).
 *   Inviter vient à la FIN, quand le voyage est prêt (demande du propriétaire, 24/12) ;
 * - Valises : commencée dès que la liste existe, faite quand toutes ses lignes sont cochées. Ce sont MES listes de
 *   type « valise » qui comptent ; si je n'en ai pas, celles qu'on partage avec moi ;
 * - Billets : un billet de TRANSPORT, ou un trajet au programme avec son numéro de réservation. Un vol ou un train
 *   au programme sans billet ni numéro : commencée. Un concert n'y compte pas. « On se débrouille » (dit par la
 *   personne) : il n'y a pas de billet, l'étape est faite ;
 * - Logement : un toit pour TOUTES les nuits du voyage (essai du 30/12 : trois nuits sur neuf la cochaient ; `stayNights.ts`),
 *   ou, sans fiche, un bon de réservation. L'adresse aide, mais n'est pas exigée (retour d'une testeuse, 25/12). Aller
 *   simple : un hébergement suffit, son dernier jour n'est pas demandé ;
 * - Envies : ELLE a noté une envie (lieu aimé ou idée écrite). Ses thèmes seuls : commencée. Ni ses « pourquoi
 *   pas », ni les envies des autres ne comptent ;
 * - Programme : au moins une activité placée, hors logement et trajets (pas d'état « commencé »).
 */
import type { TripStatus } from './dates';
import { canView } from './permissions';
import { tripHeadcount } from './plannedGuests';
import { nightsLeft } from './stayNights';
import { isTransportTicket } from './tickets';
import type { OwnWay } from './ownWay';
import type { Checklist, ChecklistItem, ID, ISODate, PlanEvent, PlanEventType, Ticket, Trip, TripInterests } from './types';

export const PREP_STEPS = ['gang', 'tickets', 'lodging', 'wishes', 'program', 'bags'] as const;
export type PrepStep = (typeof PREP_STEPS)[number];
export type PrepState = 'done' | 'skipped' | 'started' | 'todo';

/** Ce qui est COMPLET pour chaque étape (sert aussi au petit texte des autocollants). */
export type PrepCounts = Record<PrepStep, number> & {
  /** L'étape Billets est faite parce qu'on y va en voiture, sans aucun billet. */
  byCar?: true;
};

/** Ce qu'il manque aux étapes commencées. Une étape absente n'est pas commencée. */
export interface PrepMissing {
  /** Lignes pas encore cochées ; 0 : la liste est vide. */
  bags?: { left: number };
  /** Trajet au programme sans billet ni numéro. */
  tickets?: { eventId: ID; title: string };
  /** Un hébergement sans dernier jour (`eventId`), sinon des nuits sans toit. */
  lodging?: { eventId: ID } | { from: ISODate; nights: number };
  wishes?: { themes: number };
}

export interface PrepInput {
  trip: Trip;
  userId: ID;
  interests: readonly TripInterests[];
  events: readonly PlanEvent[];
  tickets: readonly Ticket[];
  checklists: readonly Checklist[];
  checklistItems: readonly ChecklistItem[];
  /** Envies d'événements cochées (gardées sur le téléphone) : elles comptent comme des thèmes choisis. */
  eventTastes?: number;
  /** Combien on est d'après « Qui vient ? » (gardé sur le téléphone). Compte si c'est plus que les personnes déjà nommées. */
  people?: number;
  /** « On y va en voiture » (gardé sur le téléphone) : aucun billet à ranger. */
  byCar?: boolean;
}

const TRIP_TYPES: readonly PlanEventType[] = ['flight', 'train', 'bus', 'boat', 'car'];
const isTrip = (event: PlanEvent) => TRIP_TYPES.includes(event.type);

/** Ce que la personne voit dans CE voyage, rangé par étape. */
function gather({ trip, userId, interests, events, tickets, checklists, checklistItems }: PrepInput) {
  const visible = <T extends Parameters<typeof canView>[0] & { tripId: ID }>(rows: readonly T[]) =>
    rows.filter((row) => row.tripId === trip.id && canView(row, userId, trip));
  const seenEvents = visible(events);
  const seenTickets = visible(tickets);
  const lists = visible(checklists).filter((list) => list.kind === 'packing');
  const myLists = lists.filter((list) => list.ownerId === userId);
  const bags = myLists.length > 0 ? myLists : lists;
  const bagIds = new Set(bags.map((list) => list.id));
  const bagItems = checklistItems.filter((item) => bagIds.has(item.checklistId));
  const linked = new Set(seenTickets.map((ticket) => ticket.planEventId));
  const stays = seenEvents.filter((event) => event.type === 'lodging');
  return {
    mine: interests.find((row) => row.tripId === trip.id && row.ownerId === userId),
    bags,
    bagItems,
    bagsLeft: bagItems.filter((item) => !item.done).length,
    stays,
    // Hébergements complets (avec leur dernier jour, sauf aller simple). Ni le point sur la carte (24/12) ni l'adresse (25/12) ne sont exigés.
    fullStays: stays.filter((event) => event.endsAt || trip.oneWay),
    nightsLeft: nightsLeft(trip, seenEvents),
    trips: seenEvents.filter(isTrip),
    outings: seenEvents.filter((event) => event.type !== 'lodging' && !isTrip(event)),
    tickets: seenTickets.filter(isTransportTicket),
    hotelTickets: seenTickets.filter((ticket) => ticket.type === 'hotel'),
    hasTicket: (event: PlanEvent) => !!event.ticketId || linked.has(event.id),
  };
}

/** Éléments complets pour chaque étape. `gang` = personnes du voyage, soi compris. */
export function prepCounts(input: PrepInput): PrepCounts {
  const seen = gather(input);
  // Un billet et l'événement créé avec lui ne comptent qu'une fois.
  const booked = seen.tickets.length + seen.trips.filter((event) => event.reference.trim() !== '' && !seen.hasTicket(event)).length;
  const byCar = booked === 0 && input.byCar === true;
  return {
    ...(byCar ? { byCar } : {}),
    gang: Math.max(tripHeadcount(input.trip), input.people ?? 0),
    bags: seen.bagItems.length > 0 && seen.bagsLeft === 0 ? seen.bags.length : 0,
    tickets: byCar ? 1 : booked,
    lodging: seen.stays.length === 0 ? seen.hotelTickets.length : seen.nightsLeft.length === 0 ? seen.fullStays.length : 0,
    wishes: seen.mine ? seen.mine.wishes.length + (seen.mine.ideas ?? []).length : 0,
    program: seen.outings.length,
  };
}

/** Ce qui est commencé, et ce qu'il y manque. À lire avec `prepCounts` : une étape complète n'a rien ici. */
export function prepMissing(input: PrepInput): PrepMissing {
  const seen = gather(input);
  const counts = prepCounts(input);
  const missing: PrepMissing = {};
  if (counts.bags === 0 && seen.bags.length > 0) missing.bags = { left: seen.bagsLeft };
  // D'abord ce qui est à moi : c'est ce que je peux compléter.
  const mineFirst = (a: PlanEvent, b: PlanEvent) => Number(b.ownerId === input.userId) - Number(a.ownerId === input.userId);
  if (counts.tickets === 0) {
    const bare = seen.trips.filter((event) => event.type !== 'car' && !seen.hasTicket(event)).sort(mineFirst)[0];
    if (bare) missing.tickets = { eventId: bare.id, title: bare.title };
  }
  if (counts.lodging === 0 && seen.stays.length > 0) {
    const endless = seen.stays.filter((stay) => !seen.fullStays.includes(stay)).sort(mineFirst)[0];
    missing.lodging = endless ? { eventId: endless.id } : { from: seen.nightsLeft[0], nights: seen.nightsLeft.length };
  }
  const themes = (seen.mine?.themes.length ?? 0) + (input.eventTastes ?? 0);
  if (counts.wishes === 0 && themes > 0) missing.wishes = { themes };
  return missing;
}

/** Le logement à montrer quand l'étape est faite : le mien d'abord. */
export function mainStay(input: PrepInput): ID | null {
  const { stays } = gather(input);
  return (stays.find((stay) => stay.ownerId === input.userId) ?? stays[0])?.id ?? null;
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
  /** « On se débrouille » : l'étape Billets est faite sans billet. */
  byCar?: boolean;
  /** Comment on y va alors (facultatif). */
  ownWay?: OwnWay;
}

/** Clé de rangement : par voyage ET par personne. */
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

export function prepProgress(counts: PrepCounts, skipped: readonly PrepStep[], missing: PrepMissing = {}): PrepProgress {
  // Faite l'emporte sur passée : on peut dire « Pas besoin », puis le faire quand même.
  const stateOf = (step: PrepStep): PrepState => {
    if (isPrepDone(step, counts)) return 'done';
    if (skipped.includes(step)) return 'skipped';
    return step in missing ? 'started' : 'todo';
  };
  const states = Object.fromEntries(PREP_STEPS.map((step) => [step, stateOf(step)])) as Record<PrepStep, PrepState>;
  const done = PREP_STEPS.filter((step) => states[step] === 'done');
  const passed = PREP_STEPS.filter((step) => states[step] === 'skipped');
  const left = PREP_STEPS.filter((step) => states[step] === 'todo' || states[step] === 'started');
  return {
    states,
    done,
    skipped: passed,
    settled: done.length + passed.length,
    current: left[0] ?? null,
  };
}

/**
 * Le fil est-il à l'écran ? Toujours avant le départ. Pendant le voyage, tant qu'il reste une étape : un voyage créé le jour même
 * garde ses six étapes (elles disparaissaient, retour du propriétaire le 1er janvier 2027). Jamais une fois rentré.
 */
export const prepShown = (status: TripStatus, progress: PrepProgress): boolean => status === 'upcoming' || (status === 'ongoing' && progress.current !== null);

/** Première ouverture du fil pour ce voyage : ce qui est déjà fait est montré, jamais fêté. */
export function firstPrepMemory(progress: PrepProgress): PrepMemory {
  return { skipped: [], celebrated: [...progress.done], readySeen: progress.current === null };
}

export interface PrepMoment {
  /** Autocollants qui viennent se coller sur la valise. */
  fresh: PrepStep[];
  /** Tout est réglé : « Prêt à partir ! » ou « Le gang est prêt ! ». */
  ready: boolean;
}

/**
 * Le moment à montrer maintenant, ou `null` : UN SEUL, quand les six étapes sont réglées, avec tous les autocollants.
 * Une étape finie pose le sien sur la petite valise, sans rien interrompre (demande du propriétaire, 28/12).
 */
export function prepMoment(progress: PrepProgress, memory: PrepMemory): PrepMoment | null {
  return progress.current === null && !memory.readySeen ? { fresh: [...progress.done], ready: true } : null;
}
