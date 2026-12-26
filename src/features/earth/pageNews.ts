import type { EarthEvent } from '@/earth/protocol';

/** Ce que la page de la carte dit à l'app iPhone : d'abord si elle sait dessiner en 3D, puis les nouvelles du moteur. */
export type PageNews = EarthEvent | { type: 'page'; works: boolean };

type Bag = Record<string, unknown>;
const all = (bag: unknown, names: readonly string[], test: (value: unknown) => boolean) => !!bag && typeof bag === 'object' && names.every((name) => test((bag as Bag)[name]));
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const text = (value: unknown) => typeof value === 'string';
const yesNo = (value: unknown) => typeof value === 'boolean';

/** Forme attendue de chaque nouvelle : le reste est ignoré. */
const SHAPES: Record<PageNews['type'], (news: Bag) => boolean> = {
  page: (news) => all(news, ['works'], yesNo),
  ready: () => true,
  arrived: () => true,
  failed: (news) => ['webgl', 'script', 'network'].includes(news.reason as string),
  camera: (news) => all(news.camera, ['lon', 'lat', 'zoom', 'pitch', 'bearing'], number) && all(news, ['spanKm'], number) && all(news, ['settled', 'byUser'], yesNo),
  pin: (news) => all(news, ['id'], text),
  vehicle: (news) => all(news, ['id'], text),
  stop: (news) => all(news, ['id'], text),
  traveller: (news) => all(news, ['id'], text),
  press: (news) => all(news, ['lon', 'lat', 'zoom'], number),
  hold: (news) => all(news, ['lon', 'lat'], number),
  // Une image de la carte, jamais une adresse à aller chercher.
  snapshot: (news) => all(news, ['key'], text) && (news.data === null || (typeof news.data === 'string' && news.data.startsWith('data:image/'))) && (news.spots === undefined || Array.isArray(news.spots)),
};

/** Une nouvelle de la page, ou `null` si ce n'en est pas une. */
export function readPageNews(message: string): PageNews | null {
  let news: unknown;
  try {
    news = JSON.parse(message);
  } catch {
    return null;
  }
  const type = (news as Bag | null)?.type;
  if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(SHAPES, type)) return null;
  return SHAPES[type as PageNews['type']](news as Bag) ? (news as PageNews) : null;
}
