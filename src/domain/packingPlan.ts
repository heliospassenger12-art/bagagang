/**
 * Valise sur mesure : à partir du modèle du type de voyage, adapte la liste à la DURÉE
 * (quantités de vêtements selon le nombre de jours), à la SAISON (mois et latitude), à ce que le voyage
 * ne demande pas (`packingNeeds.ts` : ni adaptateur en France, ni billets en voiture) et aux ACTIVITÉS de la
 * personne (ses goûts du voyage et les étapes du planning où elle va). Logique PURE, testée dans packingPlan.test.ts.
 *
 * Une liste COURTE : la saison remplace une ligne du modèle (le pull devient un pull chaud) plutôt que d'en ajouter
 * une presque pareille. Tout reste modifiable une fois la liste créée.
 */
import type { ChecklistTemplate, TemplateCompanion, TemplateItem } from './checklistTemplates';
import { diffDays, isValidISODate } from './dates';
import { climateOf, needlessFor, PACKING_NEEDS, SEASONS, type PackingNeed, type Season } from './packingNeeds';
import type { ChecklistCategory, InterestTheme, ISODate, PlanEventType, TripType } from './types';

export type PackingActivity =
  | 'nature'
  | 'camping'
  | 'beach'
  | 'water'
  | 'ski'
  | 'sport'
  | 'festival'
  | 'culture'
  | 'nightlife'
  | 'wellness'
  | 'family'
  | 'photo'
  | 'boatTrip'
  | 'roadTrip';

export const PACKING_ACTIVITIES: readonly PackingActivity[] = [
  'nature',
  'camping',
  'beach',
  'water',
  'ski',
  'sport',
  'festival',
  'culture',
  'nightlife',
  'wellness',
  'family',
  'photo',
  'boatTrip',
  'roadTrip',
];

export interface PackingContext {
  /** Nombre de jours du voyage (arrivée et départ compris), au moins 1. */
  days: number;
  nights: number;
  /** Nombre de participants du voyage (au moins 1) : sert au matériel commun et aux grands groupes. */
  people: number;
  /** Saisons couvertes par le voyage (une, parfois deux), dans l'ordre. */
  seasons: Season[];
  activities: PackingActivity[];
  /** Ce que ce voyage ne demande pas : les lignes qui n'ont que ça pour raison disparaissent. */
  needless?: PackingNeed[];
}

/** Au-delà, les quantités ne bougent plus (lessive) : évite une valise absurde. */
const MAX_DAYS = 60;

/** Les mois du voyage (1 à 12), chacun une fois. */
function monthsBetween(start: ISODate, end: ISODate): number[] {
  const at = (date: ISODate) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
  const count = Math.min(12, Math.max(0, at(end) - at(start)) + 1);
  return Array.from({ length: count }, (_, index) => ((at(start) + index) % 12) + 1);
}

/** Les goûts qui changent quelque chose dans la valise. */
const THEME_ACTIVITY: Partial<Record<InterestTheme, PackingActivity>> = {
  nature: 'nature',
  beaches: 'beach',
  water: 'water',
  sport: 'sport',
  fitness: 'sport',
  thrills: 'sport',
  snow: 'ski',
  nightlife: 'nightlife',
  museums: 'culture',
  monuments: 'culture',
  history: 'culture',
  art: 'culture',
  localCulture: 'culture',
  wellness: 'wellness',
  family: 'family',
  photo: 'photo',
};

/** Mots du titre d'une étape du planning → activité (titres normalisés, sans accents). */
const EVENT_WORDS: [RegExp, PackingActivity][] = [
  [/\b(randonnee|rando|trek|trekking|balade en montagne|via ferrata|escalade|gr ?\d+)\b/, 'nature'],
  [/\b(bivouac|camping|camper|tente|refuge|nuit a la belle etoile)\b/, 'camping'],
  [/\b(festival|concert|open air|spectacle)\b/, 'festival'],
  [/\b(visite|musee|cathedrale|palais|chateau|eglise|basilique|monastere|forteresse|remparts|vieille ville|ruines|archeologique|historique|histoire)\b/, 'culture'],
  [/\b(plongee|snorkeling|kayak|canoe|paddle|surf|voile|voilier|catamaran|jet ski|rafting)\b/, 'water'],
  [/\b(plage|baignade|crique)\b/, 'beach'],
  [/\b(ski|snowboard|raquettes)\b/, 'ski'],
  [/\b(spa|hammam|thermes|sauna|piscine)\b/, 'wellness'],
  [/\b(soiree|boite|club|discotheque|bar)\b/, 'nightlife'],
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

/** Étape du planning vue par la valise. `show` : billet de spectacle ou événement Ticketmaster. */
export interface PackingEvent {
  type: PlanEventType;
  title: string;
  show?: boolean;
}

/** Activités devinées depuis une étape du planning (titre, type, billet de spectacle). */
export function activitiesOfEvent(event: PackingEvent): PackingActivity[] {
  const found = new Set<PackingActivity>(event.type === 'boat' ? ['boatTrip'] : []);
  if (event.show) found.add('festival');
  const title = normalize(event.title);
  for (const [words, activity] of EVENT_WORDS) if (words.test(title)) found.add(activity);
  return PACKING_ACTIVITIES.filter((activity) => found.has(activity));
}

/**
 * Contexte de la valise. `countries`, `latitudes` : les étapes que l'app reconnaît.
 * `themes` : goûts de la personne pour ce voyage. `events` : étapes du planning où elle VA.
 * Sans dates valides, renvoie `null` (on garde alors le modèle tel quel).
 */
export function packingContext(input: {
  startDate: ISODate;
  endDate: ISODate;
  countries?: readonly string[];
  latitudes?: readonly number[];
  noTicket?: boolean;
  noBooking?: boolean;
  tripType?: TripType | null;
  people?: number;
  themes?: readonly InterestTheme[];
  events?: readonly PackingEvent[];
  /** Voyage à plusieurs étapes (« Lisbonne → Porto ») : de quoi rouler. */
  roadTrip?: boolean;
}): PackingContext | null {
  const { startDate, endDate } = input;
  if (!isValidISODate(startDate) || !isValidISODate(endDate)) return null;
  const nights = Math.max(0, Math.min(MAX_DAYS, diffDays(startDate, endDate)));
  const days = nights + 1;
  const { noTicket, noBooking } = input;
  const needs = { countries: input.countries ?? [], latitudes: input.latitudes ?? [], months: monthsBetween(startDate, endDate), nights, noTicket, noBooking };
  const climate = climateOf(needs);
  const found = new Set<PackingActivity>(input.tripType === 'trek' ? ['nature', 'camping'] : []);
  // Un goût hors saison ne remplit pas la valise (la plage en janvier) ; ce qui est au programme, si.
  const inSeason: Partial<Record<PackingActivity, boolean>> = { beach: climate.sun, water: climate.sun, ski: climate.snow };
  for (const theme of input.themes ?? []) {
    const activity = THEME_ACTIVITY[theme];
    if (activity && inSeason[activity] !== false) found.add(activity);
  }
  for (const event of input.events ?? []) for (const activity of activitiesOfEvent(event)) found.add(activity);
  if (input.roadTrip) found.add('roadTrip');
  return {
    days,
    nights,
    people: clampPeople(input.people),
    seasons: climate.seasons,
    activities: PACKING_ACTIVITIES.filter((activity) => found.has(activity)),
    needless: needlessFor(needs),
  };
}

const MAX_PEOPLE = 50;

function clampPeople(people: number | undefined): number {
  return people !== undefined && Number.isFinite(people) ? Math.max(1, Math.min(MAX_PEOPLE, Math.floor(people))) : 1;
}

/** Remet un contexte reçu dans des bornes sûres (il vient de l'écran). */
export function sanitizePackingContext(context: PackingContext | null | undefined): PackingContext | null {
  if (!context) return null;
  const nights = Number.isFinite(context.nights) ? Math.max(0, Math.min(MAX_DAYS, Math.floor(context.nights))) : 0;
  return {
    nights,
    days: nights + 1,
    people: clampPeople(context.people),
    seasons: SEASONS.filter((season) => context.seasons?.includes(season)),
    activities: PACKING_ACTIVITIES.filter((activity) => context.activities?.includes(activity)),
    needless: PACKING_NEEDS.filter((need) => context.needless?.includes(need)),
  };
}

/** Une ligne ajoutée. `match` : si une ligne du modèle contient déjà un de ces mots, on n'ajoute rien. */
interface Extra {
  label: string;
  category: ChecklistCategory;
  match?: string[];
  /** Prend la place des lignes qui contiennent un de ces mots, au lieu de s'ajouter. */
  instead?: string[];
  /** Une pour `perPeople` personnes (matériel commun). */
  perPeople?: number;
  when?: readonly PackingNeed[];
}

const x = (category: ChecklistCategory, label: string, ...match: string[]): Extra => ({ label, category, match });
const only = (need: PackingNeed, extra: Extra): Extra => ({ ...extra, when: [need] });
const instead = (extra: Extra, ...words: string[]): Extra => ({ ...extra, instead: words });
/** Matériel commun : une pièce pour `perPeople` personnes. */
const shared = (category: ChecklistCategory, label: string, perPeople: number, ...match: string[]): Extra => ({
  label,
  category,
  match,
  perPeople,
});

const SUMMER_EXTRAS: Extra[] = [
  x('toiletries', 'Crème solaire', 'creme solaire'),
  x('clothes', 'Chapeau ou casquette', 'chapeau', 'casquette'),
  x('clothes', 'Maillot de bain', 'maillot'),
  x('gear', 'Lunettes de soleil', 'lunettes de soleil'),
  x('gear', 'Gourde', 'gourde'),
];

const SEASON_EXTRAS: Record<Season, Extra[]> = {
  winter: [
    instead(x('clothes', 'Pull chaud', 'pull chaud', 'pulls chauds', 'polaire'), 'pull ou', 'pull leger'),
    instead(x('clothes', 'Manteau chaud', 'manteau', 'veste de ski', 'doudoune'), 'veste'),
    instead(x('clothes', 'Chaussures chaudes pour la pluie ou la neige', 'chaussures chaudes', 'chaussures de randonnee', 'chaussures de pont'), 'chaussures de marche', 'chaussures confortables'),
    x('clothes', 'Bonnet, gants et écharpe', 'bonnet'),
    x('toiletries', 'Baume à lèvres et crème pour les mains', 'levres'),
  ],
  spring: [
    x('clothes', 'Imperméable ou coupe-vent', 'impermeable', 'coupe vent'),
    x('clothes', 'Pull ou gilet', 'pull', 'gilet', 'polaire'),
    x('gear', 'Parapluie pliant', 'parapluie'),
  ],
  summer: SUMMER_EXTRAS,
  autumn: [
    x('clothes', 'Imperméable ou coupe-vent', 'impermeable', 'coupe vent'),
    x('clothes', 'Pull chaud', 'pull', 'polaire'),
    x('gear', 'Parapluie pliant', 'parapluie'),
  ],
  hot: [...SUMMER_EXTRAS, x('health', 'Anti-moustiques', 'moustique')],
};

/** Valise d'un enfant : une ligne pour le froid ou la chaleur. */
const COMPANION_SEASONS: Partial<Record<TemplateCompanion, { cold: string; warm: string }>> = {
  baby: { cold: 'Combinaison chaude, bonnet et moufles', warm: 'Chapeau et tenues légères qui couvrent' },
  child: { cold: 'Manteau chaud, bonnet et gants', warm: 'Casquette, maillot de bain et crème solaire' },
  teen: { cold: 'Manteau chaud, bonnet et gants', warm: 'Casquette, maillot de bain et crème solaire' },
};

const ACTIVITY_EXTRAS: Record<PackingActivity, Extra[]> = {
  nature: [
    x('clothes', 'Chaussures de marche', 'chaussures de marche', 'chaussures de rando', 'chaussures chaudes'),
    x('gear', 'Petit sac à dos pour la journée', 'sac a dos'),
    only('mosquitoes', x('health', 'Anti-moustiques', 'moustique')),
    x('gear', 'Gourde', 'gourde'),
  ],
  camping: [
    x('gear', 'Sac de couchage', 'sac de couchage'),
    x('gear', 'Matelas de sol', 'matelas'),
    x('gear', 'Lampe frontale', 'frontale'),
    x('gear', 'Pastilles ou filtre à eau', 'filtre', 'pastilles'),
    x('toiletries', 'Papier toilette et sachets', 'papier toilette'),
  ],
  festival: [
    x('documents', 'Billets ou bracelet du festival', 'festival', 'concert'),
    x('health', 'Bouchons d’oreilles', 'bouchons'),
    x('clothes', 'Poncho de pluie', 'poncho'),
    x('electronics', 'Batterie externe', 'batterie'),
    x('gear', 'Sac banane ou petit sac', 'banane'),
  ],
  culture: [
    x('clothes', 'Chaussures confortables', 'chaussures'),
    // L'hiver, on est déjà couvert.
    only('sun', x('clothes', 'Tenue couvrant épaules et genoux (lieux religieux)', 'epaules')),
    x('documents', 'Billets de visite réservés', 'billets de musees', 'visite'),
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
    x('clothes', 'Bonnet, gants et écharpe', 'bonnet'),
    x('clothes', 'Pantalon de ski ou imperméable', 'pantalon de ski'),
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
  roadTrip: [
    x('documents', 'Permis de conduire', 'permis'),
    x('documents', 'Papiers du véhicule et assurance', 'papiers du vehicule', 'carte grise'),
    x('electronics', 'Chargeur pour la voiture', 'chargeur voiture', 'allume cigare'),
    x('electronics', 'Support de téléphone pour la voiture', 'support de telephone'),
    x('misc', 'En-cas pour la route', 'en cas'),
  ],
};

/** Matériel commun du groupe selon les activités (liste « Matériel commun »). */
const GROUP_EXTRAS: Partial<Record<PackingActivity, Extra[]>> = {
  camping: [
    shared('gear', 'Tentes', 2, 'tente'),
    shared('gear', 'Réchauds', 4, 'rechaud'),
    shared('gear', 'Cartouches de gaz', 2, 'cartouche'),
    shared('gear', 'Popotes (casseroles, couverts)', 4, 'popote'),
    shared('gear', 'Filtres à eau', 4, 'filtre'),
    x('gear', 'Bâche et cordelette', 'bache'),
  ],
  beach: [shared('gear', 'Parasols', 4, 'parasol'), shared('gear', 'Glacières', 6, 'glaciere')],
  water: [shared('gear', 'Sacs étanches', 4, 'sacs etanches')],
  festival: [x('misc', 'Drapeau ou repère pour se retrouver', 'drapeau')],
  roadTrip: [shared('gear', 'Glacières', 6, 'glaciere')],
};

/** To-do « Préparatifs » : ce qu'il faut prévoir avant de partir, selon les activités. */
const TODO_EXTRAS: Partial<Record<PackingActivity, Extra[]>> = {
  camping: [
    x('tasks', 'Vérifier où le bivouac et le feu sont autorisés', 'bivouac'),
    x('tasks', 'Regarder la météo en montagne la veille', 'meteo'),
    x('tasks', 'Laisser son itinéraire à un proche', 'itineraire'),
  ],
  nature: [x('tasks', 'Télécharger les cartes et traces de randonnée', 'traces')],
  festival: [
    x('tasks', 'Acheter les billets ou pass des concerts', 'pass'),
    x('tasks', 'Convenir d’un point de rendez-vous si on se perd', 'point de rendez vous'),
  ],
  culture: [x('tasks', 'Réserver les visites (jours et heures d’ouverture)', 'reserver les visites')],
  // Rien d'affirmé ici sur les règles d'un pays : ce sont des vérifications à faire.
  roadTrip: [
    x('tasks', 'Vérifier l’équipement obligatoire en voiture dans chaque pays', 'equipement obligatoire'),
    x('tasks', 'Vérifier péages et vignettes des pays traversés', 'vignette'),
    x('tasks', 'Télécharger les cartes pour rouler sans réseau', 'cartes pour rouler'),
    x('tasks', 'Répartir conducteurs et voitures', 'conducteurs'),
  ],
};

/** À partir de 8 personnes : ce qui se prévoit plus tôt. */
const BIG_GROUP_FROM = 8;
const BIG_GROUP_TODO: Extra[] = [
  x('tasks', 'Réserver les restaurants à l’avance (grand groupe)', 'restaurants'),
  x('tasks', 'Répartir le matériel commun : qui apporte quoi ?', 'materiel commun'),
  x('tasks', 'Prévoir les trajets de tout le groupe (voitures, transferts)', 'trajets de tout'),
];

/** À partir de 8 nuits, on prévoit une lessive plutôt que 15 t-shirts. */
const LAUNDRY_FROM_NIGHTS = 8;
const LAUNDRY = x('toiletries', 'Lessive de voyage', 'lessive');

/** Quantité d'une ligne pour `days` jours. */
export function quantityFor(item: TemplateItem, days: number, people = 1): number {
  if (item.perPeople && item.perPeople > 0) return Math.max(1, Math.ceil(people / item.perPeople));
  if (!item.per || item.per <= 0) return item.quantity ?? 1;
  const wanted = Math.ceil(days / item.per);
  return Math.max(1, Math.min(item.max ?? wanted, wanted));
}

/**
 * Lignes d'un modèle adaptées au voyage :
 * - ce que le voyage ne demande pas s'en va (`needless`) ;
 * - valise perso : quantités selon la durée, puis saison et activités ;
 * - « Matériel commun » (`audience: 'group'`) : quantités selon le nombre de personnes et matériel des activités ;
 * - to-do « Préparatifs » : démarches des activités et des grands groupes.
 * - valise d'un compagnon : la durée, la saison, puis `count` (2 bébés = deux fois plus de bodys, mais un seul carnet) ;
 * Jamais de doublon : une ligne déjà présente (mêmes mots) n'est pas ajoutée.
 */
export function adaptTemplateItems(
  template: Pick<ChecklistTemplate, 'key' | 'kind' | 'audience' | 'companion' | 'asIs'> & { items: readonly TemplateItem[] },
  context: PackingContext | null,
  count = 1,
): TemplateItem[] {
  const times = (item: TemplateItem) => (item.each && Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1);
  if (!context) return template.items.map((item) => ({ ...item, quantity: Math.min(99, (item.quantity ?? 1) * times(item)) }));
  const useful = ({ when }: Pick<TemplateItem, 'when'>) => !when || when.some((need) => !context.needless?.includes(need));
  const adapted: TemplateItem[] = template.items.filter(useful).map((item) => ({
    label: item.label,
    category: item.category,
    quantity: Math.min(99, quantityFor(item, context.days, context.people) * times(item)),
  }));
  if (template.asIs) return adapted;
  // Valise d'un bébé, d'un enfant, d'un chien ou d'un chat : la durée et la saison (ni tenue de soirée, ni matériel d'adulte).
  if (template.companion) {
    const dress = COMPANION_SEASONS[template.companion];
    const add = (label: string) => adapted.push({ label, category: 'clothes', quantity: times({ label, category: 'clothes', each: true }) });
    if (dress && context.seasons.includes('winter')) add(dress.cold);
    if (dress && context.seasons.some((season) => season === 'summer' || season === 'hot')) add(dress.warm);
    return adapted;
  }
  const includesOne = (label: string, words: readonly string[]) => words.some((word) => normalize(label).includes(normalize(word)));
  const add = (extra: Extra) => {
    if (!useful(extra) || adapted.some(({ label }) => includesOne(label, extra.match?.length ? extra.match : [extra.label]))) return;
    const line = { label: extra.label, category: extra.category, quantity: quantityFor(extra, context.days, context.people) };
    const at = extra.instead ? adapted.findIndex(({ label }) => includesOne(label, extra.instead!)) : -1;
    if (at >= 0) adapted[at] = line;
    else adapted.push(line);
  };
  if (template.kind === 'todo') {
    if (template.key !== 'todo-preparation') return adapted;
    for (const activity of context.activities) TODO_EXTRAS[activity]?.forEach(add);
    if (context.people >= BIG_GROUP_FROM) BIG_GROUP_TODO.forEach(add);
    return adapted;
  }
  if (template.audience === 'group') {
    for (const activity of context.activities) GROUP_EXTRAS[activity]?.forEach(add);
    return adapted;
  }
  for (const season of context.seasons) SEASON_EXTRAS[season].forEach(add);
  for (const activity of context.activities) ACTIVITY_EXTRAS[activity].forEach(add);
  if (context.nights >= LAUNDRY_FROM_NIGHTS) add(LAUNDRY);
  return adapted;
}

/** Activités qui changent vraiment cette liste (pour expliquer l'adaptation à l'écran). */
export function activitiesUsedBy(
  template: Pick<ChecklistTemplate, 'key' | 'kind' | 'audience' | 'companion' | 'asIs'>,
  context: PackingContext,
): PackingActivity[] {
  if (template.companion || template.asIs) return [];
  if (template.kind === 'todo') return context.activities.filter((activity) => TODO_EXTRAS[activity]);
  if (template.audience === 'group') return context.activities.filter((activity) => GROUP_EXTRAS[activity]);
  return context.activities;
}

/** Valise perso (raccourci des tests et de l'écran). */
export function adaptPackingItems(items: readonly TemplateItem[], context: PackingContext | null): TemplateItem[] {
  return adaptTemplateItems({ key: '', kind: 'packing', items }, context);
}
