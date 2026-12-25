/**
 * Code d'ouverture sur le SITE (un navigateur n'a pas de Face ID) : 6 chiffres demandés à l'ouverture et après
 * une minute d'absence. Réglé sur ce navigateur, jamais envoyé. Il arrête quelqu'un qui emprunte ou trouve le
 * téléphone ; il n'arrête pas un spécialiste qui aurait l'appareil déverrouillé entre les mains.
 *
 * Seule une empreinte lente du code est gardée. Après 5 erreurs, il faut patienter, de plus en plus longtemps.
 */
import { session, type WebLock } from '@/data/session';
import { flushStorage } from '@/data/storage';
import { base64ToBytes, bytesToBase64, utf8Encode } from '@/domain/bytes';

export const WEB_CODE_LENGTH = 6;
const ROUNDS = 310_000;
const FREE_TRIES = 5;
const FIRST_WAIT_MS = 30_000;
const LONGEST_WAIT_MS = 15 * 60_000;
/** Une courte absence (copier un lien, lire un message) ne redemande pas le code. */
export const AWAY_MS = 60_000;

export type WebCodeCheck = { status: 'ok' } | { status: 'wrong' } | { status: 'wait'; until: number };

export function isWebCode(text: string): boolean {
  return /^\d{6}$/.test(text);
}

/** Le navigateur sait-il protéger un code ? (Il lui faut une adresse https.) */
export function webLockAvailable(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle;
}

async function printOf(code: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', utf8Encode(code) as BufferSource, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ROUNDS }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
}

/** Choisit le code. S'il y en a déjà un, il faut d'abord l'enlever (`removeWebCode`). */
export async function setWebCode(code: string): Promise<boolean> {
  if (!isWebCode(code) || !webLockAvailable() || session.get().webLock) return false;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const print = await printOf(code, salt);
  session.set({ webLock: { salt: bytesToBase64(salt), print, fails: 0, until: 0 } });
  await flushStorage();
  return true;
}

// Un essai à la fois : des essais lancés ensemble ne contournent pas le compteur.
let queue: Promise<unknown> = Promise.resolve();

export function checkWebCode(code: string): Promise<WebCodeCheck> {
  const next = queue.then(() => check(code));
  queue = next.catch(() => undefined);
  return next;
}

async function check(code: string): Promise<WebCodeCheck> {
  const lock = session.get().webLock;
  if (!lock) return { status: 'ok' };
  if (Date.now() < lock.until) return { status: 'wait', until: lock.until };
  // L'essai est compté AVANT la vérification : recharger la page au milieu ne l'efface pas.
  const fails = lock.fails + 1;
  const wait = fails < FREE_TRIES ? 0 : Math.min(FIRST_WAIT_MS * 2 ** (fails - FREE_TRIES), LONGEST_WAIT_MS);
  const counted: WebLock = { ...lock, fails, until: wait ? Date.now() + wait : 0 };
  session.set({ webLock: counted });
  await flushStorage();
  const salt = base64ToBytes(lock.salt);
  if (salt && isWebCode(code) && (await printOf(code, salt)) === lock.print) {
    session.set({ webLock: { ...lock, fails: 0, until: 0 } });
    return { status: 'ok' };
  }
  return wait ? { status: 'wait', until: counted.until } : { status: 'wrong' };
}

/** Enlève le code : il faut le connaître. */
export async function removeWebCode(code: string): Promise<WebCodeCheck> {
  const result = await checkWebCode(code);
  if (result.status === 'ok') {
    session.set({ webLock: null });
    await flushStorage();
  }
  return result;
}
