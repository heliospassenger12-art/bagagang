/**
 * Changer la clé d'un voyage quand quelqu'un part (partie PURE, testée).
 *
 * La personne partie connaît la clé actuelle : on ne peut donc pas s'en servir seule pour envoyer la suivante.
 * Chacun a une « boîte aux lettres » : une adresse publique (dans sa carte chiffrée du voyage) et le secret qui
 * l'ouvre, tiré de sa clé personnelle. La nouvelle clé part dans une enveloppe par personne, fermée DEUX fois :
 * - par la boîte de la personne : le partant et le serveur ne peuvent pas l'ouvrir ;
 * - par la clé d'avant : le serveur seul ne peut pas en fabriquer une fausse.
 *
 * `previous` : la clé d'avant, fermée par la nouvelle. Un nouveau venu lit ainsi aussi ce qui est plus ancien.
 */
import { x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { utf8Encode } from './bytes';
import { drawBytes, KEY_BYTES, keyFromText, keyToText, openText, sealContext, sealText, type RandomBytes } from './sealing';

/** Un changement de clé, tel que la base le garde. */
export interface KeyStep {
  epoch: number;
  previous: string;
  created_at: string;
}

export interface OldKey {
  key: string;
  /** Moment où elle a été remplacée. */
  until: string;
}

export interface ResolvedKeys {
  key: string;
  epoch: number;
  /** De la plus récente à la plus ancienne. */
  old: OldKey[];
}

function boxSecret(selfKey: Uint8Array): Uint8Array {
  return hkdf(sha256, selfKey, undefined, utf8Encode('bagagang/boite/v1'), KEY_BYTES);
}

/** Adresse de la boîte d'une personne : on peut la donner, elle n'ouvre rien. */
export function boxAddress(selfKey: Uint8Array): string {
  return keyToText(x25519.getPublicKey(boxSecret(selfKey)));
}

const boxContext = (tripId: string, epoch: number, userId: string) => sealContext('key_box', userId, `${tripId}/${epoch}`);
const previousContext = (tripId: string, epoch: number) => sealContext('key_previous', String(epoch), tripId);

function sharedKey(secret: Uint8Array, theirs: Uint8Array, once: Uint8Array, address: Uint8Array): Uint8Array {
  const salt = new Uint8Array(KEY_BYTES * 2);
  salt.set(once);
  salt.set(address, KEY_BYTES);
  return hkdf(sha256, x25519.getSharedSecret(secret, theirs), salt, utf8Encode('bagagang/enveloppe/v1'), KEY_BYTES);
}

/** Un texte que SEULE la personne de cette boîte peut lire, et que seul quelqu'un qui a la clé du voyage a pu écrire. */
function sealFor(text: string, current: Uint8Array, address: string, context: string, random: RandomBytes): string {
  const theirs = keyFromText(address);
  if (!theirs) throw new Error('adresse de boîte illisible');
  const onceSecret = drawBytes(random, KEY_BYTES);
  const once = x25519.getPublicKey(onceSecret);
  const inner = sealText(text, sharedKey(onceSecret, theirs, once, theirs), context, random);
  return sealText(`${keyToText(once)}${inner}`, current, context, random);
}

function openFor(box: unknown, current: Uint8Array, selfKey: Uint8Array, context: string): string | null {
  const outer = openText(box, current, context)?.trimEnd();
  const once = keyFromText(outer?.slice(0, 43));
  if (!outer || !once) return null;
  try {
    const secret = boxSecret(selfKey);
    const key = sharedKey(secret, once, once, x25519.getPublicKey(secret));
    return openText(outer.slice(43), key, context)?.trimEnd() ?? null;
  } catch {
    return null; // adresse piégée : la bibliothèque refuse le calcul
  }
}

export function sealBox(
  next: Uint8Array,
  current: Uint8Array,
  address: string,
  where: { tripId: string; epoch: number; userId: string },
  random: RandomBytes,
): string {
  return sealFor(keyToText(next), current, address, boxContext(where.tripId, where.epoch, where.userId), random);
}

export function openBox(
  box: unknown,
  current: Uint8Array,
  selfKey: Uint8Array,
  where: { tripId: string; epoch: number; userId: string },
): Uint8Array | null {
  return keyFromText(openFor(box, current, selfKey, boxContext(where.tripId, where.epoch, where.userId)));
}

/**
 * De qui à qui : le serveur ne peut pas présenter une enveloppe comme venant de quelqu'un d'autre. Limite connue : un
 * participant qui aurait AUSSI la main sur le serveur pourrait en fabriquer une fausse (jamais en ouvrir une vraie).
 */
export interface LetterRoute {
  tripId: string;
  from: string;
  to: string;
}
const letterContext = ({ tripId, from, to }: LetterRoute) => sealContext('live_position', `${from}/${to}`, tripId);

/** Une position, pour UNE personne : ni le serveur ni les autres participants ne peuvent l'ouvrir. */
export function sealLetter(text: string, current: Uint8Array, address: string, route: LetterRoute, random: RandomBytes): string {
  return sealFor(text, current, address, letterContext(route), random);
}

export function openLetter(box: unknown, current: Uint8Array, selfKey: Uint8Array, route: LetterRoute): string | null {
  return openFor(box, current, selfKey, letterContext(route));
}

export function sealPrevious(current: Uint8Array, next: Uint8Array, tripId: string, epoch: number, random: RandomBytes): string {
  return sealText(keyToText(current), next, previousContext(tripId, epoch), random);
}

function openPrevious(step: KeyStep | undefined, key: Uint8Array, tripId: string): Uint8Array | null {
  return step ? keyFromText(openText(step.previous, key, previousContext(tripId, step.epoch))?.trimEnd()) : null;
}

/**
 * À partir d'UNE clé connue : retrouve son numéro, monte jusqu'à la plus récente avec mes enveloppes, puis
 * redescend pour avoir toutes les anciennes. Une enveloppe fausse ou absente arrête la montée (`epoch` le dit).
 */
export function resolveKeys(
  known: string,
  steps: readonly KeyStep[],
  boxes: readonly { epoch: number; box: string }[],
  who: { tripId: string; userId: string; selfKey: Uint8Array | null },
): ResolvedKeys | null {
  let key = keyFromText(known);
  if (!key) return null;
  const byEpoch = new Map(steps.map((step) => [step.epoch, step]));
  const last = Math.max(0, ...byEpoch.keys());
  let epoch = last;
  while (epoch > 0 && !openPrevious(byEpoch.get(epoch), key, who.tripId)) epoch -= 1;
  while (epoch < last && who.selfKey) {
    const box = boxes.find((one) => one.epoch === epoch + 1)?.box;
    const next = openBox(box, key, who.selfKey, { tripId: who.tripId, epoch: epoch + 1, userId: who.userId });
    const before = next && openPrevious(byEpoch.get(epoch + 1), next, who.tripId);
    if (!next || !before || keyToText(before) !== keyToText(key)) break;
    key = next;
    epoch += 1;
  }
  const old: OldKey[] = [];
  let cursor = key;
  for (let step = epoch; step > 0; step -= 1) {
    const before = openPrevious(byEpoch.get(step), cursor, who.tripId);
    if (!before) break;
    old.push({ key: keyToText(before), until: byEpoch.get(step)!.created_at });
    cursor = before;
  }
  return { key: keyToText(key), epoch, old };
}
