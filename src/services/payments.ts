/**
 * Rembourser un compagnon de voyage avec PayPal ou Wero.
 *
 * BagaGang ne touche JAMAIS à l'argent : ce service prépare seulement le paiement (lien PayPal.Me
 * avec le montant, ou numéro + montant à coller dans Wero). Le payeur confirme lui-même dans PayPal
 * ou dans son appli bancaire. Une fois fait, l'écran enregistre le remboursement (`recordSettlement`).
 *
 * Droits : seul celui qui DOIT l'argent prépare le paiement, et seulement vers quelqu'un du même
 * voyage. Le numéro et l'identifiant PayPal ne sont lus que s'ils sont visibles (voyage commun).
 */
import { Linking } from 'react-native';

import { db } from '@/data/db';
import type { Transfer } from '@/domain/balances';
import { isStoredPaypalMe, pasteAmount, paypalMeUrl, weroAvailable } from '@/domain/payments';
import { canSeePhone, isStoredPhone } from '@/domain/phone';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';

/** Identifiant PayPal.Me de `userId` tel que `viewerId` a le droit de le voir (voyage commun), sinon `null`. */
export function visiblePaypalMeOf(userId: ID, viewerId: ID | null | undefined): string | null {
  const user = db.get('users', userId);
  if (!user || !isStoredPaypalMe(user.paypalMe)) return null;
  return canSeePhone(userId, viewerId, db.list('trips')) ? user.paypalMe : null;
}

/** Vérifie que `actorId` est bien celui qui paie, dans ce voyage, vers un autre participant. */
function requirePayer(tripId: ID, transfer: Transfer, actorId: ID) {
  const trip = requireTripMember(tripId, actorId);
  if (transfer.from !== actorId) throw new ServiceError('forbidden', 'only the payer pays');
  if (!trip.memberIds.includes(transfer.to) || transfer.to === actorId) throw new ServiceError('invalid', 'recipient');
  if (!Number.isSafeInteger(transfer.amountMinor) || transfer.amountMinor <= 0) throw new ServiceError('invalid', 'amount');
  return trip;
}

/** Ce que l'écran peut proposer pour ce remboursement (rien n'est ouvert ici). */
export interface PaymentChoices {
  /** Lien PayPal.Me prêt à ouvrir, ou `null` si la personne n'a pas indiqué son PayPal. */
  paypalUrl: string | null;
  /** Wero : seulement en euros, avec le numéro de la personne. */
  wero: { phone: string; amount: string } | null;
  /** `true` si le voyage est en euros (Wero possible dès que le numéro est connu). */
  weroCurrency: boolean;
}

export function paymentChoices(tripId: ID, transfer: Transfer, actorId: ID): PaymentChoices {
  const trip = requirePayer(tripId, transfer, actorId);
  const handle = visiblePaypalMeOf(transfer.to, actorId);
  const paypalUrl = handle ? paypalMeUrl(handle, transfer.amountMinor, trip.baseCurrency) : null;
  const weroCurrency = weroAvailable(trip.baseCurrency);
  const recipient = db.get('users', transfer.to);
  const phone =
    recipient && isStoredPhone(recipient.phone) && canSeePhone(transfer.to, actorId, db.list('trips')) ? recipient.phone : null;
  const wero = weroCurrency && phone ? { phone, amount: pasteAmount(transfer.amountMinor, trip.baseCurrency) } : null;
  return { paypalUrl, wero, weroCurrency };
}

/**
 * Ouvre PayPal sur le bon destinataire avec le montant rempli. Répond `opened` ou `unavailable`
 * (pas de réseau, PayPal refuse le lien…) sans lever d'erreur pour l'ouverture elle-même.
 */
export async function openPaypalPayment(tripId: ID, transfer: Transfer, actorId: ID): Promise<'opened' | 'unavailable'> {
  const { paypalUrl } = paymentChoices(tripId, transfer, actorId);
  if (!paypalUrl) throw new ServiceError('invalid', 'no PayPal for recipient');
  try {
    await Linking.openURL(paypalUrl);
    return 'opened';
  } catch {
    return 'unavailable';
  }
}
