/**
 * Voyages partagés en ligne et invitations.
 *
 * - `shareTripOnline` : le voyage (et ses dépenses) part au serveur ; les autres participants le
 *   recevront. Un voyage avec des voyageurs de démonstration ne peut pas partir en ligne : ce ne sont
 *   pas de vraies personnes.
 * - `createInvite` : un code (ex. ABCD-2345) et un lien à envoyer à ses amis.
 * - `previewInvite` / `joinTripWithCode` : l'ami connecté voit le voyage puis le rejoint.
 */
import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState, type TripInvite } from '@/data/syncState';
import { writeInviteCard } from '@/domain/inviteCard';
import { keyFromText, openRow } from '@/domain/sealing';
import { canPushRow, inviteAppLink, inviteTail, parseInviteCode, parseInviteLink, TRIP_TABLES } from '@/domain/sync';
import type { ID } from '@/domain/types';
import { isUnnamed } from '@/domain/users';

import { ServiceError } from './errors';
import { takeMyGuestPlaces } from './expenses';
import { syncRemindersForCurrentUser } from './reminderSync';
import { currentRemote, fetchTripFully, noteChange, removeTripLocally, resealTrip, syncNow } from './sync/engine';
import { capturedInviteKey, forgetCapturedKey } from './sync/inviteKey';
import { RemoteFailure, type InvitePreview, type Remote } from './sync/remote';
import { replaceTripKey } from './sync/tripKeys';
import { checkSealing, createTripKey, isTripSealed, noteClearTrip } from './sync/vault';
import { keepTripBudget } from './tripBudgets';
import { membersWithExpenses } from './trips';

function requireAccount(actorId: ID): { me: ID; remote: Remote } {
  const me = syncState.get().accountUserId;
  const remote = currentRemote();
  if (!me || !remote) throw new ServiceError('needs-account');
  // On n'agit en ligne qu'en son propre nom.
  if (actorId !== me) throw new ServiceError('forbidden', 'not the account owner');
  return { me, remote };
}

/** Transforme un échec du serveur en erreur de service. */
function fromRemote(error: unknown): ServiceError {
  if (error instanceof ServiceError) return error;
  if (error instanceof RemoteFailure) {
    if (/invite-not-found/.test(error.message)) return new ServiceError('not-found', 'invite');
    // Trop de mauvais codes en une heure : le serveur fait patienter (contre les essais en série).
    if (/too-many/.test(error.message)) return new ServiceError('forbidden', 'too-many');
    if (error.code || error.status) return new ServiceError('forbidden', error.message);
  }
  return new ServiceError('network', error instanceof Error ? error.message : String(error));
}

/** Les voyageurs de démonstration d'un voyage (ils l'empêchent de partir en ligne). */
export function simulatedMembersOf(tripId: ID): ID[] {
  const trip = db.get('trips', tripId);
  if (!trip) return [];
  return trip.memberIds.filter((id) => db.get('users', id)?.isSimulated === true);
}

/** Met un voyage en ligne. Sans effet s'il l'est déjà. */
export async function shareTripOnline(tripId: ID, actorId: ID): Promise<void> {
  const { me, remote } = requireAccount(actorId);
  const trip = db.get('trips', tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${tripId}`);
  if (!trip.memberIds.includes(me)) throw new ServiceError('forbidden', 'not a member');
  if (syncState.isTripOnline(tripId)) return;
  if (simulatedMembersOf(tripId).length > 0) throw new ServiceError('invalid', 'simulated members');

  // Tout nouveau voyage en ligne est chiffré : sa clé existe et est enregistrée AVANT le premier envoi.
  // Sans réponse du serveur, on ne met rien en ligne (sinon il partirait peut-être en clair).
  let sealed: boolean;
  try {
    sealed = await checkSealing(remote, true);
  } catch (error) {
    throw fromRemote(error);
  }
  if (sealed) await createTripKey(tripId);
  syncState.addOnlineTrip(tripId);
  noteChange({ table: 'users', id: me, op: 'upsert' });
  noteChange({ table: 'trips', id: tripId, op: 'upsert' });
  // Mon budget de ce voyage est dans ma fiche privée : mes autres appareils le reçoivent avec lui.
  db.list('profiles', (row) => row.userId === me && Object.hasOwn(row.tripBudgets ?? {}, tripId)).forEach((row) => {
    noteChange({ table: 'profiles', id: row.id, op: 'upsert' });
  });
  // Tout ce que la personne peut écrire dans ce voyage part avec lui (le reste appartient à d'autres).
  TRIP_TABLES.forEach((table) => {
    db.list(table, (row) => row.tripId === tripId).forEach((row) => {
      const albumOwner = table === 'media' ? db.get('albums', (row as { albumId?: ID }).albumId)?.ownerId : null;
      if (canPushRow(table, row as unknown as Record<string, unknown>, me, albumOwner)) {
        noteChange({ table, id: row.id, op: 'upsert', ...(table === 'messages' ? { fresh: true } : null) });
      }
    });
  });
  await syncNow();
}

/** Vrai si le voyage est bien arrivé sur le serveur (plus rien en attente pour lui). */
function tripIsOnServer(tripId: ID): boolean {
  return !syncState.get().outbox.some((entry) => entry.table === 'trips' && entry.id === tripId);
}

/**
 * Code d'invitation du voyage. C'est le SERVEUR qui le fabrique (jamais le téléphone) : le même pour
 * tous les participants tant qu'il est valable, renouvelé avant sa fin, annulé dès que quelqu'un part.
 */
export async function createInvite(tripId: ID, actorId: ID): Promise<string> {
  const { me, remote } = requireAccount(actorId);
  const trip = db.get('trips', tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${tripId}`);
  if (!trip.memberIds.includes(me)) throw new ServiceError('forbidden', 'not a member');
  if (!syncState.isTripOnline(tripId)) await shareTripOnline(tripId, actorId);
  if (!tripIsOnServer(tripId)) {
    await syncNow();
    if (!tripIsOnServer(tripId)) throw new ServiceError('network', 'trip not pushed');
  }
  if (isTripSealed(tripId)) {
    // Le lien contient la clé : il faut la dernière, et que le voyage soit bien fermé avec elle.
    await syncNow();
    if (syncState.get().strandedTripIds.includes(tripId)) throw new ServiceError('needs-link', 'old key');
    if (syncState.get().tripEpochs[tripId]) {
      await resealTrip(remote, tripId);
      await syncNow();
      if (!tripIsOnServer(tripId)) throw new ServiceError('network', 'trip not pushed');
    }
  }
  try {
    const code = await remote.createInvite(tripId);
    keepInvite(tripId, { code, until: await remote.inviteExpiry(code).catch(() => null) });
    return code;
  } catch (error) {
    throw fromRemote(error);
  }
}

/** Le lien en cours d'un voyage, gardé ici : on le retrouve en revenant sur l'écran (il se perdait en le quittant). */
function keepInvite(tripId: ID, invite: TripInvite | null): void {
  const { [tripId]: _, ...others } = syncState.get().invites;
  syncState.set({ invites: invite ? { ...others, [tripId]: invite } : others });
}

/**
 * Relit le lien en cours : créé ici, sur mon autre téléphone ou par un ami, c'est le même pour tout le voyage. Annulé ou trop vieux, il
 * est oublié, et JAMAIS refait tout seul. Sans réseau : on garde celui qu'on connaissait.
 */
export async function refreshInvite(tripId: ID): Promise<void> {
  const remote = currentRemote();
  if (!remote || !syncState.isTripOnline(tripId)) return;
  try {
    const now = Date.now();
    const alive = (await remote.selectWhere('trip_invites', 'trip_id', [tripId]))
      .flatMap((row) => (typeof row.code === 'string' && typeof row.expires_at === 'string' ? [{ code: row.code, until: row.expires_at }] : []))
      .filter((invite) => Date.parse(invite.until) > now)
      .sort((a, b) => Date.parse(b.until) - Date.parse(a.until));
    keepInvite(tripId, alive[0] ?? null);
  } catch {
    // Pas de réseau : rien ne change.
  }
}

/** Annule le lien d'invitation : plus personne n'entre avec. « Créer le lien » en donne ensuite un nouveau. */
export async function cancelInvite(tripId: ID, actorId: ID): Promise<void> {
  const { me, remote } = requireAccount(actorId);
  if (!db.get('trips', tripId)?.memberIds.includes(me)) throw new ServiceError('forbidden', 'not a member');
  try {
    await remote.cancelInvites(tripId);
  } catch (error) {
    throw fromRemote(error);
  }
  keepInvite(tripId, null);
}

/**
 * Lien d'invitation à envoyer : la version web quand elle est en ligne (il marche pour tout le
 * monde, iPhone ou Android, app installée ou non), sinon le lien qui ouvre l'app BagaGang.
 */
export function inviteLink(code: string, tripId: ID): string {
  const web = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  // Voyage chiffré : sa clé est à la fin du lien, là où les navigateurs ne l'envoient à personne. À côté d'elle, qui invite et pour quel
  // voyage : la personne le lit avant de donner son e-mail. Un voyage en clair n'a pas de clé : son lien reste court, sans annonce.
  const key = syncState.get().tripKeys[tripId] ?? null;
  const trip = key ? db.get('trips', tripId) : undefined;
  const me = db.get('users', session.get().currentUserId ?? '');
  const card = trip ? writeInviteCard(isUnnamed(me) ? '' : (me?.name ?? ''), trip) : null;
  if (!web || !/^https:\/\//.test(web)) return inviteAppLink(code, key, card);
  const tail = inviteTail(key, card);
  return `${web}/rejoindre/${code}${tail ? `#${tail}` : ''}`;
}

/** Vrai si le code seul ne suffit pas pour ce voyage : il faut envoyer le lien entier. */
export function inviteNeedsLink(tripId: ID): boolean {
  return isTripSealed(tripId);
}

/** La clé qui va avec ce code : dans le texte collé, dans le lien ouvert, ou gardée depuis. */
function keyFor(input: string, code: string): string | null {
  const state = syncState.get();
  return parseInviteLink(input)?.key ?? capturedInviteKey(code) ?? (state.pendingInviteCode === code ? state.pendingInviteKey : null);
}

/** « Oui, je connais cette personne » : la carte d'arrivée disparaît sur ce téléphone. */
export function acknowledgeArrival(tripId: ID, userId: ID): void {
  syncState.set({ arrivals: syncState.get().arrivals.filter((one) => one.tripId !== tripId || one.userId !== userId) });
}

/**
 * Aperçu d'un voyage chiffré, relu avec la clé du lien. `needs-link` : le code est bon mais il manque la
 * clé (code dicté, lien coupé). Un lien AVEC clé pour un voyage en clair est refusé : ce serait un piège.
 */
function openPreview(preview: InvitePreview, keyText: string | null): { opened: InvitePreview; key: string | null } {
  const known = syncState.get().tripKeys[preview.trip_id] ?? null;
  if (!preview.sealed) {
    if (keyText || known) throw new ServiceError('invalid', 'not sealed');
    return { opened: preview, key: null };
  }
  // La clé gardée ici d'abord ; celle du lien si elle a changé depuis (`joinTripWithCode` vérifie qu'elle est la suite).
  for (const text of [known, keyText]) {
    const key = keyFromText(text);
    const row = key && openRow('trips', { ...preview, id: preview.trip_id }, key);
    if (row) return { opened: { ...preview, ...(row as Partial<InvitePreview>), sealed: null }, key: text };
  }
  throw new ServiceError('needs-link', 'trip key');
}

async function readPreview(remote: Remote, input: string): Promise<{ code: string; preview: InvitePreview; key: string | null }> {
  const code = parseInviteCode(input);
  if (!code) throw new ServiceError('invalid', 'code');
  let raw: InvitePreview | null;
  try {
    raw = await remote.invitePreview(code);
  } catch (error) {
    throw fromRemote(error);
  }
  if (!raw) throw new ServiceError('not-found', 'invite');
  const { opened, key } = openPreview(raw, keyFor(input, code));
  return { code, preview: opened, key };
}

/** Voyage proposé par un code (nom, destination, dates, nombre de participants). */
export async function previewInvite(input: string, actorId: ID): Promise<InvitePreview> {
  const { remote } = requireAccount(actorId);
  return (await readPreview(remote, input)).preview;
}

/**
 * Rejoint le voyage d'un code et le télécharge. `guestId` : « C'est moi » parmi les personnes prévues
 * (sa place disparaît ; on garde son propre prénom ou surnom, et les dépenses notées à ce nom deviennent les
 * siennes). Renvoie l'identifiant du voyage.
 */
export async function joinTripWithCode(input: string, actorId: ID, guestId?: string | null): Promise<ID> {
  const { me, remote } = requireAccount(actorId);
  // La clé est vérifiée AVANT de rejoindre : jamais dans un voyage qu'on ne pourrait pas lire.
  const { code, preview, key } = await readPreview(remote, input);
  const wasMember = syncState.isTripOnline(preview.trip_id);
  // Ma fiche doit être sur le serveur avant de rejoindre (les autres participants la verront).
  if (syncState.get().outbox.some((entry) => entry.table === 'users' && entry.id === me)) await syncNow();
  try {
    const tripId = await remote.joinTrip(code, guestId ?? null);
    // Code inconnu, expiré ou annulé : le serveur répond « rien » (sans dire lequel des trois).
    if (!tripId || tripId !== preview.trip_id) throw new ServiceError('not-found', 'invite');
    if (key && !(await replaceTripKey(remote, tripId, me, key, wasMember))) throw new ServiceError('needs-link', 'trip key');
    if (!key) noteClearTrip(tripId);
    if (!(await fetchTripFully(remote, tripId, me))) throw new ServiceError('not-found', 'trip');
    if (guestId) {
      syncState.set({ guestPlaces: { ...syncState.get().guestPlaces, [tripId]: guestId } });
      takeMyGuestPlaces(me);
    }
    forgetCapturedKey();
    // Ses participants lisent mes coordonnées comme avant : elles avaient pu être retirées de ma fiche.
    if (!key && syncState.get().sealing) noteChange({ table: 'users', id: me, op: 'upsert' });
    // Dépose mes coordonnées chiffrées et range la clé dans mon trousseau (sans faire attendre).
    if (key) void syncNow();
    return tripId;
  } catch (error) {
    throw fromRemote(error);
  }
}

/**
 * Quitter un voyage en ligne qu'on a rejoint. Il disparaît d'ici ; ce qu'on y a partagé reste aux autres
 * (la base le confie à quelqu'un, puis le créateur change la clé). Le créateur ne part pas : il supprime.
 * `invalid` : cité dans une dépense du groupe. `network` : rien n'a changé, on est toujours dedans.
 */
export async function leaveTrip(tripId: ID, actorId: ID): Promise<void> {
  const { me, remote } = requireAccount(actorId);
  const check = () => {
    const trip = db.get('trips', tripId);
    if (!trip) return false;
    if (trip.createdBy === me || !trip.memberIds.includes(me)) throw new ServiceError('forbidden', 'cannot leave');
    if (!syncState.isTripOnline(tripId)) throw new ServiceError('forbidden', 'not online');
    if (membersWithExpenses(tripId).includes(me)) throw new ServiceError('invalid', 'member has expenses');
    return true;
  };
  if (!check()) return;
  // Ce qu'on a écrit part d'abord, et une dépense ajoutée ailleurs entre-temps arrive ici.
  await syncNow();
  if (!check()) return;
  try {
    await remote.deleteMember(tripId, me);
  } catch (error) {
    throw fromRemote(error);
  }
  removeTripLocally(tripId);
  keepTripBudget(tripId, null, me);
  await syncRemindersForCurrentUser();
}

/**
 * Ouvre la feuille de partage du téléphone avec le message d'invitation. Renvoie `false` si elle
 * n'a pas pu s'ouvrir (navigateur sans partage) : l'écran propose alors de copier le code.
 */
export async function shareInviteMessage(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch (error) {
    console.warn('[invite] partage impossible', error);
    return false;
  }
}

/** Copie un texte (le code) dans le presse-papiers. */
export async function copyInviteCode(code: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(code);
  } catch {
    return false;
  }
}
