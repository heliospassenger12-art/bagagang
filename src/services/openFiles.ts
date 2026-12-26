/**
 * Lire un fichier OUVERT : posé avec le site (`public/`), ou donné par un service public. Rien sur la personne ne part : ni
 * cookie, ni adresse de la page d'où vient la demande.
 */
import { Platform } from 'react-native';

import { siteUrl } from './siteUrl';

const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
/** Au-delà, ce n'est aucun des fichiers attendus : on ne le télécharge pas (taille annoncée par le serveur). */
const MAX_DOWNLOAD = 6_000_000;

/** L'adresse d'un fichier du site, vue du site ou du téléphone ; `null` si l'app ne connaît pas le site. */
export function siteFile(path: string): string | null {
  if (Platform.OS === 'web') return siteUrl(path);
  return SITE ? `${SITE}/${path}` : null;
}

/** Ne lève jamais d'erreur : `null` = pas de réponse, ou pas la bonne. `absent` : ce que veut dire « ce fichier n'existe pas ». */
export async function readOpen<T>(
  url: string,
  ms: number,
  cache: 'default' | 'no-store',
  take: (response: Response) => Promise<T>,
  signal?: AbortSignal,
  absent: T | null = null,
): Promise<T | null> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, ms);
  signal?.addEventListener('abort', stop);
  try {
    const response = await fetch(url, { signal: controller.signal, cache, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok || Number(response.headers.get('content-length')) > MAX_DOWNLOAD) {
      stop();
      return response.status === 404 ? absent : null;
    }
    return await take(response);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
