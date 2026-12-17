/**
 * Valise sur mesure : à partir du modèle du type de voyage, adapte la liste à la DURÉE
 * (quantités de vêtements selon le nombre de jours), à la SAISON (mois du voyage, pays chauds
 * toute l'année) et aux ACTIVITÉS de la personne (ses goûts du voyage et les étapes du planning
 * où elle va). Logique PURE, testée dans packingPlan.test.ts.
 *
 * Rien n'est inventé sur la destination : la saison vient seulement des dates (et d'une courte
 * liste de pays où il fait chaud toute l'année). Tout reste modifiable une fois la liste créée.
 */
import type { TemplateItem } from './checklistTemplates';
import { diffDays, isValidISODate } from './dates';
import type { ChecklistCategory, InterestTheme, ISODate, PlanEventType } from './types';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export type PackingActivity =
  | 'nature'
  | 'beach'
  | 'water'
  | 'ski'
  | 'sport'
  | 'nightlife'
  | 'wellness'
  | 'family'
  | 'photo'
  | 'boatTrip';

export const PACKING_ACTIVITIES: readonly PackingActivity[] = [
  'nature',
  'beach',
  'water',
  'ski',
  'sport',
  'nightlife',
  'wellness',
  'family',
  'photo',
  'boatTrip',
];

export interface PackingContext {
  /** Nombre de jours du voyage (arrivée et départ compris), au moins 1. */
  days: number;
  nights: number;
  /** Saisons couvertes par le voyage (une, parfois deux), dans l'ordre. */
  seasons: Season[];
  activities: PackingActivity[];
}

/** Au-delà, les quantités ne bougent plus (lessive) : évite une valise absurde. */
const MAX_DAYS = 60;

/** Pays où il fait chaud toute l'année (parmi les destinations connues de l'app). */
const WARM_ALL_YEAR = new Set(['TH', 'AE']);

/** Saison d'un mois (1 à 12), hémisphère nord : toutes les destinations connues y sont. */
export function seasonOfMonth(month: number): Season {
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}

function monthOf(date: ISODate): number {
  return Number(date.slice(5, 7));
}

/** Les goûts qui changent quelque chose dans la valise. */
const THEME_ACTIVITY: Partial<Record<InterestTheme, PackingActivity>> = {
  nature: 'nature',
  beaches: 'beach',
  water: 'water',
  sport: 'sport',
  nightlife: 'nightlife',
  wellness: 'wellness',
  family: 'family',
  photo: 'photo',
};

/** Mots du titre d'une étape du planning → activité (titres normalisés, sans accents). */
const EVENT_WORDS: [RegExp, PackingActivity][] = [
  [/\b(randonnee|rando|trek|trekking|balade en montagne|via ferrata|escalade)\b/, 'nature'],
  [/\b(plongee|snorkeling|kayak|canoe|paddle|surf|voile|voilier|catamaran|jet ski|rafting)\b/, 'water'],
  [/\b(plage|baignade|crique)\b/, 'beach'],
  [/\b(ski|snowboard|raquettes)\b/, 'ski'],
  [/\b(spa|hammam|thermes|sauna|piscine)\b/, 'wellness'],
  [/\b(concert|soiree|boite|club|festival|discotheque)\b/, 'nightlife'],
  [/\b(velo|vtt|tennis|golf|yoga|fitness|footing|running|match)\b/, 'sport'],
];

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`\-_.,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Activités devinées depuis une étape du planning (titre et type). */
export function activitiesOfEvent(event: { type: PlanEventType; title: string }): PackingActivity[] {
  const found: PackingActivity[] = event.type === 'boat' ? ['boatTrip'] : [];
  const title = normalize(event.title);
  for (const [words, activity] of EVENT_WORDS) if (words.test(title)) found.push(activity);
  return found;
}

/**
 * Contexte de la valise. `countryCode` : pays de la destination si l'app la reconnaît.
 * `themes` : goûts de la personne pour ce voyage. `events` : étapes du planning où elle VA.
 * Sans dates valides, renvoie `null` (on garde alors le modèle tel quel).
 */
export function packingContext(input: {
  startDate: ISODate;
  endDate: ISODate;
  countryCode?: string | null;
  themes?: readonly InterestTheme[];
  events?: readonly { type: PlanEventType; title: string }[];
}): PackingContext | null {
  const { startDate, endDate } = input;
  if (!isValidISODate(startDate) || !isValidISODate(endDate)) return null;
  const nights = Math.max(0, Math.min(MAX_DAYS, diffDays(startDate, endDate)));
  const days = nights + 1;
  const seasons: Season[] =
    input.countryCode && WARM_ALL_YEAR.has(input.countryCode)
      ? ['summer']
      : [...new Set([seasonOfMonth(monthOf(startDate)), seasonOfMonth(monthOf(endDate))])];
  const found = new Set<PackingActivity>();
  for (const theme of input.themes ?? []) {
    const activity = THEME_ACTIVITY[theme];
    if (activity) found.add(activity);
  }
  for (const event of input.events ?? []) for (const activity of activitiesOfEvent(event)) found.add(activity);
  return { days, nights, seasons, activities: PACKING_ACTIVITIES.filter((activity) => found.has(activity)) };
}

/** Remet un contexte reçu dans des bornes sûres (il vient de l'écran). */
export function sanitizePackingContext(context: PackingContext | null | undefined): PackingContext | null {
  if (!context) return null;
  const nights = Number.isFinite(context.nights) ? Math.max(0, Math.min(MAX_DAYS, Math.floor(context.nights))) : 0;
  const allSeasons: Season[] = ['winter', 'spring', 'summer', 'autumn'];
  return {
    nights,
    days: nights + 1,
    seasons: allSeasons.filter((season) => context.seasons?.includes(season)),
    activities: PACKING_ACTIVITIES.filter((activity) => context.activities?.includes(activity)),
  };
}

/** Une ligne ajoutée. `match` : si une ligne du modèle contient déjà un de ces mots, on n'ajoute rien. */
interface Extra {
  label: string;
  category: ChecklistCategory;
  match?: string[];
}

const x = (category: ChecklistCategory, label: string, ...match: string[]): Extra => ({ label, category, match });

const SEASON_EXTRAS: Record<Season, Extra[]> = {
  winter: [
    x('clothes', 'Manteau chaud', 'manteau', 'veste de ski', 'doudoune'),
    x('clothes', 'Pull chaud', 'pull chaud', 'polaire'),
    x('clothes', 'Bonnet'),
    x('clothes', 'Gants', 'gants'),
    x('clothes', 'Écharpe ou tour de cou', 'echarpe', 'tour de cou'),
    x('clothes', 'Chaussures chaudes et imperméables', 'chaussures chaudes', 'apres ski'),
    x('toiletries', 'Baume à lèvres', 'levres'),
    x('toiletries', 'Crème hydratante', 'creme hydratante'),
  ],
  spring: [
    x('clothes', 'Imperméable ou coupe-vent', 'impermeable', 'coupe vent'),
    x('clothes', 'Pull ou gilet', 'pull', 'gilet', 'polaire'),
    x('gear', 'Parapluie pliant', 'parapluie'),
  ],
  summer: [
    x('toiletries', 'Crème solaire', 'creme solaire'),
    x('clothes', 'Chapeau ou casquette', 'chapeau', 'casquette'),
    x('gear', 'Lunettes de soleil', 'lunettes de soleil'),
    x('gear', 'Gourde', 'gourde'),
  ],
  autumn: [
    x('clothes', 'Imperméable ou coupe-vent', 'impermeable', 'coupe vent'),
    x('clothes', 'Pull chaud', 'pull', 'polaire'),
    x('gear', 'Parapluie pliant', 'parapluie'),
  ],
};

const ACTIVITY_EXTRAS: Record<PackingActivity, Extra[]> = {
  nature: [
    x('clothes', 'Chaussures de marche', 'chaussures de marche', 'chaussures de rando'),
    x('gear', 'Petit sac à dos pour la journée', 'sac a dos'),
    x('health', 'Anti-moustiques', 'moustique'),
    x('gear', 'Gourde', 'gourde'),
  ],
  beach: [
    x('clothes', 'Maillots de bain', 'maillot'),
    x('gear', 'Serviette de plage', 'serviette'),
    x('toiletries', 'Crème solaire', 'creme solaire'),
    x('clothes', 'Tongs ou sandales', 'tongs', 'sandales'),
  ],
  water: [
    x('clothes', 'Maillots de bain', 'maillot'),
    x('gear', 'Serviette microfibre', 'serviette'),
    x('clothes', 'Chaussures d’eau', 'chaussures d eau'),
    x('gear', 'Pochette étanche pour le téléphone', 'etanche'),
  ],
  ski: [
    x('clothes', 'Gants ou moufles', 'gants'),
    x('clothes', 'Bonnet'),
    x('gear', 'Masque de ski', 'masque de ski'),
    x('toiletries', 'Crème solaire montagne', 'creme solaire'),
  ],
  sport: [
    x('clothes', 'Tenue de sport', 'tenue de sport'),
    x('clothes', 'Baskets de sport', 'baskets'),
  ],
  nightlife: [
    x('clothes', 'Tenue pour sortir le soir', 'tenue pour', 'pour le soir'),
    x('health', 'Bouchons d’oreilles', 'bouchons'),
  ],
  wellness: [
    x('clothes', 'Maillot de bain', 'maillot'),
    x('clothes', 'Tongs', 'tongs'),
  ],
  family: [
    x('toiletries', 'Lingettes', 'lingettes'),
    x('misc', 'Encas pour les enfants', 'encas'),
    x('misc', 'Jeux pour la route', 'jeux'),
  ],
  photo: [
    x('electronics', 'Appareil photo et son chargeur', 'appareil photo'),
    x('electronics', 'Carte mémoire de rechange', 'carte memoire'),
  ],
  boatTrip: [x('health', 'Contre le mal de mer (demander conseil au pharmacien)', 'mal de mer')],
};

/** À partir de 8 nuits, on prévoit une lessive plutôt que 15 t-shirts. */
const LAUNDRY_FROM_NIGHTS = 8;
const LAUNDRY = x('toiletries', 'Lessive de voyage', 'lessive');

/** Quantité d'une ligne pour `days` jours. */
export function quantityFor(item: TemplateItem, days: number): number {
  if (!item.per || item.per <= 0) return item.quantity ?? 1;
  const wanted = Math.ceil(days / item.per);
  return Math.max(1, Math.min(item.max ?? wanted, wanted));
}

/**
 * Lignes du modèle adaptées au voyage : quantités selon la durée, puis ajouts de saison et
 * d'activités qui ne sont pas déjà dans la liste (jamais de doublon).
 */
export function adaptPackingItems(items: readonly TemplateItem[], context: PackingContext | null): TemplateItem[] {
  if (!context) return items.map((item) => ({ ...item }));
  const adapted: TemplateItem[] = items.map((item) => ({ label: item.label, category: item.category, quantity: quantityFor(item, context.days) }));
  const present = adapted.map((item) => normalize(item.label));
  const add = (extra: Extra) => {
    const words = (extra.match?.length ? extra.match : [extra.label]).map(normalize);
    if (present.some((label) => words.some((word) => label.includes(word)))) return;
    adapted.push({ label: extra.label, category: extra.category, quantity: 1 });
    present.push(normalize(extra.label));
  };
  for (const season of context.seasons) SEASON_EXTRAS[season].forEach(add);
  for (const activity of context.activities) ACTIVITY_EXTRAS[activity].forEach(add);
  if (context.nights >= LAUNDRY_FROM_NIGHTS) add(LAUNDRY);
  return adapted;
}
