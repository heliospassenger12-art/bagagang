/**
 * Compte BagaGang : connexion par e-mail avec un code à usage unique (pas de mot de passe).
 *
 * 1. `sendLoginCode(email)` : Supabase envoie un e-mail avec un code.
 * 2. `verifyLoginCode(email, code)` : le code est vérifié ; le téléphone est relié au compte.
 *
 * Relier le téléphone : l'identifiant local de la personne (créé à l'accueil) devient celui de son
 * compte, partout dans les données du téléphone. Ses voyages restent sur le téléphone ; seuls ceux
 * qu'elle partage en ligne partent au serveur.
 */
import { Platform } from 'react-native';

import { db } from '@/data/db';
import { session } from '@/data/session';
import { flushStorage } from '@/data/storage';
import { NO_KEYS, syncState } from '@/data/syncState';
import { checkEmail } from '@/domain/profile';
import { replaceIdEverywhere } from '@/domain/sync';
import type { AccountDevice } from '@/domain/devices';
import type { ID } from '@/domain/types';

import { pickTables, shelveAccount, unshelveAccount } from './accountShelf';
import { ServiceError } from './errors';
import { hideMyPosition, stopElsewhere } from './livePositions';
import { isBackendConfigured, supabaseClient } from './sync/client';
import { currentRemote, noteChange, quietSync, sendBeforeLeaving, startSync, stopSync, whenSyncEnds } from './sync/engine';
import { clearPendingLink, linkRedirectUrl, pendingLink } from './sync/linkSignIn';
import { RemoteFailure } from './sync/remote';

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
export function authError(error: { status?: number; message?: string }): ServiceError {
  if (!error.status) return new ServiceError('network', error.message);
  // Trop d'e-mails ou d'essais d'affilée : le serveur fait patienter.
  if (error.status === 429) return new ServiceError('forbidden', 'too-many');
  // Panne de notre côté (e-mail refusé par la boîte d'envoi…) : l'adresse tapée n'y est pour rien.
  if (error.status >= 500) return new ServiceError('network', 'server-down');
  return new ServiceError('invalid', error.message);
}

/** Envoie le code de connexion par e-mail (crée le compte s'il n'existe pas). */
export async function sendLoginCode(email: string): Promise<void> {
  const client = requireClient();
  const emailRedirectTo = linkRedirectUrl();
  const cleaned = cleanEmail(email);
  const { error } = await client.auth.signInWithOtp({
    email: cleaned,
    options: { shouldCreateUser: true, ...(emailRedirectTo ? { emailRedirectTo } : {}) },
  });
  if (error) throw authError(error);
  // On retient l'adresse demandée ICI : un lien de connexion pour une autre adresse sera suspect.
  syncState.set({ pendingLogin: { email: cleaned, at: new Date().toISOString() } });
  // Écrit tout de suite : la personne quitte l'appli pour lire son e-mail, et l'iPhone peut la fermer.
  await flushStorage().catch(() => undefined);
}

/** Un lien de connexion demandé depuis cet appareil est accepté sans question pendant un jour. */
const LINK_REQUEST_TTL_MS = 24 * 60 * 60_000;

/** Vrai si cet appareil a lui-même demandé à se connecter avec cette adresse, récemment. */
function requestedHere(email: string): boolean {
  const pending = syncState.get().pendingLogin;
  if (!pending || pending.email !== email) return false;
  const age = Date.now() - Date.parse(pending.at);
  return age >= 0 && age < LINK_REQUEST_TTL_MS;
}

export type LinkSignInResult = 'none' | 'waiting' | 'linked' | 'expired' | 'failed' | 'refused' | 'other';

/**
 * Version web : la personne a touché le lien de l'e-mail. Relie ce téléphone au compte.
 * - `none` : pas de lien à traiter ; `waiting` : l'accueil n'est pas encore fait (on réessaiera) ;
 * - `linked` : connecté ; `expired` : lien trop vieux ou déjà utilisé ; `failed` : autre souci ;
 * - `other` : cet appareil est déjà relié à un autre compte ; `refused` : la personne a dit non.
 *
 * Sécurité : un lien peut être fabriqué par quelqu'un d'autre pour nous connecter à SON compte (nos
 * voyages partiraient alors chez lui). On demande donc d'abord au serveur à qui est la session, et
 * on ne l'adopte sans question que si cet appareil a demandé un e-mail pour cette adresse. Sinon,
 * `confirmUnexpected` montre l'adresse et demande l'accord (par défaut : refus).
 */
export async function completeLinkSignIn(
  confirmUnexpected: (email: string) => boolean | Promise<boolean> = () => false,
): Promise<LinkSignInResult> {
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
    // 1. À qui est cette session ? Le serveur répond, sans que rien ne soit enregistré ici.
    const who = await client.auth.getUser(link.accessToken);
    const candidate = who.data.user;
    if (who.error || !candidate) return who.error?.status ? 'expired' : 'failed';
    const email = (candidate.email ?? '').toLowerCase();
    const state = syncState.get();
    // 2. Appareil déjà relié à un autre compte : on ne touche à rien.
    if (state.linkedUserId && state.linkedUserId !== candidate.id) return 'other';
    // 3. Lien que cet appareil n'a pas demandé : accord explicite, adresse affichée.
    if (state.linkedUserId !== candidate.id && !requestedHere(email) && !(await confirmUnexpected(email))) return 'refused';

    const { data, error } = await client.auth.setSession({
      access_token: link.accessToken,
      refresh_token: link.refreshToken,
    });
    const user = data.user ?? data.session?.user;
    if (error || !user) return error?.status ? 'expired' : 'failed';
    if (user.id !== candidate.id) {
      await dropLocalSession();
      return 'failed';
    }
    syncState.set({ pendingLogin: null });
    if (syncState.get().accountUserId === user.id) return 'linked';
    await linkAccount(user.id, email);
    return 'linked';
  } catch (failure) {
    console.warn('[account] connexion par lien impossible', failure);
    return 'failed';
  }
}

/** Appareils connectés à mon compte ; `null` si la base ne sait pas encore le dire. */
export async function myDevices(): Promise<(AccountDevice & { current: boolean })[] | null> {
  try {
    return (await currentRemote()?.myDevices()) ?? null;
  } catch {
    return null;
  }
}

/** « C'est moi » : ces appareils ne seront plus signalés. */
export function trustNewDevices(): void {
  syncState.set({ newDevices: [] });
}

/** Déconnecte tous mes AUTRES appareils. Leur accès finit au plus une heure après (durée d'un jeton). */
export async function signOutOthers(): Promise<void> {
  const { error } = await requireClient().auth.signOut({ scope: 'others' });
  if (error) throw new ServiceError('network', error.message);
  trustNewDevices();
  await stopElsewhere();
}

/** Efface la session gardée sur cet appareil (sans dépendre du réseau). */
async function dropLocalSession(): Promise<void> {
  try {
    await supabaseClient()?.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.warn('[account] fin de session impossible', error);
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
  try {
    await linkAccount(userId, cleaned);
  } catch (failure) {
    // Refusé (appareil déjà relié à un autre compte) : la session de ce compte ne doit pas rester.
    await dropLocalSession();
    throw failure;
  }
  syncState.set({ pendingLogin: null });
  return userId;
}

/**
 * Relie ce téléphone au compte `userId` (partie locale, testée sans réseau).
 * - Refuse un AUTRE compte que celui déjà relié une fois (ses voyages en ligne sont sur le téléphone).
 * - Ce compte s'était déconnecté ici : ses données, mises à l'abri, reviennent (`accountShelf.ts`).
 * - L'identifiant local de la personne devient `userId` dans toutes les données.
 * - La fiche de la personne (et sa fiche privée) part au serveur, puis la synchro démarre.
 */
export async function linkAccount(userId: ID, email: string): Promise<void> {
  const state = syncState.get();
  if (state.linkedUserId && state.linkedUserId !== userId) throw new ServiceError('forbidden', 'other account');
  const deviceUserId = session.get().deviceUserId;
  if (!deviceUserId || !db.get('users', deviceUserId)) throw new ServiceError('not-found', 'device user');

  stopSync();
  let back: boolean;
  try {
    back = await unshelveAccount(userId, email);
  } catch (error) {
    // Rangé mais illisible pour l'instant (coffre muet), ou plus de place : on ne relie rien, il faudra réessayer.
    startSync();
    if (error instanceof ServiceError) throw error;
    throw new ServiceError('network', error instanceof Error ? error.message : 'shelf');
  }
  if (back) {
    // Tout est revenu.
  } else if (deviceUserId !== userId) {
    db.replaceAll(replaceIdEverywhere(pickTables(), deviceUserId, userId));
    // Ce qui est rangé à son nom sur l'appareil (« Mes papiers », logements gardés, goûts, le fil) suit la personne.
    session.set({ ...replaceIdEverywhere(session.get(), deviceUserId, userId), deviceUserId: userId, currentUserId: userId });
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

/**
 * Se déconnecter = redevenir un visiteur : les données de la personne sont mises à l'abri (`accountShelf.ts`) et l'app
 * repart de zéro. Le serveur ferme la session sur TOUS les appareils ; s'il ne répond pas (pas de réseau), la session de
 * CET appareil est quand même effacée (sinon elle resterait utilisable par qui trouverait le téléphone).
 * `false` : déconnecté, mais les voyages se voient encore (pas la place de les mettre à l'abri).
 */
export async function signOut(): Promise<boolean> {
  await hideMyPosition();
  await sendBeforeLeaving();
  const client = supabaseClient();
  if (client) {
    let closed = false;
    try {
      const { error } = await client.auth.signOut();
      closed = !error;
    } catch (error) {
      console.warn('[account] déconnexion du serveur impossible', error);
    }
    if (!closed) await dropLocalSession();
  }
  syncState.set({ accountUserId: null, accountEmail: null, pendingLogin: null, positionShares: {}, status: 'off' });
  return hideAccountData();
}

/** Déjà déconnecté, voyages encore affichés (session expirée, ancienne version) : les met à l'abri. */
export async function hideAccountData(): Promise<boolean> {
  if (!(await quietSync())) {
    // Un gros envoi n'en finit pas : on cachera dès qu'il s'arrête, si la personne ne s'est pas reconnectée d'ici là.
    void whenSyncEnds().then(async () => {
      if (syncState.get().accountUserId) return;
      stopSync();
      await shelveAccount();
      startSync();
    });
    return true;
  }
  const hidden = await shelveAccount();
  startSync();
  return hidden;
}

/**
 * Supprime le compte en ligne (exigé par Apple) : fonction `delete_my_account` de `supabase/schema.sql`.
 * Les voyages restent sur CE téléphone, comme après une déconnexion, mais ne sont plus reliés à rien :
 * un autre compte pourra être créé ensuite.
 */
export async function deleteAccount(): Promise<void> {
  const client = requireClient();
  if (!syncState.get().accountUserId) throw new ServiceError('forbidden', 'not signed in');
  // D'abord mes fichiers (billets, photos…) : une fois le compte supprimé, plus personne ne
  // pourrait les effacer du stockage en ligne.
  await eraseMyFiles();
  const { error } = await client.rpc('delete_my_account');
  if (error) {
    // Sans réponse du serveur : pas de réseau, rien n'a été supprimé.
    if (!('code' in error) || !error.code) throw new ServiceError('network', error.message);
    throw new ServiceError('invalid', error.message);
  }
  forgetAccountLocally();
  await dropLocalSession();
}

/**
 * Efface du stockage en ligne tous les fichiers que j'ai déposés. Sans réseau : erreur `network`
 * (rien n'est supprimé, on réessaiera). Un refus du serveur n'empêche pas de supprimer le compte.
 */
async function eraseMyFiles(): Promise<void> {
  const remote = currentRemote();
  if (!remote) return;
  try {
    // Par lots (le serveur en liste 5 000 au plus à la fois) ; on s'arrête si plus rien ne part.
    for (let round = 0; round < 20; round += 1) {
      const files = await remote.myFiles();
      if (files.length === 0) return;
      await remote.removeFiles(files);
      const left = await remote.myFiles();
      if (left.length >= files.length) return;
    }
  } catch (error) {
    if (error instanceof RemoteFailure && !error.code && !error.status) throw new ServiceError('network', error.message);
    console.warn('[account] fichiers en ligne non effacés', error);
  }
}

/**
 * Réglages > Réinitialiser : ce téléphone oublie le compte. La session est effacée d'ici (et fermée
 * sur le serveur si le réseau répond), la file d'envoi et les repères de synchro aussi. Le compte en
 * ligne, lui, n'est pas supprimé.
 */
export async function forgetAccountOnReset(): Promise<void> {
  await hideMyPosition();
  stopSync();
  await dropLocalSession();
  syncState.reset();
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
    refusedFiles: [],
    outbox: [],
    cursors: {},
    deletionsCursor: null,
    appliedDeletions: [],
    lastFileSweepAt: null,
    pendingLogin: null,
    ...NO_KEYS,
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
  const expected = syncState.get().accountUserId;
  if (!client) return;
  if (!expected) {
    // Aucun compte relié mais une session traîne (le Trousseau de l'iPhone survit à la
    // désinstallation de l'app) : elle ne doit pas rester. Pas sur le web, où le lien de l'e-mail
    // pose sa session juste avant de relier le compte.
    if (Platform.OS !== 'web') await dropLocalSession();
    return;
  }
  try {
    const { data, error } = await client.auth.getSession();
    // Le serveur n'a pas répondu (hors ligne) : on ne sait pas, on garde le compte.
    if (!data.session && error && (!error.status || error.name === 'AuthRetryableFetchError')) return;
    if (data.session?.user.id === expected) return;
    // Session d'un AUTRE compte que celui relié à ce téléphone : elle ne doit jamais servir.
    if (data.session) await dropLocalSession();
    syncState.set({ accountUserId: null, accountEmail: null, positionShares: {}, status: 'off' });
  } catch (error) {
    console.warn('[account] session illisible', error);
  }
}
