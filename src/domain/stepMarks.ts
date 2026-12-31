/**
 * Ce que je dis des étapes du gang (`stepVoices.ts`), rangé dans MA carte scellée du voyage (`trip_cards`) : la base ne laisse
 * écrire une étape qu'à son auteur, et cette carte est la seule ligne à moi que tout le voyage reçoit déjà.
 *
 * Mais tout le voyage la lit, y compris qui ne voit pas l'étape (« Surprise pour Léa ») : une étape n'y est donc jamais nommée.
 * - Chaque marque est fermée avec une clé tirée de celle du voyage ET de l'identifiant de l'étape, que seuls connaissent ceux qui
 *   la reçoivent. Les autres ne peuvent ni la lire, ni savoir de quoi elle parle.
 * - Toutes ont la même taille, sont complétées par de fausses marques, mélangées, et refaites à chaque écriture : leur nombre
 *   non plus ne dit rien.
 *
 * Fichier PUR, testé. Une ancienne version de l'app ignore ce champ de la carte.
 */
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { base64ToBytes, bytesToBase64, utf8Encode } from './bytes';
import { drawBytes, KEY_BYTES, type RandomBytes } from './sealing';
import type { StepMark } from './stepVoices';
import type { ID, ISODateTime, StepVoice } from './types';

const NONCE_BYTES = 24;
const TAG_BYTES = 8;
/** Drapeaux, puis cinq instants : la réponse, le changement, le nouveau début, celui de l'auteur, celui d'avant. */
const MOMENT_BYTES = 6;
const PLAIN_BYTES = 1 + 5 * MOMENT_BYTES;
const MARK_BYTES = TAG_BYTES + PLAIN_BYTES + 16;
/** Toujours un multiple de ce nombre. */
const BATCH = 8;
/** Ce que tient la carte la plus remplie (avatar et coordonnées au plus long). */
export const MAX_MARKS = 40;

const ANSWERED = 1;
const GOING = 2;
const MOVED = 4;

/** La clé de chaque étape, gardée le temps d'une lecture. */
export type StepKeys = (eventId: ID) => Uint8Array;

export function stepKeys(tripKey: Uint8Array): StepKeys {
  const known = new Map<ID, Uint8Array>();
  return (eventId) => {
    const found = known.get(eventId) ?? hkdf(sha256, tripKey, utf8Encode('bagagang/etape/v1'), utf8Encode(eventId), KEY_BYTES);
    known.set(eventId, found);
    return found;
  };
}

/** De quoi retrouver la marque d'une personne dans SA carte : refait à chaque écriture (`nonce`). */
function tagOf(stepKey: Uint8Array, userId: ID, nonce: Uint8Array): Uint8Array {
  return hmac(sha256, stepKey, join([utf8Encode(`repere/${userId}/`), nonce])).subarray(0, TAG_BYTES);
}

const lockOf = (stepKey: Uint8Array, userId: ID) => hmac(sha256, stepKey, utf8Encode(`cle/${userId}`));

function join(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function writeMoment(out: Uint8Array, slot: number, iso: ISODateTime | undefined): void {
  let rest = iso ? Date.parse(iso) : 0;
  for (let at = 1 + (slot + 1) * MOMENT_BYTES - 1; at >= 1 + slot * MOMENT_BYTES; at -= 1) {
    out[at] = rest % 256;
    rest = Math.floor(rest / 256);
  }
}

/** Entre 2000 et 2100, sinon `null` : un participant malveillant ne met pas une étape en l'an 9999. */
function readMoment(bytes: Uint8Array, slot: number): ISODateTime | null {
  let time = 0;
  for (let at = 1 + slot * MOMENT_BYTES; at < 1 + (slot + 1) * MOMENT_BYTES; at += 1) time = time * 256 + bytes[at];
  return time >= 946_684_800_000 && time < 4_102_444_800_000 ? new Date(time).toISOString() : null;
}

function writeVoice({ answer, move }: StepVoice): Uint8Array {
  const out = new Uint8Array(PLAIN_BYTES);
  out[0] = (answer ? ANSWERED : 0) | (answer?.going ? GOING : 0) | (move ? MOVED : 0);
  [answer?.at, move?.at, move?.startsAt, move?.base, move?.from].forEach((moment, slot) => writeMoment(out, slot, moment));
  return out;
}

function readVoice(bytes: Uint8Array): StepVoice {
  const [answered, at, startsAt, base, from] = [0, 1, 2, 3, 4].map((slot) => readMoment(bytes, slot));
  return {
    ...(bytes[0] & ANSWERED && answered ? { answer: { going: (bytes[0] & GOING) !== 0, at: answered } } : null),
    ...(bytes[0] & MOVED && at && startsAt && base && from ? { move: { startsAt, base, from, at } } : null),
  };
}

/**
 * Ce qu'une carte rend vraiment de ce qu'on y écrit : une heure hors des bornes ne se relit pas. Tenir pour dit ce qui ne l'est pas ferait
 * repartir la même carte sans fin.
 */
export const carried = (voice: StepVoice): StepVoice => readVoice(writeVoice(voice));

/** Combien de marques tiennent dans un texte de `room` signes. */
function capacity(room: number): number {
  const bytes = Math.floor(room / 4) * 3 - NONCE_BYTES;
  return Math.min(MAX_MARKS, Math.max(0, Math.floor(bytes / MARK_BYTES / BATCH) * BATCH));
}

const byBytes = (a: Uint8Array, b: Uint8Array) => {
  const at = a.findIndex((byte, index) => byte !== b[index]);
  return at < 0 ? 0 : a[at] - b[at];
};

/** Les marques, prêtes à entrer dans la carte de `userId` ; les premières d'abord s'il n'y a pas la place pour toutes. */
export function sealMarks(marks: readonly StepMark[], keys: StepKeys, userId: ID, random: RandomBytes, room: number): string {
  const most = capacity(room);
  if (most === 0) return '';
  const nonce = drawBytes(random, NONCE_BYTES);
  const sealed = marks.slice(0, most).map(({ eventId, voice }) => {
    const key = keys(eventId);
    return join([tagOf(key, userId, nonce), xchacha20poly1305(lockOf(key, userId), nonce).encrypt(writeVoice(voice))]);
  });
  const count = Math.max(BATCH, Math.ceil(sealed.length / BATCH) * BATCH);
  while (sealed.length < count) sealed.push(drawBytes(random, MARK_BYTES));
  return bytesToBase64(join([nonce, ...sealed.sort(byBytes)]));
}

/** Ce que `userId` dit des étapes que l'on connaît ; `null` si la carte n'en parle pas (ancienne version). */
export function openMarks(text: unknown, keys: StepKeys, userId: ID, eventIds: readonly ID[]): Map<ID, StepVoice> | null {
  const bytes = typeof text === 'string' ? base64ToBytes(text) : null;
  if (!bytes || bytes.length < NONCE_BYTES + MARK_BYTES || (bytes.length - NONCE_BYTES) % MARK_BYTES !== 0) return null;
  const nonce = bytes.subarray(0, NONCE_BYTES);
  const byTag = new Map<string, Uint8Array>();
  for (let at = NONCE_BYTES; at < bytes.length; at += MARK_BYTES) {
    byTag.set(bytes.subarray(at, at + TAG_BYTES).join(), bytes.subarray(at + TAG_BYTES, at + MARK_BYTES));
  }
  const found = new Map<ID, StepVoice>();
  for (const eventId of eventIds) {
    const key = keys(eventId);
    const sealed = byTag.get(tagOf(key, userId, nonce).join());
    if (!sealed) continue;
    try {
      const voice = readVoice(xchacha20poly1305(lockOf(key, userId), nonce).decrypt(sealed));
      if (voice.answer || voice.move) found.set(eventId, voice);
    } catch {
      // Marque abîmée : comme si la personne n'avait rien dit.
    }
  }
  return found;
}
