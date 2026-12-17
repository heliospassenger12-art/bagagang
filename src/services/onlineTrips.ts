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
import * as Crypto from 'expo-crypto';
import { Share } from 'react-native';

import { db } from '@/data/db';
import { syncState } from '@/data/syncState';
import { canPushRow, inviteAppLink, makeInviteCode, parseInviteCode, TRIP_TABLES } from '@/domain/sync';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { currentRemote, fetchTripFully, noteChange, syncNow } from './sync/engine';
import { RemoteFailure, type InvitePreview, type Remote } from './sync/remote';

function requireAccount(actorId: ID): { me: ID; remote: Remote } {
  const me = syncState.get().accountUserId;
  const remote = currentRemote();
  if (!me || !remote) throw new ServiceError('needs-account');
  // On n'agit en ligne qu'en son propre nom (pas avec le sélecteur « Je suis… »).
  if (actorId !== me) throw new ServiceError('forbidden', 'not the account owner');
  return { me, remote };
}

/** Transforme un échec du serveur en erreur de service. */
function fromRemote(error: unknown): ServiceError {
  if (error instanceof ServiceError) return error;
  if (error instanceof RemoteFailure) {
    if (/invite-not-found/.test(error.message)) return new ServiceError('not-found', 'invite');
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
  const { me } = requireAccount(actorId);
  const trip = db.get('trips', tripId);
  if (!trip) throw new ServiceError('not-found', `trips/${tripId}`);
  if (!trip.memberIds.includes(me)) throw new ServiceError('forbidden', 'not a member');
  if (syncState.isTripOnline(tripId)) return;
  if (simulatedMembersOf(tripId).length > 0) throw new ServiceError('invalid', 'simulated members');

  syncState.addOnlineTrip(tripId);
  noteChange({ table: 'users', id: me, op: 'upsert' });
  noteChange({ table: 'trips', id: tripId, op: 'upsert' });
  // Tout ce que la personne peut écrire dans ce voyage part avec lui (le reste appartient à d'autres).
  TRIP_TABLES.forEach((table) => {
    db.list(table, (row) => row.tripId === tripId).forEach((row) => {
      const albumOwner = table === 'media' ? db.get('albums', (row as { albumId?: ID }).albumId)?.ownerId : null;
      if (canPushRow(table, row as unknown as Record<string, unknown>, me, albumOwner)) {
        noteChange({ table, id: row.id, op: 'upsert' });
      }
    });
  });
  await syncNow();
}

/** Vrai si le voyage est bien arrivé sur le serveur (plus rien en attente pour lui). */
function tripIsOnServer(tripId: ID): boolean {
  return !syncState.get().outbox.some((entry) => entry.table === 'trips' && entry.id === tripId);
}

/** Code d'invitation du voyage (le même pour tout le monde, créé au premier besoin). */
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
  try {
    const existing = await remote.selectWhere('trip_invites', 'trip_id', [tripId]);
    const known = existing.find((row) => typeof row.code === 'string');
    if (known) return known.code as string;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = makeInviteCode(Crypto.getRandomBytes(8));
      try {
        await remote.insertInvite({ code, trip_id: tripId, created_by: me });
        return code;
      } catch (error) {
        // Code déjà pris (très rare) : on en tire un autre.
        if (!(error instanceof RemoteFailure && error.code === '23505')) throw error;
      }
    }
    throw new ServiceError('network', 'no free code');
  } catch (error) {
    throw fromRemote(error);
  }
}

/**
 * Lien d'invitation à envoyer : la version web quand elle est en ligne (il marche pour tout le
 * monde, iPhone ou Android, app installée ou non), sinon le lien qui ouvre l'app BagaGang.
 */
export function inviteLink(code: string): string {
  const web = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  return web && /^https:\/\//.test(web) ? `${web}/rejoindre/${code}` : inviteAppLink(code);
}

/** Voyage proposé par un code (nom, destination, dates, nombre de participants). */
export async function previewInvite(input: string, actorId: ID): Promise<InvitePreview> {
  const { remote } = requireAccount(actorId);
  const code = parseInviteCode(input);
  if (!code) throw new ServiceError('invalid', 'code');
  let preview: InvitePreview | null;
  try {
    preview = await remote.invitePreview(code);
  } catch (error) {
    throw fromRemote(error);
  }
  if (!preview) throw new ServiceError('not-found', 'invite');
  return preview;
}

/**
 * Rejoint le voyage d'un code et le télécharge. `guestId` : « C'est moi » parmi les personnes prévues
 * (sa place disparaît ; on garde son propre prénom ou surnom). Renvoie l'identifiant du voyage.
 */
export async function joinTripWithCode(input: string, actorId: ID, guestId?: string | null): Promise<ID> {
  const { me, remote } = requireAccount(actorId);
  const code = parseInviteCode(input);
  if (!code) throw new ServiceError('invalid', 'code');
  // Ma fiche doit être sur le serveur avant de rejoindre (les autres participants la verront).
  if (syncState.get().outbox.some((entry) => entry.table === 'users' && entry.id === me)) await syncNow();
  try {
    const tripId = await remote.joinTrip(code, guestId ?? null);
    if (!(await fetchTripFully(remote, tripId, me))) throw new ServiceError('not-found', 'trip');
    return tripId;
  } catch (error) {
    throw fromRemote(error);
  }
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
