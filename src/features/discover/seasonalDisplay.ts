import { formatDateRange, monthName } from '@/domain/dates';
import type { Occurrence, SeasonalEvent, UsualMoment } from '@/domain/seasonalEvents';
import { t } from '@/i18n';

function momentLabel(moment: UsualMoment): string {
  const month = monthName(moment.month);
  return moment.part ? t(`discover.seasonal.part.${moment.part}`, { month }) : month;
}

/**
 * Quand a lieu un rendez-vous éphémère : « 15–19 mars 2027 » d'après sa règle, ou, quand la source ne donne
 * pas de jour précis, « D'habitude : mi-septembre – début octobre » (jamais de date inventée).
 */
export function seasonalWhen(event: Pick<SeasonalEvent, 'window'>, occurrence: Occurrence): string {
  if (event.window.type !== 'usual') return formatDateRange(occurrence.start, occurrence.end);
  const from = momentLabel(event.window.from);
  const until = momentLabel(event.window.until);
  return t('discover.seasonal.usual', { period: from === until ? from : `${from} – ${until}` });
}

/** Ce qui change chaque semaine et que l'app ne peut pas lister : boutiques éphémères, matchs, concerts, courses ouvertes. */
export type LiveSearch = 'popup' | 'matches' | 'concerts' | 'races';
export const LIVE_SEARCHES: readonly LiveSearch[] = ['popup', 'matches', 'concerts', 'races'];

const LIVE_WORDS: Record<LiveSearch, string> = {
  popup: 'boutique éphémère pop-up store',
  matches: 'match compétition sportive billets',
  concerts: 'concert billets',
  races: 'course à pied inscription',
};

/** « mars 2027 » : le mois où commence le séjour. */
export function stayMonthLabel(stayStart: string): string {
  return `${monthName(Number(stayStart.slice(5, 7)))} ${stayStart.slice(0, 4)}`.trim();
}

/** Recherche web neutre « sur le moment » : le sujet, le lieu et le mois du séjour. Rien d'autre n'est envoyé. */
export function liveSearchQuery(kind: LiveSearch, placeName: string, stayStart: string): string {
  return `${LIVE_WORDS[kind]} ${placeName.trim()} ${stayMonthLabel(stayStart)}`.replace(/\s+/g, ' ').trim();
}

/** Recherche web neutre pour vérifier les dates d'une édition (nom, ville, année). */
export function seasonalSearchQuery(event: Pick<SeasonalEvent, 'name'>, cityName: string, occurrence: Occurrence): string {
  const year = occurrence.start.slice(0, 4);
  const place = event.name.toLowerCase().includes(cityName.toLowerCase()) ? '' : ` ${cityName}`;
  return `${event.name}${place} ${year} dates`;
}
