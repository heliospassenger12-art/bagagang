/**
 * Voyages : création, modification, participants, suppression.
 *
 * Un voyage appartient à tous ses participants : chacun peut le modifier.
 * Seul son créateur peut le supprimer, et le créateur ne peut pas être retiré.
 * Demain, ces fonctions deviendront des appels au backend (mêmes règles côté
 * serveur, voir supabase/schema.sql).
 */
import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { session } from '@/data/session';
import { deviceTimeZone, isValidISODate, isValidTimeZone } from '@/domain/dates';
import { oneWaySpanEnd } from '@/domain/oneWay';
import { audienceOf, normalizeShare } from '@/domain/permissions';
import { normalizePlannedGuests, plannedGuestsOf } from '@/domain/plannedGuests';
import { postcardDesignFiles } from '@/domain/postcards';
import type { CoverKey, CurrencyCode, ID, ISODate, TimeZone, Trip, TripType } from '@/domain/types';

import { cancelSimulatedReplies } from './chat';
import { ServiceError } from './errors';
import { deleteFile } from './files';
import type { ShareableTable } from './guards';
import { handOverSubgroupsAfterRemoval } from './planningGroups';
import { syncRemindersForCurrentUser } from './reminderSync';
import { keepTripBudget } from './tripBudgets';

export interface TripInput {
  name: string;
  destination: string;
  startDate: ISODate;
  /** Ignoré si `oneWay` : la période à organiser est calculée. */
  endDate: ISODate;
  /** Aller simple, sans retour prévu. */
  oneWay?: boolean;
  type: TripType;
  coverKey: CoverKey;
  baseCurrency: CurrencyCode;
  /** Fuseau de la destination (ex. `Europe/Rome`). */
  timezone: TimeZone;
  /** Participants. Le créateur est ajouté d'office s'il manque. */
  memberIds: ID[];
}

export type TripPatch = Partial<TripInput>;

const SHAREABLE_TABLES: ShareableTable[] = [
  'checklists',
  'expenses',
  'albums',
  'planEvents',
  'tickets',
  'postcards',
  'montages',
];

/**
 * Tables dont les éléments partagés RESTENT à leur auteur quand il quitte le voyage (comme le fait
 * le déclencheur SQL `tidy_shares_after_member_removal`) : une carte postale ou un montage est une
 * œuvre personnelle. Le texte signé, l'historique des envois et l'accord à demander avant de sortir
 * la vidéo du téléphone reposent sur `ownerId` : un héritier ne doit pas les récupérer.
 * Une dépense garde aussi son auteur (la base refuse de le changer) : une dépense commune reste
 * modifiable par tout le groupe, elle n'a pas besoin d'héritier.
 */
const AUTHOR_KEPT_TABLES: ReadonlySet<ShareableTable> = new Set<ShareableTable>(['postcards', 'montages', 'expenses']);

function requireName(value: string): string {
  const name = value.replace(/\s+/g, ' ').trim();
  if (name === '') throw new ServiceError('invalid', 'name is empty');
  return name;
}

function checkDates(startDate: ISODate, endDate: ISODate): void {
  if (!isValidISODate(startDate)) throw new ServiceError('invalid', 'startDate');
  if (!isValidISODate(endDate)) throw new ServiceError('invalid', 'endDate');
  if (endDate < startDate) throw new ServiceError('invalid', 'endDate before startDate');
}

function cleanCurrency(code: CurrencyCode): CurrencyCode {
  const cleaned = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(cleaned)) throw new ServiceError('invalid', 'baseCurrency');
  return cleaned;
}

/** Fuseau inconnu du téléphone : on retombe sur celui de l'appareil plutôt que de planter le planning. */
function cleanTimezone(timezone: TimeZone): TimeZone {
  return isValidTimeZone(timezone) ? timezone : deviceTimeZone();
}

/** Liste de participants sans doublon, limitée aux utilisateurs qui existent, `firstId` en tête. */
function cleanMembers(memberIds: readonly ID[], firstId: ID): ID[] {
  const ids = Array.from(new Set([firstId, ...memberIds]));
  return ids.filter((id) => !!db.get('users', id));
}

/**
 * Quand un participant quitte le voyage :
 * - il disparaît des partages « à certains » ; un élément partagé avec lui seul redevient privé ;
 * - les éléments PARTAGÉS qu'il possédait (liste, album, événement, billet…) passent à une personne qui
 *   les voyait déjà — le créateur du voyage de préférence — sinon plus personne ne pourrait les modifier
 *   ni les supprimer. Ses éléments privés restent à lui (invisibles), il les retrouve s'il revient.
 * - exception : ses cartes postales et ses montages restent à lui, même partagés (`AUTHOR_KEPT_TABLES`) ;
 *   ceux qui les voyaient les gardent en lecture seule.
 * - ses sous-groupes passent au créateur du voyage s'il en est membre, sinon au premier membre
 *   restant ; sans membre restant, ils sont supprimés (`handOverSubgroupsAfterRemoval`).
 * `trip` est le voyage APRÈS le retrait.
 */
function tidySharesAfterRemoval(trip: Trip, removedIds: readonly ID[]): void {
  if (removedIds.length === 0) return;
  // Ses sous-groupes passent à un membre restant (ou disparaissent s'il n'en reste aucun).
  handOverSubgroupsAfterRemoval(trip, removedIds);
  const removed = new Set(removedIds);
  const members = new Set(trip.memberIds);
  for (const table of SHAREABLE_TABLES) {
    const orphans = AUTHOR_KEPT_TABLES.has(table)
      ? []
      : db.list(table, (row) => row.tripId === trip.id && removed.has(row.ownerId) && row.visibility !== 'private');
    for (const row of orphans) {
      const viewers = audienceOf(row, trip).filter((id) => members.has(id));
      const heir = viewers.includes(trip.createdBy) ? trip.createdBy : viewers[0];
      if (heir) db.update(table, row.id, { ownerId: heir, ...normalizeShare(row, heir, trip) });
    }
    const rows = db.list(
      table,
      (row) => row.tripId === trip.id && row.visibility === 'custom' && row.sharedWith.some((id) => removed.has(id)),
    );
    for (const row of rows) {
      db.update(table, row.id, normalizeShare(row, row.ownerId, trip));
    }
  }
}

/** La personne qui agit doit participer au voyage (même règle que le futur serveur). */
function requireMemberActor(trip: Trip, actorId: ID): void {
  if (!trip.memberIds.includes(actorId)) throw new ServiceError('forbidden', 'not a trip member');
}

/**
 * Seul le créateur du voyage retire quelqu'un ; chacun peut partir de lui-même. Sinon, n'importe qui
 * pourrait retirer un participant pour récupérer ses éléments partagés (même règle en SQL :
 * `trip_members_delete`).
 */
function requireRemovalRight(trip: Trip, removedIds: readonly ID[], actorId: ID): void {
  if (actorId === trip.createdBy) return;
  if (removedIds.some((id) => id !== actorId)) throw new ServiceError('forbidden', 'only the creator removes someone');
}

/** Vrai si le voyage a déjà des dépenses ou des remboursements. */
export function tripHasExpenses(tripId: ID): boolean {
  return db.list('expenses', (expense) => expense.tripId === tripId).length > 0;
}

/**
 * Participants cités dans les dépenses COMMUNES du voyage (payeur ou bénéficiaire).
 * On ne peut pas les retirer : leurs comptes deviendraient impossibles à solder.
 * Les dépenses perso (privées) n'entrent pas dans les comptes du groupe : elles ne bloquent
 * personne, et leur existence ne doit pas se deviner depuis l'écran « Modifier le voyage ».
 */
export function membersWithExpenses(tripId: ID): ID[] {
  const ids = new Set<ID>();
  for (const expense of db.list('expenses', (row) => row.tripId === tripId && row.visibility === 'group')) {
    ids.add(expense.paidBy);
    expense.shares.forEach((share) => ids.add(share.userId));
  }
  return Array.from(ids);
}

function requireRemovable(tripId: ID, removedIds: readonly ID[]): void {
  if (removedIds.length === 0) return;
  const blocked = new Set(membersWithExpenses(tripId));
  if (removedIds.some((id) => blocked.has(id))) throw new ServiceError('invalid', 'member has expenses');
}

export async function createTrip(input: TripInput, createdBy: ID): Promise<Trip> {
  if (!db.get('users', createdBy)) throw new ServiceError('not-found', `users/${createdBy}`);
  if (!isValidISODate(input.startDate)) throw new ServiceError('invalid', 'startDate');
  const endDate = input.oneWay ? oneWaySpanEnd(input.startDate, input.destination) : input.endDate;
  checkDates(input.startDate, endDate);
  const trip: Trip = {
    ...newEntity(),
    name: requireName(input.name),
    destination: input.destination.replace(/\s+/g, ' ').trim(),
    startDate: input.startDate,
    endDate,
    oneWay: input.oneWay === true,
    type: input.type,
    coverKey: input.coverKey,
    baseCurrency: cleanCurrency(input.baseCurrency),
    timezone: cleanTimezone(input.timezone),
    memberIds: cleanMembers(input.memberIds, createdBy),
    createdBy,
  };
  return db.insert('trips', trip);
}

/**
 * Modifie un voyage. Seuls les champs fournis changent. Renvoie `undefined`
 * si le voyage n'existe plus. `actorId` : la personne qui modifie ; elle doit
 * participer au voyage.
 *
 * Deux protections liées aux comptes : la devise du voyage ne change plus dès
 * qu'une dépense existe (les taux enregistrés deviendraient faux), et un
 * participant cité dans une dépense ne peut pas être retiré.
 */
/**
 * « Personnes prévues » : prénoms de ceux qui viendront sans être encore dans l'app. Seul le créateur
 * du voyage les donne (`forbidden` sinon, comme sur le serveur). Les noms déjà là gardent leur place.
 * Quelqu'un que les comptes citent ne se retire pas (`invalid`), comme un participant.
 */
export async function setPlannedGuests(tripId: ID, names: readonly string[], actorId: ID): Promise<Trip> {
  const trip = db.get('trips', tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${tripId}`);
  if (trip.createdBy !== actorId) throw new ServiceError('forbidden', 'only the trip creator sets planned guests');
  const previous = plannedGuestsOf(trip);
  const plannedGuests = normalizePlannedGuests(names, previous, newId);
  requireRemovable(tripId, previous.map((guest) => guest.id).filter((id) => !plannedGuests.some((guest) => guest.id === id)));
  const updated = db.update('trips', tripId, { plannedGuests });
  if (!updated) throw new ServiceError('not-found', `trips/${tripId}`);
  return updated;
}

export async function updateTrip(tripId: ID, patch: TripPatch, actorId: ID): Promise<Trip | undefined> {
  const current = db.get('trips', tripId);
  if (!current) return undefined;
  requireMemberActor(current, actorId);

  const next: Partial<Trip> = {};
  if (patch.name !== undefined) next.name = requireName(patch.name);
  if (patch.destination !== undefined) next.destination = patch.destination.replace(/\s+/g, ' ').trim();
  const oneWay = patch.oneWay ?? current.oneWay === true;
  if (patch.startDate !== undefined || patch.endDate !== undefined || patch.oneWay !== undefined || (oneWay && patch.destination !== undefined)) {
    const startDate = patch.startDate ?? current.startDate;
    if (!isValidISODate(startDate)) throw new ServiceError('invalid', 'startDate');
    const endDate = oneWay ? oneWaySpanEnd(startDate, next.destination ?? current.destination) : (patch.endDate ?? current.endDate);
    checkDates(startDate, endDate);
    next.startDate = startDate;
    next.endDate = endDate;
    next.oneWay = oneWay;
  }
  if (patch.type !== undefined) next.type = patch.type;
  if (patch.coverKey !== undefined) next.coverKey = patch.coverKey;
  if (patch.baseCurrency !== undefined) {
    const baseCurrency = cleanCurrency(patch.baseCurrency);
    if (baseCurrency !== current.baseCurrency) {
      if (tripHasExpenses(tripId)) throw new ServiceError('invalid', 'currency is locked by expenses');
      next.baseCurrency = baseCurrency;
    }
  }
  if (patch.timezone !== undefined) next.timezone = cleanTimezone(patch.timezone);
  if (patch.memberIds !== undefined) {
    next.memberIds = cleanMembers(patch.memberIds, current.createdBy);
    const kept = new Set(next.memberIds);
    const removedIds = current.memberIds.filter((id) => !kept.has(id));
    requireRemovalRight(current, removedIds, actorId);
    requireRemovable(tripId, removedIds);
  }

  const updated = db.update('trips', tripId, next);
  if (updated && next.memberIds) {
    const kept = new Set(updated.memberIds);
    tidySharesAfterRemoval(
      updated,
      current.memberIds.filter((id) => !kept.has(id)),
    );
  }
  // Fuseau, dates ou participants modifiés : les rappels programmés peuvent changer.
  if (updated) await syncRemindersForCurrentUser();
  return updated;
}

/**
 * Ajoute un participant (sans effet s'il y est déjà). Renvoie `undefined` si
 * le voyage n'existe plus. `actorId` : la personne qui ajoute ; elle doit
 * participer au voyage.
 */
export async function addMember(tripId: ID, userId: ID, actorId: ID): Promise<Trip | undefined> {
  const trip = db.get('trips', tripId);
  if (!trip) return undefined;
  requireMemberActor(trip, actorId);
  if (!db.get('users', userId)) throw new ServiceError('not-found', `users/${userId}`);
  if (trip.memberIds.includes(userId)) return trip;
  return db.update('trips', tripId, { memberIds: [...trip.memberIds, userId] });
}

/**
 * Retire un participant. Le créateur du voyage ne peut pas être retiré, ni une
 * personne citée dans une dépense (payeur ou bénéficiaire). Ses listes, albums
 * et billets restent en place. `actorId` : la personne qui retire ; elle doit
 * participer au voyage, et être le créateur sauf si elle se retire elle-même.
 */
export async function removeMember(tripId: ID, userId: ID, actorId: ID): Promise<Trip | undefined> {
  const trip = db.get('trips', tripId);
  if (!trip) return undefined;
  requireMemberActor(trip, actorId);
  if (userId === trip.createdBy) throw new ServiceError('forbidden', 'cannot remove the creator');
  if (!trip.memberIds.includes(userId)) return trip;
  requireRemovalRight(trip, [userId], actorId);
  requireRemovable(tripId, [userId]);
  const updated = db.update('trips', tripId, { memberIds: trip.memberIds.filter((id) => id !== userId) });
  if (updated) {
    if (userId === actorId) keepTripBudget(tripId, null, actorId);
    tidySharesAfterRemoval(updated, [userId]);
    await syncRemindersForCurrentUser();
  }
  return updated;
}

/** Vrai si une ligne restante (d'un autre voyage) utilise encore ce fichier : on ne doit alors pas l'effacer. */
export function isFileStillUsed(path: string): boolean {
  return (
    db.list('media', (row) => row.file === path || row.thumbnailFile === path).length > 0 ||
    db.list('messages', (row) => row.mediaFile === path || row.mediaThumbnailFile === path).length > 0 ||
    db.list('tickets', (row) => row.file === path).length > 0 ||
    db.list(
      'postcards',
      (row) => row.frontFile === path || row.backFile === path || postcardDesignFiles(row.design).includes(path),
    ).length > 0 ||
    db.list('montages', (row) => row.resultFile === path || row.resultThumbnailFile === path).length > 0
  );
}

/**
 * Supprime un voyage et TOUT ce qu'il contient (listes, dépenses, albums,
 * médias, messages, planning, billets, cartes postales, montages) ainsi que les fichiers associés.
 * `actorId` : la personne qui supprime ; ce doit être le créateur du voyage.
 */
export async function deleteTrip(tripId: ID, actorId: ID): Promise<void> {
  const trip = db.get('trips', tripId);
  if (!trip) return;
  if (actorId !== trip.createdBy) throw new ServiceError('forbidden', 'creator only');

  // Les faux voyageurs ne doivent pas « répondre » dans un voyage supprimé.
  cancelSimulatedReplies();

  const inTrip = (row: { tripId: ID }) => row.tripId === tripId;
  const files: (string | null)[] = [];

  db.removeWhere('media', inTrip).forEach((row) => files.push(row.file, row.thumbnailFile));
  db.removeWhere('messages', inTrip).forEach((row) => files.push(row.mediaFile, row.mediaThumbnailFile));
  db.removeWhere('tickets', inTrip).forEach((row) => files.push(row.file));
  db.removeWhere('postcards', inTrip).forEach((row) =>
    files.push(row.frontFile, row.backFile, ...postcardDesignFiles(row.design)),
  );
  db.removeWhere('montages', inTrip).forEach((row) => {
    files.push(row.resultFile, row.resultThumbnailFile);
    // La dernière sélection CapCut (gardée sur le téléphone) disparaît avec son montage.
    session.setCapcutSelection(row.id, null);
  });
  db.removeWhere('albums', inTrip);
  db.removeWhere('planEvents', inTrip);
  db.removeWhere('subgroups', inTrip);
  db.removeWhere('tripInterests', inTrip);
  db.removeWhere('expenses', inTrip);
  db.removeWhere('checklistItems', inTrip);
  const checklists = db.removeWhere('checklists', inTrip);
  db.remove('trips', tripId);
  keepTripBudget(tripId, null, actorId);

  // Préférence « masquer les éléments effectués » des listes supprimées : inutile de la garder.
  const hideDone = { ...session.get().hideDoneByChecklist };
  let hideDoneChanged = false;
  for (const checklist of checklists) {
    if (checklist.id in hideDone) {
      delete hideDone[checklist.id];
      hideDoneChanged = true;
    }
  }
  if (hideDoneChanged) session.set({ hideDoneByChecklist: hideDone });

  const uniqueFiles = Array.from(new Set(files.filter((file): file is string => !!file)));
  await Promise.all(uniqueFiles.filter((file) => !isFileStillUsed(file)).map((file) => deleteFile(file)));
  await syncRemindersForCurrentUser();
}
