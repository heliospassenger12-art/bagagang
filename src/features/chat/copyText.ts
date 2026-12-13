import * as Clipboard from 'expo-clipboard';

/**
 * Copie un texte dans le presse-papiers. Renvoie `false` au lieu de planter
 * si le téléphone ou le navigateur refuse (le web exige par exemple une page sécurisée).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}
