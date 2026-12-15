/**
 * Réglages du téléphone utiles à l'app (lecture seule). Aucune fonction ne lève d'erreur.
 */
import { getLocales } from 'expo-localization';

/**
 * Devise du pays réglé sur le téléphone (ex. `EUR`, `CHF`), ou `null` si le téléphone ne la donne
 * pas (navigateur, réglage inconnu). Sert à pré-remplir la devise habituelle de la fiche.
 */
export function deviceCurrency(): string | null {
  try {
    return getLocales()[0]?.currencyCode ?? null;
  } catch {
    return null;
  }
}
