import type { CinemaEvent } from '@/earth/cinema/protocol';

/** Ce que la page « À bord » dit à l'app iPhone : d'abord si elle sait dessiner en 3D, puis les nouvelles du moteur. */
export type CinemaNews = CinemaEvent | { type: 'page'; works: boolean };

/** Une nouvelle de la page, ou `null` si ce n'en est pas une : tout le reste est ignoré. */
export function readCinemaNews(message: string): CinemaNews | null {
  let news: unknown;
  try {
    news = JSON.parse(message);
  } catch {
    return null;
  }
  if (!news || typeof news !== 'object') return null;
  const { type, works, reason } = news as Record<string, unknown>;
  if (type === 'ready' || type === 'touched') return { type };
  if (type === 'page' && typeof works === 'boolean') return { type, works };
  if (type === 'failed' && (reason === 'webgl' || reason === 'script')) return { type, reason };
  return null;
}
