/**
 * Thèmes rangés par catégories (« À table », « Culture et arts », « Événements »…), et ceux qui vont avec le genre
 * du voyage (un bivouac n'a que faire des musées). Logique PURE, testée dans themeGroups.test.ts.
 *
 * - Un THÈME (`InterestTheme`) est synchronisé : ce fichier ne fait que le RANGER, il n'en crée aucun. Les
 *   téléphones restés sur une ancienne version voient les mêmes thèmes, sans les catégories.
 * - Une ENVIE D'ÉVÉNEMENT (`EventTaste` : match, concert…) est une sous-catégorie nouvelle : elle reste SUR LE
 *   TÉLÉPHONE (`session.eventTastesByKey`), rien n'est envoyé au groupe ni à la base.
 *
 * N'ajouter une envie d'événement QUE si l'app sait vraiment où la trouver. Sources d'aujourd'hui :
 * `matches` = stades d'OpenStreetMap et « Matchs à voir » ; `concerts` = Ticketmaster (« Proposition de séjour »,
 * compte requis) et recherche web neutre ; `festivals` = rendez-vous relevés sur Wikipédia (`SEASONAL_EVENTS`) ;
 * `shows` et `cinema` = salles d'OpenStreetMap. Écartés faute de source : avant-premières, expositions
 * temporaires, conférences et salons.
 */
import type { PlaceKind } from './places';
import { isRoadTrip } from './roadTrip';
import type { SeasonalKind } from './seasonalEvents';
import type { ID, InterestTheme, Trip } from './types';

export type ThemeGroupKey = 'food' | 'culture' | 'outdoors' | 'thrill' | 'fun' | 'relax' | 'events';

/** Chaque thème est dans UNE catégorie, et une seule (vérifié par un test). `events` a ses propres sous-catégories. */
export const THEME_GROUPS: readonly { key: ThemeGroupKey; themes: readonly InterestTheme[] }[] = [
  { key: 'food', themes: ['localFood', 'streetFood', 'cafes', 'markets'] },
  { key: 'culture', themes: ['monuments', 'museums', 'history', 'art', 'localCulture'] },
  { key: 'outdoors', themes: ['nature', 'viewpoints', 'beaches', 'water', 'photo'] },
  { key: 'thrill', themes: ['sport', 'thrills', 'snow', 'fitness'] },
  { key: 'fun', themes: ['nightlife', 'games', 'funParks', 'family'] },
  { key: 'relax', themes: ['wellness', 'shopping'] },
  { key: 'events', themes: [] },
];

/** Goûts pour lesquels on part volontiers avec un guide (« Dehors », « Sensations ») : la page « Excursions » est proposée. */
export function isGuidedTheme(value: string): boolean {
  return THEME_GROUPS.some(({ key, themes }) => (key === 'outdoors' || key === 'thrill') && (themes as readonly string[]).includes(value));
}

export const EVENT_TASTES = ['matches', 'concerts', 'festivals', 'shows', 'cinema'] as const;
export type EventTaste = (typeof EVENT_TASTES)[number];

export function isEventTaste(value: unknown): value is EventTaste {
  return typeof value === 'string' && (EVENT_TASTES as readonly string[]).includes(value);
}

/** Liste nettoyée : valeurs connues, sans doublon, dans l'ordre d'affichage. */
export function normalizeEventTastes(value: unknown): EventTaste[] {
  const wanted = new Set(Array.isArray(value) ? value.filter(isEventTaste) : []);
  return EVENT_TASTES.filter((taste) => wanted.has(taste));
}

/** Clé de rangement : par voyage ET par personne. */
export function eventTastesKey(tripId: ID, userId: ID): string {
  return `${tripId}:${userId}`;
}

/** Lieux où ça se passe : ce sont eux que « Ça vous tente ? » sait montrer. */
const TASTE_KINDS: Readonly<Record<EventTaste, readonly PlaceKind[]>> = {
  matches: ['stadium'],
  concerts: [],
  festivals: [],
  shows: ['theatre', 'opera'],
  cinema: ['cinema'],
};

export function eventPlaceKinds(tastes: readonly EventTaste[]): PlaceKind[] {
  return tastes.flatMap((taste) => TASTE_KINDS[taste]);
}

/** Familles de rendez-vous éphémères à compter pour ces envies. */
const TASTE_SEASONAL: Readonly<Partial<Record<EventTaste, readonly SeasonalKind[]>>> = {
  matches: ['sport'],
  festivals: ['celebration', 'festival', 'market', 'season'],
};

export function eventSeasonalKinds(taste: EventTaste): readonly SeasonalKind[] {
  return TASTE_SEASONAL[taste] ?? [];
}

// ---------------------------------------------------------------------------
// Genre du voyage → ce qu'on met en avant
// ---------------------------------------------------------------------------

/** Genre du voyage pour les thèmes. `any` : genre inconnu, aucune catégorie n'est mise en avant. */
export type TripStyle = 'city' | 'weekend' | 'beach' | 'boat' | 'ski' | 'trek' | 'bivouac' | 'festival' | 'roadTrip' | 'any';

const words = (list: string) => new RegExp(`(^|[^a-z])(${list})s?([^a-z]|$)`);
const BIVOUAC_WORDS = words('bivouac|camping|bushcraft');
const TREK_WORDS = words('randonnee|rando|trek|trekking');
const FESTIVAL_WORDS = words('festival|festoche');

/**
 * Genre d'un voyage : son TYPE réglé fait foi. « Ville », « Week-end » et « Autre » sont aussi ce que la création met
 * d'office : là, le nom (« Bivouac dans les Vosges ») ou plusieurs étapes en disent plus.
 */
export function tripStyle(trip: Pick<Trip, 'type' | 'name' | 'destination'>): TripStyle {
  const text = `${trip.name} ${trip.destination}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (trip.type === 'trek') return BIVOUAC_WORDS.test(text) ? 'bivouac' : 'trek';
  if (trip.type === 'beach' || trip.type === 'boat' || trip.type === 'ski') return trip.type;
  if (BIVOUAC_WORDS.test(text)) return 'bivouac';
  if (TREK_WORDS.test(text)) return 'trek';
  if (FESTIVAL_WORDS.test(text)) return 'festival';
  if (isRoadTrip(trip.destination)) return 'roadTrip';
  return trip.type === 'other' ? 'any' : trip.type;
}

export interface ThemeSection {
  key: ThemeGroupKey;
  themes: InterestTheme[];
  events: EventTaste[];
}

type Plan = Partial<Record<ThemeGroupKey, readonly (InterestTheme | EventTaste)[] | 'all'>>;

/** Dehors, loin de tout : ni salle de sport, ni plage aménagée. */
const WILD: Plan = { outdoors: ['nature', 'viewpoints', 'water', 'photo'], thrill: ['sport', 'thrills'] };

/** L'ordre écrit ici est l'ordre à l'écran. Trois catégories au plus : elles sont dépliées. */
const FEATURED: Readonly<Record<TripStyle, Plan>> = {
  city: { food: 'all', culture: 'all', events: 'all' },
  weekend: { food: 'all', culture: 'all', fun: 'all' },
  beach: { outdoors: ['beaches', 'water', 'viewpoints', 'nature', 'photo'], food: ['localFood', 'streetFood', 'cafes'], fun: ['nightlife', 'games', 'funParks'] },
  boat: { outdoors: ['water', 'beaches', 'viewpoints', 'nature', 'photo'], food: ['localFood', 'markets'] },
  ski: { thrill: ['snow', 'thrills', 'sport'], relax: ['wellness'], food: ['localFood', 'cafes'] },
  trek: WILD,
  bivouac: WILD,
  festival: { events: ['festivals', 'concerts'], food: ['streetFood', 'localFood', 'cafes'], fun: ['nightlife'] },
  roadTrip: { outdoors: ['viewpoints', 'nature', 'photo', 'beaches', 'water'], culture: ['monuments', 'history', 'localCulture'], food: ['localFood', 'markets'] },
  any: {},
};

/**
 * Ce qu'on met en avant pour ce genre de voyage (`featured`), et tout le reste (`others`) : rien n'est caché ni
 * coché d'office, on a le droit de visiter un musée en rentrant d'un bivouac. Chaque choix n'apparaît qu'une fois.
 */
export function themeLayout(style: TripStyle): { featured: ThemeSection[]; others: ThemeSection[] } {
  const plan = FEATURED[style];
  const all = (key: ThemeGroupKey): (InterestTheme | EventTaste)[] =>
    key === 'events' ? [...EVENT_TASTES] : [...(THEME_GROUPS.find((group) => group.key === key)?.themes ?? [])];
  const section = (key: ThemeGroupKey, items: readonly (InterestTheme | EventTaste)[]): ThemeSection => ({
    key,
    themes: key === 'events' ? [] : (items as InterestTheme[]),
    events: key === 'events' ? (items as EventTaste[]) : [],
  });
  const chosen = (key: ThemeGroupKey) => (plan[key] === 'all' ? all(key) : [...(plan[key] ?? [])]);
  return {
    featured: (Object.keys(plan) as ThemeGroupKey[]).map((key) => section(key, chosen(key))),
    others: THEME_GROUPS.map(({ key }) => section(key, all(key).filter((item) => !chosen(key).includes(item)))).filter(
      (one) => one.themes.length + one.events.length > 0,
    ),
  };
}

/** Thèmes mis en avant : ce que « Ça vous tente ? » montre à qui n'a rien choisi. Vide : tout. */
export function featuredThemes(style: TripStyle): InterestTheme[] {
  return themeLayout(style).featured.flatMap((one) => one.themes);
}

/** En dessous, l'écran dit qu'il connaît peu d'idées ici et propose le programme. */
export const FEW_IDEAS = 5;
