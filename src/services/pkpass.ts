/**
 * Lecture d'un pass Wallet (.pkpass) pour pré-remplir un billet.
 *
 * Un .pkpass est une archive ZIP qui contient `pass.json` (les données),
 * des images et parfois des traductions (`fr.lproj/pass.strings`). On le lit
 * entièrement en JavaScript (jszip) : aucun module natif particulier, donc
 * compatible Expo Go. La signature du pass n'est pas vérifiée (inutile pour
 * de l'affichage) et le pass n'est jamais modifié.
 */
import { File } from 'expo-file-system';
import JSZip from 'jszip';
import { Platform } from 'react-native';

import { uriFor } from '@/services/files';

import {
  decodePassText,
  parseLooseJson,
  parsePassJson,
  parsePassStrings,
  pickPassStringsPath,
  type ParsedPass,
} from './serviceHelpers';

export {
  parsePassJson,
  passToTicketDraft,
  type ParsedPass,
  type PassField,
  type PassFieldSection,
  type PassType,
  type TicketDraftFromPass,
} from './serviceHelpers';

/** Un pass pèse quelques centaines de Ko : au-delà de 20 Mo ce n'en est pas un. */
const MAX_PASS_BYTES = 20 * 1024 * 1024;

/** Octets du fichier (sur le web, le « chemin » est une URL blob: ou data:). */
async function readBytes(uri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return new Uint8Array(await response.arrayBuffer());
  }
  return new File(uri).bytes();
}

/**
 * Lit un fichier .pkpass enregistré dans l'app. Renvoie `null` au moindre
 * problème (fichier absent, archive illisible, pass.json manquant ou invalide).
 */
export async function readPkpass(relativePath: string): Promise<ParsedPass | null> {
  try {
    const uri = uriFor(relativePath);
    if (!uri) return null;
    const bytes = await readBytes(uri);
    if (bytes.length === 0 || bytes.length > MAX_PASS_BYTES) return null;

    const zip = await JSZip.loadAsync(bytes);
    const paths = Object.keys(zip.files);
    // pass.json est normalement à la racine ; on tolère une archive créée avec un dossier englobant.
    const passPath =
      paths.find((path) => path.toLowerCase() === 'pass.json') ??
      paths.find((path) => /(^|\/)pass\.json$/i.test(path) && !path.startsWith('__MACOSX/'));
    const passEntry = passPath ? zip.file(passPath) : null;
    if (!passEntry) return null;
    const json = parseLooseJson(decodePassText(await passEntry.async('uint8array')));

    // Traductions des libellés (facultatives) : français, sinon anglais.
    let strings: Record<string, string> | undefined;
    const stringsPath = pickPassStringsPath(paths);
    const stringsEntry = stringsPath ? zip.file(stringsPath) : null;
    if (stringsEntry) {
      try {
        strings = parsePassStrings(decodePassText(await stringsEntry.async('uint8array')));
      } catch {
        strings = undefined;
      }
    }

    return parsePassJson(json, strings);
  } catch (error) {
    console.warn('[pkpass] lecture impossible', error);
    return null;
  }
}
