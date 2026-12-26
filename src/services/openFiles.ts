/**
 * Lire un fichier OUVERT : posé avec le site (`public/`), ou donné par un service public. Rien sur la personne ne part : ni
 * cookie, ni adresse de la page d'où vient la demande.
 */
import { Platform } from 'react-native';

import { siteUrl } from './siteUrl';

const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
/** Au-delà, ce n'est aucun des fichiers attendus : on ne le télécharge pas. */
const MAX_DOWNLOAD = 6_000_000;

/** L'adresse d'un fichier du site, vue du site ou du téléphone ; `null` si l'app ne connaît pas le site. */
export function siteFile(path: string): string | null {
  if (Platform.OS === 'web') return siteUrl(path);
  return SITE ? `${SITE}/${path}` : null;
}

/** Ce que l'on lit d'une réponse. */
export type OpenAnswer = Pick<Response, 'json' | 'arrayBuffer'>;

/**
 * Sur le site, la réponse est lue morceau par morceau, et abandonnée dès qu'elle est trop grosse : la taille annoncée par un
 * serveur n'engage que lui. Dans l'app, l'annonce et le délai suffisent.
 */
async function measured(response: Response): Promise<OpenAnswer> {
  const reader = Platform.OS === 'web' ? response.body?.getReader() : undefined;
  if (!reader) return response;
  const parts: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > MAX_DOWNLOAD) throw new Error('too big');
    parts.push(part.value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.byteLength;
  }
  return { arrayBuffer: async () => bytes.buffer, json: async () => JSON.parse(new TextDecoder().decode(bytes)) as unknown };
}

/**
 * Ne lève jamais d'erreur : `null` = pas de réponse, ou pas la bonne. `take` reçoit aussi l'heure où la réponse a commencé.
 * `absent` : ce que veut dire « ce fichier n'existe pas ». `ask` : la question posée à un service, et le nom de l'app s'il le demande ; jamais rien sur la personne.
 */
export async function readOpen<T>(
  url: string,
  ms: number,
  cache: 'default' | 'no-store',
  take: (answer: OpenAnswer, received: number) => Promise<T>,
  signal?: AbortSignal,
  absent: T | null = null,
  ask?: { method?: 'POST'; headers?: Readonly<Record<string, string>>; body?: string },
): Promise<T | null> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, ms);
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(url, { signal: controller.signal, cache, credentials: 'omit', referrerPolicy: 'no-referrer', ...ask });
    const received = Date.now();
    if (!response.ok || Number(response.headers.get('content-length')) > MAX_DOWNLOAD) {
      stop();
      return response.status === 404 ? absent : null;
    }
    return await take(await measured(response), received);
  } catch {
    stop();
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
