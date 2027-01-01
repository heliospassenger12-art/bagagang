/**
 * « Garder une copie » : les voyages de cet appareil dans UN fichier, à ranger où l'on veut (Fichiers, e-mail à soi-même). C'est la valise de
 * `luggage.ts`, illisible sans son code : rien ne passe par un serveur à nous. Site seulement, comme elle.
 */
import * as DocumentPicker from 'expo-document-picker';

import { handFile } from './calendar';
import { onIphone } from './webApp';

const MOST_BYTES = 8_000_000;

/** À appeler DANS le toucher, avec une valise déjà prête. Vrai si le fichier est parti (feuille de partage ou téléchargement). */
export async function keepCopy(text: string, day: string): Promise<boolean> {
  const outcome = await handFile(text, `BagaGang-copie-${day}.txt`, 'text/plain', onIphone());
  return outcome === 'sheet' || outcome === 'file';
}

/** Le texte du fichier choisi, `null` si la personne renonce ; vide si le fichier ne se lit pas. */
export async function pickCopy(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'text/plain', multiple: false });
  const file = picked.canceled ? null : picked.assets[0];
  if (!file) return null;
  if ((file.size ?? 0) > MOST_BYTES) return '';
  try {
    return await (await fetch(file.uri)).text();
  } catch {
    return '';
  }
}
