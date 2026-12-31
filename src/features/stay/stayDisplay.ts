import { formatDayLong, monthName } from '@/domain/dates';
import { closedByDate, closedOn, readableOsmHours, type HoursWords } from '@/domain/osmHours';
import type { Place } from '@/domain/places';
import type { SpectatorSport } from '@/domain/sports';
import type { ID, ISODate } from '@/domain/types';
import { kindLabel } from '@/features/discover/discoverDisplay';
import { stayMonthLabel } from '@/features/discover/seasonalDisplay';
import { t, tn, type TKey } from '@/i18n';

export function dailyPath(tripId: ID): string {
  return `/trip/${tripId}/discover/daily`;
}

export function matchesPath(tripId: ID): string {
  return `/trip/${tripId}/discover/matches`;
}

let words: HoursWords | null = null;

function hoursWords(): HoursWords {
  words ??= {
    days: {
      Mo: t('stay.hours.Mo'),
      Tu: t('stay.hours.Tu'),
      We: t('stay.hours.We'),
      Th: t('stay.hours.Th'),
      Fr: t('stay.hours.Fr'),
      Sa: t('stay.hours.Sa'),
      Su: t('stay.hours.Su'),
    },
    months: Array.from({ length: 12 }, (_, index) => monthName(index + 1)),
    everyDay: t('stay.hours.everyDay'),
    holidays: t('stay.hours.holidays'),
    schoolHolidays: t('stay.hours.schoolHolidays'),
    closed: t('stay.hours.closed'),
    always: t('stay.hours.always'),
    sunrise: t('stay.hours.sunrise'),
    sunset: t('stay.hours.sunset'),
  };
  return words;
}

/**
 * Horaires d'un lieu : ceux d'OpenStreetMap sont traduits (« lun–sam 08:30–19:30 · dim fermé »),
 * ceux écrits à la main pour le catalogue restent tels quels. `null` sans horaires.
 */
export function hoursLabel(place: Pick<Place, 'id' | 'hours'>): string | null {
  if (!place.hours) return null;
  return place.id.startsWith('osm:') ? readableOsmHours(place.hours, hoursWords()) : place.hours;
}

/** « Fermé le lundi » (chaque semaine) ou « Fermé le 1er janvier » (à cette date) : seulement quand ses horaires d'OpenStreetMap le disent sans ambiguïté ; sinon `null`. */
export function closedLabel(place: Pick<Place, 'id' | 'hours'>, day: ISODate | null): string | null {
  if (!day || !place.id.startsWith('osm:') || !closedOn(place.hours, day)) return null;
  const [weekday = '', ...date] = formatDayLong(day).split(' ');
  return t('discover.place.closedOn', { day: closedByDate(place.hours, day) ? date.join(' ') : weekday });
}

/** Nom à afficher : celui du lieu, sinon son genre (« Boulangerie ») quand OpenStreetMap ne le nomme pas. */
export function placeTitle(place: Pick<Place, 'name' | 'kind'>): string {
  return place.name.trim() || kindLabel(place.kind);
}

export function sportLabel(sport: SpectatorSport): string {
  return t(`stay.matches.sports.${sport}`);
}

/** Le nom court écrit sous l'image : « Hockey » (sur glace), « Ping-pong ». */
export function sportTileLabel(sport: SpectatorSport): string {
  const key = `stay.matches.tiles.${sport}` as TKey;
  const short = t(key);
  // Pas de nom court : `t` rend la clé, on garde le nom entier.
  return short === key ? sportLabel(sport) : short;
}

/** « Basket, Handball » : les sports qu'OpenStreetMap écrit pour ce stade ; `null` s'il n'en écrit pas. */
export function sportsLabel(place: Pick<Place, 'sports'>): string | null {
  return place.sports?.length ? place.sports.map(sportLabel).join(', ') : null;
}

/** « 50 000 places » (milliers séparés par une espace fine) ; `null` sans capacité écrite. */
export function capacityLabel(place: Pick<Place, 'capacity'>): string | null {
  if (!place.capacity) return null;
  const grouped = String(place.capacity).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return tn('stay.matches.capacity', place.capacity, { count: grouped });
}

/**
 * Recherche web neutre « match handball Lyon mars 2027 billets » : le sport, le lieu et le mois du
 * séjour (sans dates de voyage : sans mois). Rien sur la personne.
 */
export function matchSearchQuery(sport: SpectatorSport, placeName: string, stayStart: string | null): string {
  const when = stayStart ? stayMonthLabel(stayStart) : '';
  return `${t(`stay.matches.query.${sport}`)} ${placeName.trim()} ${when} ${t('stay.matches.queryTickets')}`.replace(/\s+/g, ' ').trim();
}

/** Recherche web neutre « pharmacie de garde Lyon » (l'app ne connaît pas les gardes). */
export function onCallSearchQuery(placeName: string): string {
  return `${t('stay.daily.onCall')} ${placeName.trim()}`.replace(/\s+/g, ' ').trim().toLowerCase();
}
