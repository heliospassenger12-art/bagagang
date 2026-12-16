import { Linking } from 'react-native';

/**
 * Lien public de la politique de confidentialité (demandé par Apple) : page `confidentialite.html` de la
 * version web, écrite par `scripts/legal-page.mjs`. `null` tant que la version web n'a pas d'adresse.
 */
export function privacyPolicyUrl(): string | null {
  const web = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  return web && /^https:\/\//.test(web) ? `${web}/confidentialite.html` : null;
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
