/**
 * Appels entre voyageurs.
 *
 * Escale ne passe pas l'appel lui-même : un appel audio ou vidéo DANS l'app demande un service
 * temps réel, un serveur et un compte, absents à cette étape. À la place, on passe la main à ce
 * qui existe déjà sur le téléphone : FaceTime (vidéo ou audio), le Téléphone, WhatsApp, Messages.
 *
 * Règles :
 * - une fonction par moyen, qui répond toujours `'opened'` ou `'unavailable'` (jamais d'erreur) ;
 * - on n'interroge PAS `Linking.canOpenURL` : dans Expo Go il répond « non » même quand l'app est
 *   installée. On tente d'ouvrir le lien, et l'écran propose autre chose si cela échoue ;
 * - FaceTime n'existe que sur les appareils Apple ; dans un navigateur, rien ne s'ouvre ;
 * - `callTraveler` revérifie que la personne qui appelle a le droit de voir le numéro ;
 * - aucun numéro n'est écrit dans un journal, un message d'erreur ou le chat.
 */
import { Linking, Platform } from 'react-native';

import { db } from '@/data/db';
import type { EmergencyNumber } from '@/domain/arrival';
import {
  canSeePhone,
  faceTimeAudioUrl,
  faceTimeVideoUrl,
  isStoredPhone,
  smsUrl,
  telUrl,
  whatsAppUrl,
} from '@/domain/phone';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { sounds } from './sounds';
import { dialFromSite } from './webApp';

export type CallMethod = 'facetime-video' | 'facetime-audio' | 'phone' | 'whatsapp' | 'sms';

/** `opened` : l'autre app a pris la main. `unavailable` : rien ne s'est ouvert (app absente, navigateur…). */
export type CallResult = 'opened' | 'unavailable';

/** Tous les moyens, dans l'ordre d'affichage. */
export const CALL_METHODS: readonly CallMethod[] = ['facetime-video', 'facetime-audio', 'phone', 'whatsapp', 'sms'];

/**
 * Faux dans un navigateur : aucune app d'appel ne peut s'y ouvrir. Les écrans s'en servent pour
 * l'expliquer clairement plutôt que de laisser croire à une panne.
 */
export const CALLS_AVAILABLE = Platform.OS !== 'web';

/** FaceTime ne se lance que depuis un iPhone ou un iPad. */
export function isFaceTimeAvailable(): boolean {
  return Platform.OS === 'ios';
}

/**
 * Moyens à proposer sur cet appareil. Sur Android, FaceTime n'est pas proposé. Dans un navigateur
 * (tests automatiques), la liste est la même que sur iPhone, mais chaque bouton répond `unavailable`.
 */
export function offeredCallMethods(): CallMethod[] {
  if (Platform.OS !== 'android') return [...CALL_METHODS];
  return CALL_METHODS.filter((method) => method !== 'facetime-video' && method !== 'facetime-audio');
}

/**
 * Les deux gros boutons « Vocal » et « Vidéo » de la feuille d'appel.
 * iPhone (et navigateur) : FaceTime audio / FaceTime vidéo. Android : téléphone / WhatsApp
 * (la conversation s'ouvre, l'appel vidéo se lance d'un geste ; impossible sans indicatif de pays).
 */
export function quickCallMethods(): { voice: CallMethod; video: CallMethod } {
  if (Platform.OS === 'android') return { voice: 'phone', video: 'whatsapp' };
  return { voice: 'facetime-audio', video: 'facetime-video' };
}

/** Tente d'ouvrir un lien dans une autre app. Ne lève jamais d'erreur. */
async function open(url: string | null): Promise<CallResult> {
  if (!url || Platform.OS === 'web') return 'unavailable';
  try {
    await Linking.openURL(url);
    return 'opened';
  } catch {
    return 'unavailable';
  }
}

/** Appel vidéo FaceTime. iPhone uniquement. */
export async function startFaceTimeVideo(phone: string): Promise<CallResult> {
  if (!isFaceTimeAvailable()) return 'unavailable';
  return open(faceTimeVideoUrl(phone));
}

/** Appel audio FaceTime. iPhone uniquement. */
export async function startFaceTimeAudio(phone: string): Promise<CallResult> {
  if (!isFaceTimeAvailable()) return 'unavailable';
  return open(faceTimeAudioUrl(phone));
}

/** Appel téléphonique classique (le téléphone demande confirmation avant de composer). */
export async function startPhoneCall(phone: string): Promise<CallResult> {
  return open(telUrl(phone));
}

/**
 * Ouvre la conversation WhatsApp de la personne : on y lance ensuite un appel audio ou vidéo.
 * Si WhatsApp n'est pas installé, le lien s'ouvre dans le navigateur, qui propose de l'installer.
 * `unavailable` si le numéro n'a pas d'indicatif de pays (WhatsApp l'exige).
 */
export async function openWhatsAppChat(phone: string): Promise<CallResult> {
  return open(whatsAppUrl(phone));
}

/**
 * Un numéro d'urgence (l'écran ne propose que ceux du pays : `emergencyNumbers`) ; le 114 français s'écrit par SMS. Seuls appels qui partent
 * aussi du site : sur un téléphone, le navigateur sait les composer.
 */
export async function callEmergency({ number, who }: EmergencyNumber): Promise<CallResult> {
  const link = who === 'text' ? (`sms:${number}` as const) : (`tel:${number}` as const);
  if (Platform.OS === 'web') return dialFromSite(link) ? 'opened' : 'unavailable';
  return open(link);
}

/** Un service public dont le numéro est écrit dans l'app (transport adapté) : part aussi du site, comme les urgences. */
export async function callPublicService(phone: string): Promise<CallResult> {
  const link = `tel:${phone.replace(/\s/g, '')}` as const;
  if (Platform.OS === 'web') return dialFromSite(link) ? 'opened' : 'unavailable';
  return open(link);
}

/** Ouvre un nouveau message (SMS ou iMessage) pour ce numéro. */
export async function openTextMessage(phone: string): Promise<CallResult> {
  return open(smsUrl(phone));
}

const STARTERS: Record<CallMethod, (phone: string) => Promise<CallResult>> = {
  'facetime-video': startFaceTimeVideo,
  'facetime-audio': startFaceTimeAudio,
  phone: startPhoneCall,
  whatsapp: openWhatsAppChat,
  sms: openTextMessage,
};

/**
 * Numéro de `userId` tel que `viewerId` a le droit de le voir : le sien, ou celui d'une personne
 * qui partage un voyage avec lui. `null` s'il n'y a pas de numéro OU pas le droit de le voir
 * (les deux cas ne se distinguent pas : on ne révèle pas qu'un numéro existe).
 */
export function visiblePhoneOf(userId: ID, viewerId: ID | null | undefined): string | null {
  const user = db.get('users', userId);
  if (!user || !isStoredPhone(user.phone)) return null;
  return canSeePhone(userId, viewerId, db.list('trips')) ? user.phone : null;
}

/**
 * Appelle un voyageur par le moyen choisi.
 * Refuse (`forbidden`) si la personne qui appelle ne partage aucun voyage avec lui, et signale
 * (`invalid`) l'absence de numéro. Sinon répond `opened` ou `unavailable`, sans jamais lever d'erreur.
 */
export async function callTraveler(targetId: ID, method: CallMethod, actorId: ID): Promise<CallResult> {
  const target = db.get('users', targetId);
  if (!target) throw new ServiceError('not-found', `users/${targetId}`);
  if (targetId === actorId) throw new ServiceError('invalid', 'cannot call yourself');
  if (!db.get('users', actorId) || !canSeePhone(targetId, actorId, db.list('trips'))) {
    throw new ServiceError('forbidden', 'no trip in common');
  }
  if (!isStoredPhone(target.phone)) throw new ServiceError('invalid', 'no phone number');
  sounds.play('call');
  return STARTERS[method](target.phone);
}
