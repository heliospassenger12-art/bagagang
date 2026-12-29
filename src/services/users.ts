/**
 * Utilisateurs et identité de l'appareil.
 *
 * - L'utilisateur « de l'appareil » est la vraie personne qui tient ce
 *   téléphone (créée à l'accueil).
 * - Les voyageurs « simulés » (Léa, Malik, Chloé…) remplacent les vrais
 *   invités tant que le backend n'existe pas : ils servent à tester les vues
 *   privées et partagées.
 *
 * Demain, avec le backend : `createDeviceUser` deviendra l'inscription,
 * `createSimulatedUser` une invitation envoyée à un ami.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { session } from '@/data/session';
import { flushStorage, renewStorageKeys } from '@/data/storage';
import { cleanAvatar } from '@/domain/avatar/options';
import { DEMO_AVATARS } from '@/domain/avatar/starters';
import { checkPaypalMe } from '@/domain/payments';
import { checkPhone } from '@/domain/phone';
import { checkEmail, cleanLastName } from '@/domain/profile';
import type { ID, User } from '@/domain/types';
import { AVATAR_COLORS, pickAvatarColor, simulatedTravelersFor, UNNAMED } from '@/domain/users';

import { forgetAccountOnReset } from './account';
import { cancelSimulatedReplies } from './chat';
import { clearOsmCache } from './discoverOsm';
import { clearRides } from './rides';
import { clearTransitLines } from './transitLines';
import { clearTripCatalog } from './tripCatalog';
import { ServiceError } from './errors';
import { deleteAllFiles } from './files';
import { cancelAllReminders } from './notifications';
import { clearPlacePhotoCache } from './placePhotos';

/** Longueur maximale d'un prénom : au-delà, les pastilles et avatars débordent. */
export const MAX_USER_NAME_LENGTH = 30;

/** Prénom nettoyé (espaces en trop retirés) ou refus s'il est vide. */
function cleanName(name: string): string {
  const cleaned = name.replace(/\s+/g, ' ').trim().slice(0, MAX_USER_NAME_LENGTH).trim();
  if (cleaned === '') throw new ServiceError('invalid', 'name is empty');
  return cleaned;
}

/** Première couleur d'avatar pas encore utilisée, pour distinguer les participants d'un coup d'œil. */
function nextAvatarColor(): string {
  const used = new Set(db.list('users').map((user) => user.color.toLowerCase()));
  const free = AVATAR_COLORS.find((color) => !used.has(color.toLowerCase()));
  return free ?? pickAvatarColor(used.size);
}

/**
 * Crée le propriétaire de ce téléphone et l'enregistre dans la session
 * (`deviceUserId` et `currentUserId`). Si l'accueil est rejoué alors qu'il
 * existe déjà, on le renomme au lieu de créer un doublon.
 */
export async function createDeviceUser(name: string): Promise<User> {
  const cleaned = cleanName(name);
  const existing = db.get('users', session.get().deviceUserId);
  if (existing) {
    const renamed = db.update('users', existing.id, { name: cleaned }) ?? existing;
    session.set({ deviceUserId: renamed.id, currentUserId: renamed.id });
    return renamed;
  }
  const user: User = { ...newEntity(), name: cleaned, color: AVATAR_COLORS[0], isSimulated: false };
  db.insert('users', user);
  session.set({ deviceUserId: user.id, currentUserId: user.id });
  return user;
}

/**
 * Termine l'accueil : crée le propriétaire du téléphone, prépare les trois
 * voyageurs simulés et marque l'accueil comme fait (l'app s'ouvrira ensuite
 * directement sur « Mes voyages »). `null` ou vide : prénom passé, redemandé au moment d'inviter (`isUnnamed`).
 */
export async function completeOnboarding(name: string | null): Promise<User> {
  const user = await createDeviceUser(name?.trim() ? name : UNNAMED);
  await ensureSimulatedTravelers();
  session.set({ onboardingDone: true });
  return user;
}

/** Crée un faux voyageur (participant simulé). */
export async function createSimulatedUser(name: string): Promise<User> {
  const user: User = { ...newEntity(), name: cleanName(name), color: nextAvatarColor(), isSimulated: true };
  return db.insert('users', user);
}

/**
 * Renomme un utilisateur. Renvoie `undefined` s'il n'existe plus.
 * `actorId` : on ne renomme que soi-même, ou un voyageur simulé (faux participant).
 */
export async function renameUser(id: ID, name: string, actorId: ID): Promise<User | undefined> {
  const user = db.get('users', id);
  if (!user) return undefined;
  if (actorId !== id && !user.isSimulated) throw new ServiceError('forbidden', 'cannot rename someone else');
  return db.update('users', id, { name: cleanName(name) });
}

/**
 * Droits sur les coordonnées d'une personne (numéro, PayPal, nom de famille, e-mail) : chacun règle
 * les siennes. Pour un voyageur simulé (un faux participant, sans téléphone à lui), une personne qui
 * partage un voyage avec lui peut les renseigner : c'est le carnet d'adresses du propriétaire du
 * téléphone. Tout autre cas est refusé (`forbidden`). Les valeurs ne sont jamais écrites dans un
 * journal ni dans un message d'erreur.
 */
function requireContactEditor(userId: ID, actorId: ID): User {
  const user = db.get('users', userId);
  if (!user) throw new ServiceError('not-found', `users/${userId}`);
  if (actorId !== userId) {
    const sharesTrip =
      !!db.get('users', actorId) &&
      db.list('trips', (trip) => trip.memberIds.includes(userId) && trip.memberIds.includes(actorId)).length > 0;
    if (!user.isSimulated || !sharesTrip) throw new ServiceError('forbidden', 'cannot edit the contact of someone else');
  }
  return user;
}

/**
 * Enregistre (ou efface, avec `null`) le numéro de téléphone d'un utilisateur, sous sa forme
 * normalisée : « + » facultatif puis 6 à 15 chiffres, sans espace (voir `src/domain/phone.ts`).
 *
 * Droits : chacun règle SON numéro. Pour un voyageur simulé (un faux participant, qui n'a pas de
 * téléphone à lui), une personne qui partage un voyage avec lui peut le renseigner : c'est le carnet
 * d'adresses du propriétaire du téléphone. Tout autre cas est refusé (`forbidden`).
 * Le numéro n'est jamais écrit dans un journal ni dans un message d'erreur.
 */
export async function setUserPhone(userId: ID, phone: string | null, actorId: ID): Promise<User> {
  requireContactEditor(userId, actorId);
  let next: string | null = null;
  if (phone !== null && phone.trim() !== '') {
    const check = checkPhone(phone);
    if (!check.ok) throw new ServiceError('invalid', `phone ${check.problem}`);
    next = check.phone;
  }
  const updated = db.update('users', userId, { phone: next });
  if (!updated) throw new ServiceError('not-found', `users/${userId}`);
  return updated;
}

/**
 * Enregistre (ou efface avec `null`) l'identifiant PayPal.Me d'une personne. Mêmes droits que le
 * numéro : chacun règle le sien ; pour un voyageur simulé, une personne qui partage un voyage avec lui.
 */
export async function setUserPaypalMe(userId: ID, input: string | null, actorId: ID): Promise<User> {
  requireContactEditor(userId, actorId);
  let next: string | null = null;
  if (input !== null && input.trim() !== '') {
    const check = checkPaypalMe(input);
    if (!check.ok) throw new ServiceError('invalid', 'paypalMe');
    next = check.handle;
  }
  const updated = db.update('users', userId, { paypalMe: next });
  if (!updated) throw new ServiceError('not-found', `users/${userId}`);
  return updated;
}

/** Enregistre (ou efface avec `null` ou une chaîne vide) le nom de famille. Mêmes droits que le numéro. */
export async function setUserLastName(userId: ID, lastName: string | null, actorId: ID): Promise<User> {
  requireContactEditor(userId, actorId);
  const updated = db.update('users', userId, { lastName: cleanLastName(lastName) });
  if (!updated) throw new ServiceError('not-found', `users/${userId}`);
  return updated;
}

/**
 * Enregistre (ou efface avec `null` ou une chaîne vide) l'adresse e-mail, en minuscules et sans
 * espace. Mêmes droits que le numéro. Une adresse mal écrite est refusée (`invalid`).
 */
export async function setUserEmail(userId: ID, input: string | null, actorId: ID): Promise<User> {
  requireContactEditor(userId, actorId);
  let next: string | null = null;
  if (input !== null && input.trim() !== '') {
    const check = checkEmail(input);
    if (!check.ok) throw new ServiceError('invalid', `email ${check.problem}`);
    next = check.email;
  }
  const updated = db.update('users', userId, { email: next });
  if (!updated) throw new ServiceError('not-found', `users/${userId}`);
  return updated;
}

/** Enregistre l'avatar (sa recette, voir `src/domain/avatar/`) ou le retire avec `null`. Mêmes droits que le numéro. */
export async function setUserAvatar(userId: ID, recipe: string | null, actorId: ID): Promise<User> {
  requireContactEditor(userId, actorId);
  const next = recipe === null ? null : cleanAvatar(recipe);
  if (recipe !== null && next === null) throw new ServiceError('invalid', 'avatar');
  const updated = db.update('users', userId, { avatar: next });
  if (!updated) throw new ServiceError('not-found', `users/${userId}`);
  return updated;
}

/**
 * Renvoie Léa, Malik et Chloé (dans cet ordre), en les créant la première
 * fois. On les réutilise ensuite pour que les mêmes personnes apparaissent
 * dans tous les voyages. Si le propriétaire du téléphone porte l'un de ces
 * prénoms, un prénom de rechange est pris à la place (`simulatedTravelersFor`).
 */
export async function ensureSimulatedTravelers(): Promise<User[]> {
  const simulated = db
    .list('users', (user) => user.isSimulated)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const realNames = db.list('users', (user) => !user.isSimulated).map((user) => user.name);
  return simulatedTravelersFor(realNames).map((traveler) => {
    const existing = simulated.find((user) => user.name === traveler.name);
    const avatar = DEMO_AVATARS[traveler.name] ?? null;
    // Créé avant l'arrivée des avatars : il reçoit le sien. Retiré à la main (`null`), il reste sans.
    if (existing) return existing.avatar === undefined && avatar ? (db.update('users', existing.id, { avatar }) ?? existing) : existing;
    const user: User = { ...newEntity(), name: traveler.name, color: traveler.color, isSimulated: true, avatar };
    return db.insert('users', user);
  });
}

/**
 * Réglages > Réinitialiser : efface TOUT (voyages, utilisateurs, préférences,
 * fichiers, rappels programmés). L'app revient ensuite à l'accueil.
 * Ne lève pas d'erreur : chaque étape est tentée même si une autre échoue.
 */
export async function resetApp(): Promise<void> {
  // Sans cela, un faux voyageur pourrait « répondre » dans un voyage qui n'existe plus.
  cancelSimulatedReplies();
  // Nouvelle clé de chiffrement : ce que l'ancienne protégeait devient illisible pour toujours, même
  // retrouvé sur le disque (utile si le téléphone change de mains). Tout ce qui suit s'écrit avec la nouvelle.
  try {
    await renewStorageKeys();
  } catch (error) {
    console.warn('[réinitialisation] clé non renouvelée', error);
  }
  // Le compte d'abord : sans cela, le téléphone « remis à zéro » resterait connecté et retéléchargerait
  // les voyages de l'ancien compte (grave si le téléphone change de mains).
  try {
    await forgetAccountOnReset();
  } catch (error) {
    console.warn('[réinitialisation] compte non oublié', error);
  }
  try {
    await cancelAllReminders();
  } catch (error) {
    console.warn('[réinitialisation] rappels non annulés', error);
  }
  db.reset();
  session.reset();
  // Recherches gardées en mémoire (lieux proches, photos) : elles disent où la personne est allée.
  clearOsmCache();
  clearTripCatalog();
  clearTransitLines();
  clearRides();
  clearPlacePhotoCache();
  await deleteAllFiles();
  // Écriture immédiate : si l'app est fermée juste après, les données ne doivent pas réapparaître.
  await flushStorage();
}
