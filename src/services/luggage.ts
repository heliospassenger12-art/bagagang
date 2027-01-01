/**
 * « Emporter mes voyages » dans Safari, puis « Reprendre mes voyages » dans l'icône de l'écran d'accueil : sur iPhone, les deux n'ont pas la
 * même mémoire. Les voyages passent par le presse-papiers, chiffrés ; rien ne va sur un serveur.
 *
 * - Le texte copié ne dit rien sans son code de 8 caractères, tiré au sort à chaque fois. L'iPhone recopie ce code dans l'icône quand on la
 *   pose (`leaveForIcon`) ; s'il n'y arrive pas, la personne le tape.
 * - Le code est court : le calcul qui en fait une clé est lent exprès (une seconde ou deux sur un téléphone).
 * - Ce qui part, ce qui ne part jamais, et la vérification de ce qui revient : `domain/luggage.ts`.
 */
import * as Clipboard from 'expo-clipboard';

import { db } from '@/data/db';
import { newId } from '@/data/ids';
import { session, type SessionState } from '@/data/session';
import { isStored } from '@/data/storage';
import { syncState } from '@/data/syncState';
import { base64ToBytes, utf8Encode } from '@/domain/bytes';
import { joinLuggage, packLuggage, readLuggage, withoutTrips } from '@/domain/luggage';
import { drawBytes, KEY_BYTES, keyToText, openJson, sealJson } from '@/domain/sealing';
import { makeInviteCode, parseInviteCode } from '@/domain/sync';
import type { Trip } from '@/domain/types';

import { pickTables } from './accountShelf';
import { DEMO_TRIP_NAME } from './demo';
import { simulatedMembersOf } from './onlineTrips';
import { syncNow } from './sync/engine';
import { secureRandom } from './sync/vault';
import { leaveForIcon, leftForIcon } from './webApp';

const CONTEXT = 'bagagang/valise/v1';
const LUGGAGE = /bagagang-valise\.v1\.([\w-]{22})\.(bg2:[A-Za-z0-9+/=]+)/;
const SALT_BYTES = 16;
const ROUNDS = 2_000_000;
/** Plus que ce qu'un navigateur garde : ce n'est pas une valise. */
const MOST_TEXT = 8_000_000;

export interface PackedLuggage {
  text: string;
  code: string;
}

/** Vrai pour un voyage qui n'existe que sur cet appareil. L'exemple ne compte pas : il se refait d'un geste. */
export function isOnlyHere(trip: Trip): boolean {
  return !syncState.isTripOnline(trip.id) && !(trip.name === DEMO_TRIP_NAME && simulatedMembersOf(trip.id).length > 0);
}

/** Mes voyages qui n'existent que sur cet appareil. */
export function tripsOnlyHere(): Trip[] {
  const me = session.get().deviceUserId;
  return me ? db.list('trips', (trip) => trip.memberIds.includes(me) && isOnlyHere(trip)) : [];
}

/** Vrai s'il y a quelque chose à emporter dans l'icône. */
export function hasLuggage(): boolean {
  return tripsOnlyHere().length > 0 || syncState.get().recoveryCode !== null;
}

async function keyOf(code: string, salt: Uint8Array): Promise<Uint8Array> {
  const secret = await crypto.subtle.importKey('raw', utf8Encode(code) as BufferSource, 'PBKDF2', false, ['deriveBits']);
  const slow = { name: 'PBKDF2', hash: 'SHA-512', salt: salt as BufferSource, iterations: ROUNDS };
  return new Uint8Array(await crypto.subtle.deriveBits(slow, secret, KEY_BYTES * 8));
}

/** Prépare la valise. `note` : la phrase qui la précède, pour qui collerait le texte ailleurs. `null` : rien à emporter. */
export async function prepareLuggage(note: string): Promise<PackedLuggage | null> {
  const me = session.get().deviceUserId;
  if (!me || !db.get('users', me) || !hasLuggage()) return null;
  const luggage = packLuggage(pickTables(), { ...session.get() }, me, tripsOnlyHere(), syncState.get().recoveryCode);
  const code = makeInviteCode(drawBytes(secureRandom, 8));
  const salt = drawBytes(secureRandom, SALT_BYTES);
  return { text: `${note}\nbagagang-valise.v1.${keyToText(salt)}.${sealJson(luggage, await keyOf(code, salt), CONTEXT, secureRandom)}`, code };
}

/** À appeler DANS le toucher, avec une valise déjà prête : après une attente, Safari refuse de copier. */
export async function copyLuggage({ text, code }: PackedLuggage): Promise<boolean> {
  // Un code d'ouverture protège BagaGang ici : la valise ne s'ouvre alors qu'avec le sien, tapé à la main.
  leaveForIcon(session.get().webLock ? null : code);
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}

/** Ce qui est copié ; `null` si le navigateur refuse de le dire (l'écran montre alors où coller). */
export async function readCopied(): Promise<string | null> {
  try {
    return await Clipboard.getStringAsync();
  } catch {
    return null;
  }
}

/**
 * `kept` : voyages de la valise déjà en ligne ici, laissés comme ils sont. `account` : la personne avait un compte ; ses voyages en ligne
 * reviennent en se connectant, sans code de secours à taper.
 */
export type Resumed = { status: 'done'; trips: number; kept: number; account: boolean } | { status: 'nothing' | 'needs-code' | 'wrong-code' | 'no-room' };

async function isSaved(): Promise<boolean> {
  const stored = (key: string, state: unknown) => isStored(key, JSON.stringify({ state, version: 1 }));
  return (await stored('escale.db.v1', pickTables())) && (await stored('escale.session.v1', session.get()));
}

/** Ce texte contient une valise (ouverte ou non avec le bon code). */
export const isLuggage = (text: string): boolean => text.length <= MOST_TEXT && LUGGAGE.test(text);

/** Défait la valise trouvée dans `text`, avec le code tapé ou, sans lui, celui que l'iPhone a recopié. */
export async function unpackLuggage(text: string, typed?: string): Promise<Resumed> {
  const [, saltText, sealed] = (text.length <= MOST_TEXT && LUGGAGE.exec(text)) || [];
  const salt = saltText ? base64ToBytes(saltText.replace(/-/g, '+').replace(/_/g, '/')) : null;
  if (!salt) return { status: 'nothing' };
  const code = typed === undefined ? leftForIcon() : parseInviteCode(typed);
  const content = code && openJson(sealed, await keyOf(code, salt), CONTEXT);
  if (!content) return { status: typed === undefined ? 'needs-code' : 'wrong-code' };
  const whole = readLuggage(content);
  if (!whole) return { status: 'nothing' };

  const before = { tables: pickTables(), session: session.get(), sync: syncState.get() };
  const luggage = withoutTrips(whole, new Set(before.sync.onlineTripIds));
  const { deviceUserId } = before.session;
  const signedIn = before.sync.accountUserId !== null;
  const me = deviceUserId && before.tables.users[deviceUserId] ? deviceUserId : null;
  const next = joinLuggage({ tables: before.tables, session: { ...before.session }, me, signedIn }, luggage, newId());
  db.replaceAll(next.tables);
  session.set(next.session as Partial<SessionState>);
  if (!(await isSaved())) {
    // Plus de place : rien ne change ici, et tout est encore dans Safari.
    db.replaceAll(before.tables);
    session.reset();
    session.set(before.session);
    return { status: 'no-room' };
  }
  if (luggage.recoveryCode) {
    // Essayé une fois sur les clés gardées en ligne, à la prochaine connexion ou tout de suite. Jamais dans `recoveryCode` : un texte
    // piégé choisirait alors le code d'un nouveau compte.
    syncState.set({ pendingRecoveryCode: luggage.recoveryCode });
    if (signedIn) void syncNow();
  }
  leaveForIcon(null);
  // Au mieux : hors d'un toucher, un iPhone peut refuser. Le texte qui resterait est illisible sans son code.
  await Clipboard.setStringAsync('').catch(() => false);
  const trips = luggage.rows.trips.length;
  return { status: 'done', trips, kept: whole.rows.trips.length - trips, account: luggage.recoveryCode !== null };
}
