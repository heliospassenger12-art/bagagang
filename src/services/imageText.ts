/**
 * Texte d'une capture d'écran ou d'une photo : pas encore lu dans l'app iPhone / Android (il faudrait
 * un module natif absent d'Expo Go). La version web, elle, sait le faire : `imageText.web.ts`.
 */

/** Vrai si cet appareil sait lire le texte d'une image. */
export const CAN_READ_IMAGE_TEXT = false;

/** Texte lu dans une image rangée dans l'app ; toujours vide ici. Ne lève jamais d'erreur. */
export async function readImageText(_relativePath: string): Promise<string> {
  return '';
}
