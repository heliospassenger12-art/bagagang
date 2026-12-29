import { Linking } from 'react-native';

import { publicSite } from './publicSite';

/**
 * Lien public de la politique de confidentialité (demandé par Apple) : page `confidentialite.html` de la
 * version web, écrite par `scripts/legal-page.mjs`. `null` tant que la version web n'a pas d'adresse.
 */
export function privacyPolicyUrl(): string | null {
  const web = publicSite();
  return web ? `${web}/confidentialite.html` : null;
}

/** Ouvre la politique dans le navigateur ; `false` si impossible. */
export async function openPrivacyPolicy(): Promise<boolean> {
  const url = privacyPolicyUrl();
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn('[legal] ouverture impossible', error);
    return false;
  }
}
