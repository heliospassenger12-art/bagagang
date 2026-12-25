/**
 * Image du « Résumé du voyage » dans un navigateur : voir `recapImage.web.ts`. Sur téléphone, c'est la
 * capture de la vue (`capture.ts`) qui fabrique l'image : ici, rien à dessiner.
 */
import type { RecapPicture } from '@/domain/recap';

export const drawsRecap = false;

export async function drawRecap(picture: RecapPicture): Promise<string | null> {
  void picture;
  return null;
}

/** Range l'image dans les téléchargements (navigateur sans feuille de partage). */
export function downloadRecap(uri: string, fileName: string): boolean {
  void uri;
  void fileName;
  return false;
}
