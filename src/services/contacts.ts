/**
 * Répertoire du téléphone : choisir UN contact pour récupérer son nom et ses numéros.
 *
 * On passe par le sélecteur du système : sur iPhone il tourne en dehors de l'app et ne lui confie que
 * le contact touché, sans autorisation à accorder. Escale ne lit donc jamais le répertoire en entier
 * et ne garde aucun contact : l'écran qui appelle décide quoi faire du numéro (envoyer une carte
 * postale, appeler…).
 *
 * `expo-contacts/legacy` est volontaire : c'est la seule version du sélecteur qui rend directement
 * les numéros du contact choisi (la nouvelle API exige l'accès complet au répertoire pour les relire).
 */
import {
  presentContactPickerAsync,
  requestPermissionsAsync,
  type ExistingContact,
} from 'expo-contacts/legacy';
import { Platform } from 'react-native';

export interface ContactPhone {
  /** « mobile », « domicile »… tel que saisi dans le répertoire ; vide si inconnu. */
  label: string;
  /** Numéro tel qu'il est écrit dans le répertoire (espaces compris). */
  number: string;
}

export interface PickedContact {
  name: string;
  phones: ContactPhone[];
}

export type PickContactResult =
  /** Un contact a été choisi (il peut n'avoir aucun numéro : `phones` est alors vide). */
  | { status: 'picked'; contact: PickedContact }
  /** La personne a refermé le répertoire sans choisir. */
  | { status: 'cancelled' }
  /** Accès refusé (Android) : proposer de saisir le numéro à la main. */
  | { status: 'denied' }
  /** Répertoire indisponible (navigateur, erreur) : proposer de saisir le numéro à la main. */
  | { status: 'unavailable' };

function contactName(contact: ExistingContact): string {
  const composed = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
  return (contact.name || composed || contact.company || '').trim();
}

function contactPhones(contact: ExistingContact): ContactPhone[] {
  const seen = new Set<string>();
  const phones: ContactPhone[] = [];
  for (const phone of contact.phoneNumbers ?? []) {
    const number = (phone.number ?? phone.digits ?? '').trim();
    const key = number.replace(/[^\d+]/g, '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    phones.push({ label: (phone.label ?? '').trim(), number });
  }
  return phones;
}

/** Ouvre le répertoire du téléphone et renvoie le contact choisi. Ne lève jamais d'erreur. */
export async function pickContact(): Promise<PickContactResult> {
  if (Platform.OS === 'web') return { status: 'unavailable' };
  try {
    if (Platform.OS === 'android') {
      // Android n'a pas de sélecteur « sans autorisation » : il faut l'accord de lecture.
      const permission = await requestPermissionsAsync();
      if (!permission.granted) return { status: 'denied' };
    }
    const contact = await presentContactPickerAsync();
    if (!contact) return { status: 'cancelled' };
    return { status: 'picked', contact: { name: contactName(contact), phones: contactPhones(contact) } };
  } catch {
    return { status: 'unavailable' };
  }
}
