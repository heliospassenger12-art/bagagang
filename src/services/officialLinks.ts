import { Linking } from 'react-native';

/** Ouvre une page officielle (https seulement) dans le navigateur. Ne lève jamais d'erreur. */
export async function openOfficialLink(url: string): Promise<boolean> {
  if (!url.startsWith('https://')) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn('[liens] ouverture impossible', error);
    return false;
  }
}
