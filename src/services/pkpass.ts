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
import type JSZip from 'jszip';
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
import { loadZip } from './zip';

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
/** Taille d'un texte de la carte une fois décompressé (une vraie carte fait quelques Ko). */
const MAX_ENTRY_BYTES = 2 * 1024 * 1024;

/**
 * Contenu d'un fichier de l'archive, ou `null` s'il annonce une taille démesurée (archive piégée
 * qui gonfle à la décompression). La lecture en flux s'arrête aussi si l'annonce mentait.
 */
async function readEntry(entry: JSZip.JSZipObject): Promise<Uint8Array | null> {
  const announced = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
  if (typeof announced === 'number' && announced > MAX_ENTRY_BYTES) return null;
  return new Promise((resolve) => {
    const parts: Uint8Array[] = [];
    let size = 0;
    let done = false;
    const finish = (value: Uint8Array | null) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    // `internalStream` existe dans JSZip (documenté) mais manque à ses types.
    type Flow = { on(event: 'data', fn: (chunk: Uint8Array) => void): Flow; on(event: 'error' | 'end', fn: () => void): Flow; pause(): Flow; resume(): Flow };
    const stream = (entry as unknown as { internalStream(type: 'uint8array'): Flow }).internalStream('uint8array');
    stream
      .on('data', (chunk: Uint8Array) => {
        size += chunk.length;
        if (size > MAX_ENTRY_BYTES) {
          stream.pause();
          finish(null);
        } else parts.push(chunk);
      })
      .on('error', () => finish(null))
      .on('end', () => {
        const out = new Uint8Array(size);
        let offset = 0;
        for (const part of parts) {
          out.set(part, offset);
          offset += part.length;
        }
        finish(out);
      })
      .resume();
  });
}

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

    const zip = await (await loadZip()).loadAsync(bytes);
    const paths = Object.keys(zip.files);
    // pass.json est normalement à la racine ; on tolère une archive créée avec un dossier englobant.
    const passPath =
      paths.find((path) => path.toLowerCase() === 'pass.json') ??
      paths.find((path) => /(^|\/)pass\.json$/i.test(path) && !path.startsWith('__MACOSX/'));
    const passEntry = passPath ? zip.file(passPath) : null;
    if (!passEntry) return null;
    const passBytes = await readEntry(passEntry);
    if (!passBytes) return null;
    const json = parseLooseJson(decodePassText(passBytes));

    // Traductions des libellés (facultatives) : français, sinon anglais.
    let strings: Record<string, string> | undefined;
    const stringsPath = pickPassStringsPath(paths);
    const stringsEntry = stringsPath ? zip.file(stringsPath) : null;
    if (stringsEntry) {
      try {
        const stringsBytes = await readEntry(stringsEntry);
        if (stringsBytes) strings = parsePassStrings(decodePassText(stringsBytes));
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
