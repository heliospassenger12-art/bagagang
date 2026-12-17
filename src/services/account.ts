/**
 * Compte BagaGang : connexion par e-mail avec un code à 6 chiffres (pas de mot de passe).
 *
 * 1. `sendLoginCode(email)` : Supabase envoie un e-mail avec un code.
 * 2. `verifyLoginCode(email, code)` : le code est vérifié ; le téléphone est relié au compte.
 *
 * Relier le téléphone : l'identifiant local de la personne (créé à l'accueil) devient celui de son
 * compte, partout dans les données du téléphone. Ses voyages restent sur le téléphone ; seuls ceux
 * qu'elle partage en ligne partent au serveur.
 */
import { db, useDbStore } from '@/data/db';
import { session } from '@/data/session';
import { flushStorage } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { checkEmail } from '@/domain/profile';
import { replaceIdEverywhere } from '@/domain/sync';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { isBackendConfigured, supabaseClient } from './sync/client';
import { noteChange, startSync, stopSync } from './sync/engine';
import { clearPendingLink, linkRedirectUrl, pendingLink } from './sync/linkSignIn';

/** Vrai si l'app peut se connecter à un compte (réglages Supabase présents). */
export function isAccountAvailable(): boolean {
  return isBackendConfigured();
}

function requireClient() {
  const client = supabaseClient();
  if (!client) throw new ServiceError('forbidden', 'backend not configured');
  return client;
}

/** Adresse nettoyée (minuscules) ou `invalid`. */
function cleanEmail(email: string): string {
  const check = checkEmail(email);
  if (!check.ok) throw new ServiceError('invalid', 'email');
  return check.email;
}

/** Une erreur d'Auth sans réponse du serveur = pas de réseau. */
function authError(error: { status?: number; message?: string }): ServiceError {
  if (!error.status) return new ServiceError('network', error.message);
  // Trop d'e-mails ou d'essais d'affilée : le serveur fait patienter.
  if (error.status === 429) return new ServiceError('forbidden', 'too-many');
  return new ServiceError('invalid', error.message);
}

/** Envoie le code de connexion par e-mail (crée le compte s'il n'existe pas). */
export async function sendLoginCode(email: string): Promise<void> {
  const client = requireClient();
  const emailRedirectTo = linkRedirectUrl();
  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail(email),
    options: { shouldCreateUser: true, ...(emailRedirectTo ? { emailRedirectTo } : {}) },
  });
  if (error) throw authError(error);
}

/**
 * Version web : la personne a touché le lien de l'e-mail. Relie ce téléphone au compte.
 * - `none` : pas de lien à traiter ; `waiting` : l'accueil n'est pas encore fait (on réessaiera) ;
 * - `linked` : connecté ; `expired` : lien trop vieux ou déjà utilisé ; `failed` : autre souci.
 */
export async function completeLinkSignIn(): Promise<'none' | 'waiting' | 'linked' | 'expired' | 'failed'> {
  const link = pendingLink();
  if (!link) return 'none';
  if (link.kind === 'error') {
    clearPendingLink();
    return 'expired';
  }
  const deviceUserId = session.get().deviceUserId;
  if (!deviceUserId || !db.get('users', deviceUserId)) return 'waiting';
  clearPendingLink();
  const client = supabaseClient();
  if (!client) return 'failed';
  try {
    const { data, error } = await client.auth.setSession({
      access_token: link.accessToken,
      refresh_token: link.refreshToken,
    });
    const user = data.user ?? data.session?.user;
    if (error || !user) return error?.status ? 'expired' : 'failed';
    if (syncState.get().accountUserId === user.id) return 'linked';
    await linkAccount(user.id, (user.email ?? '').toLowerCase());
    return 'linked';
  } catch (failure) {
    console.warn('[account] connexion par lien impossible', failure);
    return 'failed';
  }
}

/** Vérifie le code reçu, puis relie ce téléphone au compte. */
export async function verifyLoginCode(email: string, code: string): Promise<ID> {
  const client = requireClient();
  const token = code.replace(/\s/g, '');
  if (!/^\d{6,10}$/.test(token)) throw new ServiceError('invalid', 'code');
  const cleaned = cleanEmail(email);
  const { data, error } = await client.auth.verifyOtp({ email: cleaned, token, type: 'email' });
  if (error) throw authError(error);
  const userId = data.user?.id;
  if (!userId) throw new ServiceError('invalid', 'no user');
  await linkAccount(userId, cleaned);
  return userId;
}

/**
 * Relie ce téléphone au compte `userId` (partie locale, testée sans réseau).
 * - Refuse un AUTRE compte que celui déjà relié une fois (ses voyages en ligne sont sur le téléphone).
 * - L'identifiant local de la personne devient `userId` dans toutes les données.
 * - La fiche de la personne (et sa fiche privée) part au serveur, puis la synchro démarre.
 */
export async function linkAccount(userId: ID, email: string): Promise<void> {
  const state = syncState.get();
  if (state.linkedUserId && state.linkedUserId !== userId) throw new ServiceError('forbidden', 'other account');
  const deviceUserId = session.get().deviceUserId;
  if (!deviceUserId || !db.get('users', deviceUserId)) throw new ServiceError('not-found', 'device user');

  if (deviceUserId !== userId) {
    stopSync();
    db.replaceAll(replaceIdEverywhere(pickTables(), deviceUserId, userId));
    session.set({ deviceUserId: userId, currentUserId: userId });
  } else {
    session.set({ currentUserId: userId });
  }
  syncState.set({ accountUserId: userId, linkedUserId: userId, accountEmail: email, status: 'idle', lastError: null });
  await flushStorage();
  startSync();
  noteChange({ table: 'users', id: userId, op: 'upsert' });
  // La fiche privée remplie avant la connexion part aussi (le serveur garde la plus récente).
  db.list('profiles', (profile) => profile.userId === userId).forEach((profile) => {
    noteChange({ table: 'profiles', id: profile.id, op: 'upsert' });
  });
}

/** Les tables seules (sans les fonctions du magasin). */
function pickTables() {
  const state = useDbStore.getState();
  const tables = {} as ReturnType<typeof useDbStore.getState>;
  db.tableNames().forEach((name) => {
    (tables as Record<string, unknown>)[name] = state[name];
  });
  return tables;
}

/** Se déconnecter : les données restent sur le téléphone, la synchro s'arrête. */
export async function signOut(): Promise<void> {
  const client = supabaseClient();
  if (client) {
    try {
      await client.auth.signOut();
    } catch (error) {
      console.warn('[account] déconnexion du serveur impossible', error);
    }
  }
  syncState.set({ accountUserId: null, accountEmail: null, status: 'off' });
  stopSync();
  startSync();
}

/**
 * Supprime le compte en ligne (exigé par Apple) : fonction `delete_my_account` de `supabase/schema.sql`.
 * Les voyages restent sur CE téléphone, comme après une déconnexion, mais ne sont plus reliés à rien :
 * un autre compte pourra être créé ensuite.
 */
export async function deleteAccount(): Promise<void> {
  const client = requireClient();
  if (!syncState.get().accountUserId) throw new ServiceError('forbidden', 'not signed in');
  const { error } = await client.rpc('delete_my_account');
  if (error) {
    // Sans réponse du serveur : pas de réseau, rien n'a été supprimé.
    if (!('code' in error) || !error.code) throw new ServiceError('network', error.message);
    throw new ServiceError('invalid', error.message);
  }
  forgetAccountLocally();
  try {
    await client.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.warn('[account] fin de session impossible', error);
  }
}

/** Partie locale de la suppression (testée sans réseau). */
export function forgetAccountLocally(): void {
  stopSync();
  syncState.set({
    accountUserId: null,
    accountEmail: null,
    linkedUserId: null,
    onlineTripIds: [],
    knownMembers: {},
    uploadedFiles: [],
    outbox: [],
    cursors: {},
    deletionsCursor: null,
    status: 'off',
    lastSyncAt: null,
    lastError: null,
    rejectedCount: 0,
  });
  startSync();
}

/**
 * Au démarrage : si la session du compte a disparu (déconnecté ailleurs, expirée), l'app repasse
 * en mode « ce téléphone seulement » sans rien effacer.
 */
export async function checkAccountSession(): Promise<void> {
  const client = supabaseClient();
  if (!client || !syncState.get().accountUserId) return;
  try {
    const { data } = await client.auth.getSession();
    if (!data.session) syncState.set({ accountUserId: null, accountEmail: null, status: 'off' });
  } catch (error) {
    console.warn('[account] session illisible', error);
  }
}
