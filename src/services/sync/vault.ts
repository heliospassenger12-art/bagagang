/**
 * Les clés de cet appareil et le trousseau en ligne.
 *
 * - Chaque voyage chiffré a une clé, tirée au sort par le téléphone qui le met en ligne ; elle voyage dans
 *   la fin du lien d'invitation (`#k=…`), que les navigateurs n'envoient jamais au serveur.
 * - Le trousseau réunit les clés d'une personne. Il est rangé en ligne, fermé par son CODE DE SECOURS que
 *   le serveur ne connaît pas : un nouveau téléphone le rouvre avec ce code.
 * - Sur l'appareil, tout est dans `syncState`, lui-même chiffré par le coffre (`src/data/storage.ts`).
 */
import * as Crypto from 'expo-crypto';

import { db } from '@/data/db';
import { flushStorage } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { keyFromText, keyToText, newKey, newRecoveryCode, openKeyring, sealKeyring, type Keyring } from '@/domain/sealing';
import type { ID } from '@/domain/types';

import type { Remote } from './remote';
import type { Vault } from './sealedRemote';

/** Hasard de l'appareil. Jamais de repli sur un générateur ordinaire : sans lui, on ne chiffre pas, on échoue. */
export const secureRandom = (count: number): Uint8Array => Crypto.getRandomBytes(count);

/** Participants des voyages chiffrés, notés dès qu'on les lit (avant même d'enregistrer le voyage). */
const companions = new Map<ID, Set<ID>>();

export function noteCompanions(tripId: ID, memberIds: readonly ID[]): void {
  if (!isTripSealed(tripId)) return;
  companions.set(tripId, new Set([...(companions.get(tripId) ?? []), ...memberIds]));
}

const plus = (ids: ID[], ...added: ID[]): ID[] => [...new Set([...ids, ...added])];

export const vault: Vault = {
  me: () => syncState.get().accountUserId,
  active: () => syncState.get().sealing,
  tripKey: (tripId) => keyFromText(syncState.get().tripKeys[tripId]),
  readingKeys(tripId) {
    const { tripKeys, tripOldKeys } = syncState.get();
    const texts = tripKeys[tripId] ? [tripKeys[tripId], ...(tripOldKeys[tripId] ?? []).map((old) => old.key)] : [];
    return texts.map(keyFromText).filter((key) => key !== null);
  },
  isSealedTrip: (tripId) => isTripSealed(tripId),
  // Clé dépassée (`strandedTripIds`) : la personne partie la connaît, rien ne part plus avec elle.
  isOpenedTrip: (tripId) => syncState.get().openedTripIds.includes(tripId) && !syncState.get().strandedTripIds.includes(tripId),
  locked: () => syncState.get().keyringLocked,
  selfKey: () => keyFromText(syncState.get().selfKey),
  selfReady: () => !syncState.get().selfPending && !syncState.get().keyringLocked,
  acceptsClearProfile: () => syncState.get().selfFirst && syncState.get().selfPending,
  onLocked(table, tripId) {
    const { lockedTripIds, sealedTripIds, clearTripIds } = syncState.get();
    // Une ligne isolée ne suffit pas à faire passer pour chiffré un voyage connu en clair.
    if (table !== 'trips' && clearTripIds.includes(tripId)) return;
    if (lockedTripIds.includes(tripId) && sealedTripIds.includes(tripId)) return;
    syncState.set({
      lockedTripIds: plus(lockedTripIds, tripId),
      sealedTripIds: plus(sealedTripIds, tripId),
      clearTripIds: clearTripIds.filter((id) => id !== tripId),
    });
  },
  isSealedCompanion(userId) {
    const { knownMembers, tripKeys, sealedTripIds } = syncState.get();
    return plus(sealedTripIds, ...Object.keys(tripKeys)).some(
      (id) => knownMembers[id]?.includes(userId) || companions.get(id)?.has(userId),
    );
  },
  clearContacts() {
    const { clearTripIds, onlineTripIds, pulledOnce } = syncState.get();
    if (clearTripIds.some((id) => onlineTripIds.includes(id) && !isTripSealed(id))) return 'send';
    // Un voyage en clair découvert par le serveur ne suffit pas à envoyer ses coordonnées : on n'y touche pas.
    return pulledOnce && onlineTripIds.every(isTripSealed) ? 'erase' : 'keep';
  },
  random: secureRandom,
};

export function isTripSealed(tripId: ID): boolean {
  const { tripKeys, sealedTripIds } = syncState.get();
  return !!tripKeys[tripId] || sealedTripIds.includes(tripId);
}

/** La clé d'un voyage qu'on met en ligne (tirée au sort, enregistrée avant le premier envoi). */
export async function createTripKey(tripId: ID): Promise<void> {
  await keepTripKey(tripId, keyToText(newKey(secureRandom)));
  syncState.set({ openedTripIds: plus(syncState.get().openedTripIds, tripId) });
}

/** Garde la clé d'un voyage. Une clé déjà là n'est jamais remplacée (un faux lien ne peut pas la changer). */
export async function keepTripKey(tripId: ID, key: string): Promise<void> {
  const { tripKeys, sealedTripIds } = syncState.get();
  if (tripKeys[tripId]) return;
  syncState.set({ tripKeys: { ...tripKeys, [tripId]: key }, sealedTripIds: plus(sealedTripIds, tripId) });
  // Écrite tout de suite : une clé perdue rendrait le voyage illisible.
  await flushStorage();
}

/** Voyage en clair rejoint avec un code : ses participants liront mes coordonnées comme avant. */
export function noteClearTrip(tripId: ID): void {
  if (!isTripSealed(tripId)) syncState.set({ clearTripIds: plus(syncState.get().clearTripIds, tripId) });
}

/**
 * La base en ligne sait chiffrer depuis le 25 décembre 2026 : un serveur qui dit le contraire n'obtient plus
 * rien (sinon, il lui suffirait de mentir pour recevoir un nouveau voyage en clair).
 */
let sealingRequired = true;

/** Tests : une base d'avant la mise à jour. */
export function setSealingRequiredForTests(required: boolean): void {
  sealingRequired = required;
}

let lastProbe = 0;
const PROBE_MS = 60 * 60_000;

/**
 * La base sait-elle garder des voyages chiffrés ? Une fois vu, c'est retenu : un serveur trafiqué ne peut
 * plus faire croire le contraire pour recevoir du contenu en clair. Lève une erreur sans réseau.
 */
export async function checkSealing(remote: Remote, force = false): Promise<boolean> {
  if (syncState.get().sealing) return true;
  if (!force && !sealingRequired && Date.now() - lastProbe < PROBE_MS) return false;
  const version = await remote.sealingVersion();
  if (version >= 1) {
    // Une ancienne version a pu ranger des lignes chiffrées sans les comprendre : on demande d'abord lesquels de
    // ses voyages le sont (`onLocked`), puis tout est relu depuis le début.
    const before = syncState.get();
    if (before.onlineTripIds.length > 0) await remote.selectWhere('trips', 'id', before.onlineTripIds);
    const state = syncState.get();
    syncState.set({
      sealing: true,
      cursors: {},
      clearTripIds: plus(state.clearTripIds, ...state.onlineTripIds.filter((id) => !isTripSealed(id))),
    });
    return true;
  }
  if (sealingRequired) throw new Error('chiffrement indisponible');
  // Seule une réponse « non » est retenue un moment.
  lastProbe = Date.now();
  return false;
}

let lastRead = 0;
const KEYRING_MS = 5 * 60_000;
const MAX_TRIES = 4;

/** Les clés d'ici, à ranger dans le trousseau. */
function mine(self: string): Keyring {
  const { tripKeys, tripEpochs } = syncState.get();
  return { self, trips: { ...tripKeys }, epochs: { ...tripEpochs } };
}

function merge(online: Keyring): Keyring {
  // Une clé déjà sur ce téléphone garde la main, sauf si celle du trousseau est plus récente (clé changée depuis).
  const merged = mine(online.self);
  for (const [id, key] of Object.entries(online.trips)) {
    const epoch = online.epochs?.[id] ?? 0;
    if (merged.trips[id] && (merged.epochs?.[id] ?? 0) >= epoch) continue;
    merged.trips[id] = key;
    merged.epochs = { ...merged.epochs, [id]: epoch };
  }
  return merged;
}

/** Trousseau en ligne illisible ici (code changé ailleurs, nouveau téléphone) : il faut le code de secours. */
function lockKeyring(me: ID): void {
  const user = db.get('users', me);
  // Nouveau téléphone (pas encore de clé), ou fiche changée ici et pas encore partie : rien à comparer, ce qui
  // est écrit sur ce téléphone passe devant.
  const waiting = syncState.get().outbox.some((entry) => entry.table === 'users' && entry.id === me);
  const known = user && syncState.get().selfKey && !waiting;
  syncState.set({
    keyringLocked: true,
    contactsWhenLocked: known
      ? { lastName: user.lastName ?? null, phone: user.phone ?? null, email: user.email ?? null, paypalMe: user.paypalMe ?? null, avatar: user.avatar ?? null }
      : null,
  });
}

/** Range un trousseau relu ou enregistré. `saved` : voyages dont la clé est bien en ligne. */
function adopt(keyring: Keyring, saved: readonly ID[]): void {
  const state = syncState.get();
  // Pendant l'aller-retour, une clé a pu naître ici (voyage mis en ligne, invitation) : elle reste.
  const { trips: tripKeys, epochs: tripEpochs = {} } = merge(keyring);
  syncState.set({
    // Clé personnelle nouvelle ici : relire sa fiche avant d'envoyer la sienne (`adoptMyself`).
    // Trousseau rouvert : même chose, des changements faits pendant ce temps n'ont pas pu partir.
    ...(state.selfKey === keyring.self && !state.keyringLocked ? {} : { selfKey: keyring.self, selfPending: true }),
    tripKeys,
    tripEpochs,
    sealedTripIds: plus(state.sealedTripIds, ...Object.keys(tripKeys)),
    keyringLocked: false,
    // Une clé changée pendant l'aller-retour n'est pas encore en ligne.
    savedKeyTrips: saved.filter((id) => tripKeys[id] === keyring.trips[id]),
  });
}

/** Le compte a changé (déconnexion, réinitialisation) pendant un échange : on n'écrit plus rien. */
function ensureStill(me: ID): void {
  if (syncState.get().accountUserId !== me) throw new Error('compte changé pendant la synchronisation');
}

/** Essaie le code connu, puis celui dont l'envoi a pu être interrompu. */
function openWithKnownCodes(sealed: string, me: ID): { keyring: Keyring; code: string } | null {
  const { recoveryCode, pendingRecoveryCode } = syncState.get();
  for (const code of [recoveryCode, pendingRecoveryCode]) {
    const keyring = code ? openKeyring(sealed, code, me) : null;
    if (keyring && code) return { keyring, code };
  }
  return null;
}

/** Met d'accord le trousseau de ce téléphone et celui en ligne. */
export async function syncKeyring(remote: Remote, me: ID): Promise<void> {
  const before = syncState.get();
  const unsaved =
    !before.selfKey || !!before.pendingRecoveryCode || Object.keys(before.tripKeys).some((id) => !before.savedKeyTrips.includes(id));
  const due = Date.now() - lastRead > KEYRING_MS || before.lockedTripIds.length > 0;
  // Trousseau fermé : rien à faire tant que la personne n'a pas donné son code.
  if (before.keyringLocked ? !due : !unsaved && !due) return;
  for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
    const online = await remote.loadKeyring();
    ensureStill(me);
    lastRead = Date.now();
    const state = syncState.get();
    if (!online) {
      // Premier appareil de la personne : ses clés et son code de secours naissent ici.
      const code = state.recoveryCode ?? newRecoveryCode(secureRandom);
      const fresh = !state.selfKey;
      const keyring = mine(state.selfKey ?? keyToText(newKey(secureRandom)));
      // Le code est enregistré ici AVANT de partir : si l'app se ferme au milieu, il n'est pas perdu.
      syncState.set({ recoveryCode: code, selfKey: keyring.self, ...(fresh ? { selfPending: true, selfFirst: true } : {}) });
      await flushStorage();
      const stored = await remote.storeKeyring(sealKeyring(keyring, code, me, secureRandom), 0);
      ensureStill(me);
      if (stored) {
        adopt(keyring, Object.keys(keyring.trips));
        return;
      }
      // Un autre appareil vient d'en créer un : le sien fait foi.
      if (fresh) syncState.set({ recoveryCode: state.recoveryCode, selfKey: null, selfFirst: false });
      continue;
    }
    const opened = openWithKnownCodes(online.sealed, me);
    if (!opened) {
      if (!state.keyringLocked) lockKeyring(me);
      return;
    }
    // L'envoi interrompu d'un nouveau code était bien arrivé : c'est lui le bon, et il reste à noter.
    if (opened.code !== state.recoveryCode) syncState.set({ recoveryCode: opened.code, recoveryNoted: false });
    if (state.pendingRecoveryCode) syncState.set({ pendingRecoveryCode: null });
    const keyring = merge(opened.keyring);
    const missing = Object.keys(keyring.trips).some(
        (id) => keyring.trips[id] !== opened.keyring.trips[id] || (keyring.epochs?.[id] ?? 0) !== (opened.keyring.epochs?.[id] ?? 0),
      );
    if (missing) {
      const stored = await remote.storeKeyring(sealKeyring(keyring, opened.code, me, secureRandom), online.version);
      ensureStill(me);
      if (!stored) continue;
    }
    adopt(keyring, Object.keys(keyring.trips));
    await flushStorage();
    return;
  }
}

/** Ouvre le trousseau en ligne avec un code de secours. `false` : ce n'est pas le bon code. */
export async function unlockKeyring(remote: Remote, me: ID, code: string): Promise<boolean> {
  const online = await remote.loadKeyring();
  ensureStill(me);
  const opened = online ? openKeyring(online.sealed, code, me) : null;
  if (!opened) return false;
  syncState.set({ recoveryCode: code, recoveryNoted: true, pendingRecoveryCode: null, selfFirst: false });
  // Les clés connues d'ici seulement partiront au prochain passage (`savedKeyTrips`).
  const saved = Object.keys(opened.trips).filter((id) => merge(opened).trips[id] === opened.trips[id]);
  adopt(merge(opened), saved);
  await flushStorage();
  return true;
}

/**
 * Nouveau code de secours : l'ancien ne marche plus. Si le trousseau en ligne est encore lisible ici, ses
 * clés sont reprises. Illisible alors qu'on ne le savait pas (code changé sur un autre téléphone) : rien n'est
 * remplacé, `false` ; la personne donne ce code, ou confirme qu'elle ne l'a plus.
 */
export async function renewRecoveryCode(remote: Remote, me: ID): Promise<boolean> {
  for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
    const online = await remote.loadKeyring();
    ensureStill(me);
    const state = syncState.get();
    const opened = online ? openWithKnownCodes(online.sealed, me) : null;
    if (online && !opened && !state.keyringLocked) {
      lockKeyring(me);
      return false;
    }
    const keyring = opened ? merge(opened.keyring) : mine(state.selfKey ?? keyToText(newKey(secureRandom)));
    if (opened && opened.code !== state.recoveryCode) syncState.set({ recoveryCode: opened.code });
    const code = newRecoveryCode(secureRandom);
    // Gardé ici avant de partir : si la réponse se perd, les deux codes seront essayés.
    syncState.set({ pendingRecoveryCode: code });
    await flushStorage();
    const stored = await remote.storeKeyring(sealKeyring(keyring, code, me, secureRandom), online?.version ?? 0);
    ensureStill(me);
    if (!stored) continue;
    syncState.set({ recoveryCode: code, recoveryNoted: false, pendingRecoveryCode: null });
    adopt(keyring, Object.keys(keyring.trips));
    await flushStorage();
    return true;
  }
  throw new Error('trousseau modifié ailleurs');
}

/** Tests : oublie les heures de dernière lecture. */
export function resetVaultForTests(): void {
  lastProbe = 0;
  lastRead = 0;
  companions.clear();
}
