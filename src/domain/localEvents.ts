/**
 * Événements locaux (concerts, spectacles, matchs…) pendant le séjour, pour « Organiser ».
 *
 * Ils viennent de la fonction serveur `evenements` (supabase/functions/evenements), qui interroge
 * Ticketmaster avec la clé du propriétaire du projet. L'app n'invente JAMAIS un événement : tout ce
 * qui arrive passe par `sanitizeEvents` (un champ douteux → l'événement est jeté) et chaque
 * événement garde le lien de sa page officielle. Logique PURE, testée dans localEvents.test.ts.
 */
import type { DraftWish, FixedEvent } from './programDraft';
import { slotInstant } from './places';
import { ideaKey } from './wishes';
import type { GeoPoint } from './itinerary';
import type { ID, ISODate, ISODateTime, TimeZone } from './types';

/** Grandes familles (d'après la classification Ticketmaster). */
export type EventCategory = 'music' | 'arts' | 'sports' | 'family' | 'other';
export const EVENT_CATEGORIES: readonly EventCategory[] = ['music', 'arts', 'sports', 'family', 'other'];

export interface LocalEvent {
  id: string;
  title: string;
  day: ISODate;
  /** Heure locale « HH:MM », `null` si elle n'est pas encore annoncée. */
  time: string | null;
  /** Instant exact (UTC) donné par la source : prime sur `time` (le lieu peut être dans un autre fuseau). */
  startsAt: ISODateTime | null;
  venue: string;
  point: GeoPoint | null;
  /** Page officielle de l'événement (billets). */
  url: string;
  category: EventCategory;
}

/** Ce que l'app envoie : le point arrondi (≈ 1 km), les dates. Rien sur la personne. */
export interface EventsRequest {
  tripId: ID;
  latitude: number;
  longitude: number;
  startDate: ISODate;
  endDate: ISODate;
}

/** Au plus 60 événements affichés, répartis sur les jours (pas tous le premier jour). */
export const MAX_EVENTS = 60;

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Demande à envoyer, ou `null` s'il n'y a rien à chercher. */
export function eventsRequest(tripId: ID, point: GeoPoint | null, days: readonly ISODate[]): EventsRequest | null {
  if (!point || days.length === 0) return null;
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return null;
  return {
    tripId,
    latitude: round2(point.latitude),
    longitude: round2(point.longitude),
    startDate: days[0],
    endDate: days[days.length - 1],
  };
}

export function eventsCacheKey(request: EventsRequest): string {
  return `${request.tripId}|${request.latitude},${request.longitude}|${request.startDate}|${request.endDate}`;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
// Pages officielles seulement (Ticketmaster, Live Nation, Universe), domaines exacts et leurs sous-domaines.
const OFFICIAL_SUFFIXES = [
  'com', 'ca', 'com.mx', 'com.br', 'co.uk', 'ie', 'fr', 'de', 'nl', 'be', 'es', 'it', 'pt', 'at', 'ch',
  'dk', 'se', 'no', 'fi', 'pl', 'cz', 'com.au', 'co.nz', 'co.za', 'ae',
];
const OFFICIAL_DOMAINS = [
  ...['ticketmaster', 'livenation'].flatMap((name) => OFFICIAL_SUFFIXES.map((suffix) => `${name}.${suffix}`)),
  'universe.com',
];
const isOfficialHost = (host: string) => OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));

/** Lien officiel, toujours en https ; `null` sinon. */
export function officialEventUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password || !isOfficialHost(url.hostname.toLowerCase())) return null;
  url.protocol = 'https:';
  return url.toString();
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > 0 && clean.length <= max ? clean : null;
}

function pointOf(latitude: unknown, longitude: unknown): GeoPoint | null {
  const lat = typeof latitude === 'string' ? Number(latitude) : latitude;
  const lon = typeof longitude === 'string' ? Number(longitude) : longitude;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) return null;
  return { latitude: lat, longitude: lon };
}

/**
 * Revérifie la réponse du serveur : seuls les événements complets, datés pendant `days` et avec
 * une page officielle sont gardés ; doublons (même titre, même jour, même heure) retirés ; triés
 * par date. Tout le reste est jeté.
 */
export function sanitizeEvents(data: unknown, days: readonly ISODate[]): LocalEvent[] {
  const list = (data as { events?: unknown } | null)?.events;
  if (!Array.isArray(list)) return [];
  const allowedDays = new Set(days);
  const seen = new Set<string>();
  const result: LocalEvent[] = [];
  for (const raw of list.slice(0, 300)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const id = text(item.id, 100);
    const title = text(item.title, 120);
    const day = typeof item.day === 'string' && DATE.test(item.day) ? item.day : null;
    const url = officialEventUrl(item.url);
    if (!id || !title || !day || !url || !allowedDays.has(day)) continue;
    const time = typeof item.time === 'string' && TIME.test(item.time) ? item.time : null;
    const exact = time && typeof item.startsAt === 'string' && ISO_INSTANT.test(item.startsAt) ? item.startsAt : null;
    const startsAt = exact && !Number.isNaN(Date.parse(exact)) ? new Date(Date.parse(exact)).toISOString() : null;
    const category = EVENT_CATEGORIES.includes(item.category as EventCategory) ? (item.category as EventCategory) : 'other';
    const dedupe = `${ideaKey(title)}|${day}|${time ?? ''}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    result.push({
      id,
      title,
      day,
      time,
      startsAt,
      venue: text(item.venue, 120) ?? '',
      point: pointOf(item.latitude, item.longitude),
      url,
      category,
    });
  }
  // Quelques-uns par jour, pour que tout le séjour soit couvert (pas 60 événements le premier soir).
  const perDay = Math.max(2, Math.floor(MAX_EVENTS / Math.max(1, allowedDays.size)));
  const countByDay = new Map<string, number>();
  return result
    .sort((a, b) => a.day.localeCompare(b.day) || (a.time ?? '99').localeCompare(b.time ?? '99') || a.title.localeCompare(b.title, 'fr'))
    .filter((event) => {
      const count = countByDay.get(event.day) ?? 0;
      countByDay.set(event.day, count + 1);
      return count < perDay;
    })
    .slice(0, MAX_EVENTS);
}

// Mots d'une envie qui appellent une famille d'événements (comparés sur `ideaKey`, mots entiers).
const CATEGORY_WORDS: Record<Exclude<EventCategory, 'other'>, readonly string[]> = {
  music: ['concert', 'concerts', 'musique', 'festival', 'jazz', 'rock', 'rap', 'electro', 'opera', 'live', 'dj', 'orchestre', 'classique'],
  arts: ['theatre', 'spectacle', 'spectacles', 'comedie', 'humour', 'danse', 'ballet', 'cirque', 'cabaret', 'expo', 'exposition', 'expos', 'show'],
  sports: ['match', 'foot', 'football', 'rugby', 'basket', 'tennis', 'stade', 'sport', 'hockey', 'course'],
  family: ['enfants', 'famille', 'cirque', 'magie'],
};

const words = (value: string) => ideaKey(value).split(' ').filter(Boolean);

/**
 * L'envie que cet événement réalise (« Concert » ↔ un concert, « Coldplay » ↔ « Coldplay – Tour »),
 * ou `null`. Les envies « à table » ne sont jamais concernées.
 */
export function matchingWish(event: LocalEvent, wishes: readonly DraftWish[]): DraftWish | null {
  const eventWords = new Set(words(event.title));
  for (const wish of wishes) {
    if (wish.meal) continue;
    const wishWords = words(wish.title);
    const byName = wishWords.filter((word) => word.length >= 4).some((word) => eventWords.has(word));
    const byCategory =
      event.category !== 'other' && wishWords.some((word) => CATEGORY_WORDS[event.category as Exclude<EventCategory, 'other'>].includes(word));
    if (byName || byCategory) return wish;
  }
  return null;
}

/** Durée prévue au programme selon la famille (l'heure de fin n'est pas connue). */
const DURATION_MIN: Record<EventCategory, number> = { music: 150, arts: 120, sports: 150, family: 120, other: 120 };

/**
 * Instant de début ; `null` sans heure annoncée. L'instant exact de la source d'abord ; à défaut,
 * l'heure locale lue dans le fuseau du voyage.
 */
export function eventStartsAt(event: LocalEvent, timezone: TimeZone): ISODateTime | null {
  if (!event.time) return null;
  if (event.startsAt) return event.startsAt;
  const [hours, minutes] = event.time.split(':').map(Number);
  return slotInstant(event.day, hours * 60 + minutes, timezone);
}

/** Événement choisi → créneau fixe du brouillon ; `null` sans heure (on ne devine pas). */
export function toFixedEvent(event: LocalEvent, timezone: TimeZone, wishKey: string | null): FixedEvent | null {
  const startsAt = eventStartsAt(event, timezone);
  if (!startsAt) return null;
  const start = Date.parse(startsAt);
  if (Number.isNaN(start)) return null;
  return {
    key: `event:${event.id}`,
    title: event.title,
    startsAt,
    endsAt: new Date(start + DURATION_MIN[event.category] * 60_000).toISOString(),
    venue: event.venue,
    point: event.point,
    url: event.url,
    wishKey,
  };
}

/** Recherche web neutre (repli sans compte ou sans service) : la ville et le mois, rien d'autre. */
export function eventsSearchQuery(destination: string, monthLabel: string): string {
  return `événements concerts expositions ${destination.trim()} ${monthLabel}`.replace(/\s+/g, ' ').trim();
}
