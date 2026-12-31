/**
 * Planning (vols, trains, hébergements, activités…) : toutes les écritures.
 * Un événement est privé par défaut ; seul son propriétaire le modifie, le
 * supprime ou change son partage (les autres : leur réponse et l'heure, voir
 * `stepVoices.ts`). Chaque écriture relance la synchronisation des rappels
 * (notifications locales).
 */
import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { atMidnight, startTimeKnown } from '@/domain/eventTime';
import { EXCURSION_REMINDERS, isExcursion } from '@/domain/excursion';
import { isTransport, isValidLatitude, isValidLongitude, roundCoordinate } from '@/domain/itinerary';
import { PRIVATE, normalizeShare, type ShareSettings } from '@/domain/permissions';
import { defaultReminders } from '@/domain/reminders';
import { authoredTimes, traceOf } from '@/domain/stepVoices';
import type { Attendance } from '@/domain/subgroups';
import type { ID, ISODateTime, PlanEvent, PlanEventType, Reminder, Ticket, TimeZone } from '@/domain/types';

import { ServiceError } from './errors';
import { applyShare, requireCanManage, requireRow, requireText, requireTripMember } from './guards';
import { releaseJourneys, syncJourneysForCurrentUser } from './journeys';
import { resolveAttendance } from './planningGroups';
import { syncRemindersForCurrentUser } from './reminderSync';

export interface PlanEventInput {
  type: PlanEventType;
  title: string;
  /** Instant UTC du début (voir `pickerDateToUtc` dans src/domain/dates). */
  startsAt: ISODateTime;
  /** Fuseau du lieu de départ : c'est dans ce fuseau que l'heure est affichée. */
  startTimezone: TimeZone;
  endsAt?: ISODateTime | null;
  endTimezone?: TimeZone | null;
  location?: string;
  endLocation?: string;
  /** N° de vol, de train ou de réservation. */
  reference?: string;
  notes?: string;
  ticketId?: ID | null;
  /** Rappels (minutes avant + libellé). Absent = rappels conseillés pour ce type d'événement. */
  reminders?: { offsetMinutes: number; label: string }[];
  /**
   * Point GPS du lieu (du départ pour un transport), en degrés décimaux. Latitude et longitude vont
   * TOUJOURS ensemble ; `null` pour les deux = retirer le point. Absent = ne rien changer.
   */
  latitude?: number | null;
  longitude?: number | null;
  /** Point GPS de l'arrivée. Gardé seulement pour un transport (vol, train, bus, voiture, bateau). */
  endLatitude?: number | null;
  endLongitude?: number | null;
  /** Privé par défaut. */
  share?: ShareSettings;
  /**
   * « Qui y va ? » (création seulement ; ensuite `setPlanEventAttendance`). Absent = rien d'enregistré,
   * donc tous ceux qui voient l'événement y vont (billet ajouté au planning, Découvrir…).
   */
  attendance?: Attendance;
  /**
   * `true` : si des personnes choisies dans « Qui y va ? » ne voient pas l'événement, le partage est
   * élargi pour elles (l'écran l'a annoncé). Sinon la création est refusée (`invalid`).
   */
  widenShare?: boolean;
}

interface StoredPoint {
  latitude: number | null;
  longitude: number | null;
}

/**
 * Vérifie un point GPS reçu d'un écran : les deux valeurs ensemble, dans les bornes
 * (latitude -90..90, longitude -180..180). Renvoie `undefined` si le point n'est pas fourni,
 * un point vide si on demande de le retirer, sinon le point arrondi.
 */
function readPoint(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  field: string,
): StoredPoint | undefined {
  if (latitude === undefined && longitude === undefined) return undefined;
  if (latitude === null && longitude === null) return { latitude: null, longitude: null };
  // Une seule des deux valeurs, ou une valeur hors bornes : le point n'a pas de sens.
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) throw new ServiceError('invalid', field);
  return { latitude: roundCoordinate(latitude), longitude: roundCoordinate(longitude) };
}

const NO_POINT: StoredPoint = { latitude: null, longitude: null };

function validInstant(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

/** Nettoie les rappels : pas de doublon de délai, délais positifs, du plus lointain au plus proche. */
function buildReminders(list: { offsetMinutes: number; label: string }[], previous: Reminder[] = []): Reminder[] {
  const byOffset = new Map<number, Reminder>();
  for (const entry of list) {
    const offsetMinutes = Math.max(0, Math.round(entry.offsetMinutes));
    if (!Number.isFinite(offsetMinutes) || byOffset.has(offsetMinutes)) continue;
    // On garde l'identifiant d'un rappel inchangé : sa notification n'est pas reprogrammée pour rien.
    const existing = previous.find((reminder) => reminder.offsetMinutes === offsetMinutes);
    byOffset.set(offsetMinutes, {
      id: existing?.id ?? newId(),
      offsetMinutes,
      label: entry.label.trim() || 'Rappel',
    });
  }
  return Array.from(byOffset.values()).sort((a, b) => b.offsetMinutes - a.offsetMinutes);
}

function checkDates(startsAt: string, endsAt: string | null | undefined): void {
  if (!validInstant(startsAt)) throw new ServiceError('invalid', 'startsAt');
  if (endsAt && (!validInstant(endsAt) || Date.parse(endsAt) < Date.parse(startsAt))) {
    throw new ServiceError('invalid', 'endsAt');
  }
}

export async function createPlanEvent(tripId: ID, input: PlanEventInput, actorId: ID): Promise<PlanEvent> {
  const trip = requireTripMember(tripId, actorId);
  checkDates(input.startsAt, input.endsAt);
  const point = readPoint(input.latitude, input.longitude, 'latitude/longitude') ?? NO_POINT;
  const endPoint = readPoint(input.endLatitude, input.endLongitude, 'endLatitude/endLongitude') ?? NO_POINT;
  // Seul un transport a une arrivée distincte du départ.
  const keptEnd = isTransport(input.type) ? endPoint : NO_POINT;
  const share = normalizeShare(input.share ?? PRIVATE, actorId, trip);
  // « Qui y va ? » : sans choix explicite, on n'écrit rien (= tous ceux qui voient l'événement, et
  // cela suit son partage : un billet partagé au groupe sonne chez tout le groupe). Un choix
  // explicite n'inscrit jamais quelqu'un qui ne verrait pas l'événement.
  const attendance = input.attendance
    ? resolveAttendance(trip, { ownerId: actorId, ...share }, input.attendance, input.widenShare === true)
    : { fields: {}, share: null };
  const event: PlanEvent = {
    ...newEntity(),
    tripId,
    type: input.type,
    title: requireText(input.title, 'title'),
    startsAt: new Date(input.startsAt).toISOString(),
    startTimezone: input.startTimezone,
    endsAt: input.endsAt ? new Date(input.endsAt).toISOString() : null,
    endTimezone: input.endsAt ? (input.endTimezone ?? input.startTimezone) : null,
    location: (input.location ?? '').trim(),
    endLocation: (input.endLocation ?? '').trim(),
    reference: (input.reference ?? '').trim(),
    notes: (input.notes ?? '').trim(),
    ticketId: input.ticketId ?? null,
    reminders: buildReminders(input.reminders ?? defaultReminders(input.type)),
    latitude: point.latitude,
    longitude: point.longitude,
    endLatitude: keptEnd.latitude,
    endLongitude: keptEnd.longitude,
    ownerId: actorId,
    ...(attendance.share ?? share),
    ...attendance.fields,
  };
  db.insert('planEvents', event);
  void syncRemindersForCurrentUser();
  return event;
}

export async function updatePlanEvent(
  eventId: ID,
  patch: Partial<Omit<PlanEventInput, 'share'>>,
  actorId: ID,
): Promise<PlanEvent> {
  const event = requireRow('planEvents', eventId);
  requireCanManage(event, actorId);
  // L'heure montrée vient peut-être de quelqu'un d'autre : l'enregistrer telle quelle, c'est la reprendre à son compte.
  const written = authoredTimes(event);
  const startsAt = patch.startsAt ?? event.startsAt;
  const endsAt = patch.endsAt === undefined ? event.endsAt : patch.endsAt;
  checkDates(startsAt, endsAt);
  const point = readPoint(patch.latitude, patch.longitude, 'latitude/longitude');
  const endPoint = readPoint(patch.endLatitude, patch.endLongitude, 'endLatitude/endLongitude');
  const next: Partial<PlanEvent> = {
    startsAt: new Date(startsAt).toISOString(),
    endsAt: endsAt ? new Date(endsAt).toISOString() : null,
    authored: undefined,
  };
  if (Date.parse(startsAt) !== Date.parse(event.startsAt)) Object.assign(next, traceOf(event, actorId, new Date()));
  if (point) {
    next.latitude = point.latitude;
    next.longitude = point.longitude;
  }
  if (!isTransport(patch.type ?? event.type)) {
    // L'événement n'est pas (ou plus) un transport : il n'a pas de point d'arrivée.
    if (endPoint || event.endLatitude != null || event.endLongitude != null) {
      next.endLatitude = null;
      next.endLongitude = null;
    }
  } else if (endPoint) {
    next.endLatitude = endPoint.latitude;
    next.endLongitude = endPoint.longitude;
  }
  if (patch.type !== undefined) next.type = patch.type;
  if (patch.title !== undefined) next.title = requireText(patch.title, 'title');
  if (patch.startTimezone !== undefined) next.startTimezone = patch.startTimezone;
  next.endTimezone = endsAt
    ? (patch.endTimezone ?? event.endTimezone ?? patch.startTimezone ?? event.startTimezone)
    : null;
  if (patch.location !== undefined) next.location = patch.location.trim();
  if (patch.endLocation !== undefined) next.endLocation = patch.endLocation.trim();
  if (patch.reference !== undefined) next.reference = patch.reference.trim();
  if (patch.notes !== undefined) next.notes = patch.notes.trim();
  if (patch.ticketId !== undefined) next.ticketId = patch.ticketId;
  if (patch.reminders !== undefined) next.reminders = buildReminders(patch.reminders, event.reminders);
  // On n'en savait que le jour, voici son heure : ses rappels habituels.
  else if (patch.startsAt !== undefined && !startTimeKnown({ ...event, ...written }) && !atMidnight(startsAt, patch.startTimezone ?? event.startTimezone)) {
    next.reminders = buildReminders(isExcursion(event) ? [...EXCURSION_REMINDERS] : defaultReminders(patch.type ?? event.type));
  }
  const updated = db.update('planEvents', eventId, next) ?? event;

  // Le billet lié suit l'événement (titre, horaire, lieu, référence) : sans cela le billet
  // afficherait encore l'ancien horaire après une correction faite dans le planning.
  for (const ticket of db.list('tickets', (one) => one.planEventId === eventId && one.ownerId === actorId)) {
    const main = ticket.id === updated.ticketId;
    const mirror: Partial<Ticket> = {};
    // Le billet d'un autre voyageur pour le même train : il garde son nom et sa référence, et suit l'heure si c'était la même.
    if (main || ticket.startsAt === written.startsAt) {
      if (patch.startsAt !== undefined || event.authored) mirror.startsAt = updated.startsAt;
      if (patch.startTimezone !== undefined) mirror.timezone = updated.startTimezone;
    }
    if (main) {
      if (patch.title !== undefined) mirror.title = updated.title;
      if (patch.location !== undefined) mirror.location = updated.location;
      if (patch.reference !== undefined) mirror.reference = updated.reference;
    }
    // Les points GPS ne concernent que l'événement : un billet n'en porte pas.
    if (Object.keys(mirror).length > 0) db.update('tickets', ticket.id, mirror);
  }

  syncJourneysForCurrentUser();
  void syncRemindersForCurrentUser();
  return updated;
}

/** Passe l'événement en privé, partagé au groupe ou à certains participants. */
export async function setPlanEventShare(eventId: ID, share: ShareSettings, actorId: ID): Promise<PlanEvent> {
  const before = requireRow('planEvents', eventId).visibility;
  let updated = applyShare('planEvents', eventId, share, actorId);
  // Montrée pour la première fois : personne n'a connu ses anciennes heures, on n'annonce pas de changement.
  if (before === 'private' && updated.movedFrom) updated = db.update('planEvents', eventId, { movedFrom: null }) ?? updated;
  void syncRemindersForCurrentUser();
  return updated;
}

export async function deletePlanEvent(eventId: ID, actorId: ID): Promise<void> {
  const event = requireRow('planEvents', eventId);
  requireCanManage(event, actorId);
  db.remove('planEvents', eventId);
  // Le billet d'origine, s'il existe, n'est pas supprimé : on retire seulement le lien (ou il passe au retour, qu'il couvre aussi).
  const tickets = db.list('tickets', (ticket) => ticket.planEventId === eventId);
  tickets.forEach((ticket) => db.update('tickets', ticket.id, { planEventId: db.list('planEvents', (other) => other.ticketId === ticket.id)[0]?.id ?? null }));
  // Le trajet montré au gang suit ce billet, sinon il disparaît avec l'événement.
  releaseJourneys(eventId, tickets.find((ticket) => ticket.ownerId === actorId && ticket.startsAt)?.id ?? null, actorId);
  void syncRemindersForCurrentUser();
}
